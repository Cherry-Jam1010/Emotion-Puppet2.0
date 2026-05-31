import { useState, useEffect, useCallback } from "react";
import ViewerVideoPlayer from "../../components/viewer/ViewerVideoPlayer";
import FeedbackButtons from "../../components/viewer/FeedbackButtons";
import EndSurvey from "../../components/viewer/EndSurvey";
import CameraCaptureUI from "../../components/session/CameraCaptureUI";
import type { ViewerFeedbackEvent, ViewerEventType } from "../../lib/types";
import type { GazeEmotionFrame } from "../../lib/camera-capture";
import {
  createSession,
  createWebSocket,
  endSession,
  submitViewerFeedback,
} from "../../lib/api";

const DEMO_VIDEO_URL = "/videos/demo.mp4";
const STORAGE_KEY = "emotion_puppet_feedback";

interface ViewerTestProps {
  projectId?: string;
  token?: string;
  cameraSessionId?: string;
}

export default function ViewerTest({ projectId = "proj_demo_001", token, cameraSessionId: initCameraSessionId }: ViewerTestProps) {
  const [phase, setPhase] = useState<"watching" | "survey" | "done">("watching");
  const [currentTime, setCurrentTime] = useState(0);
  const [events, setEvents] = useState<ViewerFeedbackEvent[]>([]);
  const [videoStartTime, setVideoStartTime] = useState<number | null>(null);

  // Camera/gaze capture state
  const [cameraMode, setCameraMode] = useState(!!initCameraSessionId);
  const [sessionId, setSessionId] = useState<string | null>(initCameraSessionId ?? null);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [gazeFrames, setGazeFrames] = useState<GazeEmotionFrame[]>([]);
  const [cameraActivating, setCameraActivating] = useState(false);

  // Initialize session if camera mode (passed in via URL like /session/:sessionId)
  useEffect(() => {
    if (!initCameraSessionId) return;
    setSessionId(initCameraSessionId);

    const wsInstance = createWebSocket(initCameraSessionId);
    setWs(wsInstance);

    wsInstance.onopen = () => {
      console.log("[WS] Connected to session", initCameraSessionId);
    };
    wsInstance.onerror = () => {
      console.warn("[WS] Connection failed, running in local-only mode");
    };
    wsInstance.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "ack") {
          // frame was received by server
        }
      } catch {}
    };

    return () => {
      wsInstance.close();
    };
  }, [initCameraSessionId]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.projectId === projectId) {
          setEvents(parsed.events || []);
          if (parsed.videoTime && parsed.phase === "watching") {
            setVideoStartTime(parsed.videoTime);
          }
          if (parsed.phase === "survey") {
            setPhase("survey");
          } else if (parsed.phase === "done") {
            setPhase("done");
          }
        }
      } catch {}
    }
  }, [projectId]);

  function persistState(updates: Partial<{ events: ViewerFeedbackEvent[]; videoTime: number; phase: string }>) {
    const existing = (() => {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); }
      catch { return {}; }
    })();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ projectId, ...existing, ...updates }));
  }

  function handleFeedback(type: ViewerEventType, timestamp: number) {
    const newEvent: ViewerFeedbackEvent = {
      id: `evt_${Date.now()}`,
      project_id: projectId,
      viewer_id: `anon_${Math.random().toString(36).slice(2, 8)}`,
      timestamp,
      event_type: type,
      created_at: new Date().toISOString(),
    };
    setEvents((prev) => {
      const updated = [...prev, newEvent];
      persistState({ events: updated });
      return updated;
    });
  }

  function handleTimeUpdate(time: number) {
    setCurrentTime(time);
    persistState({ videoTime: time });
  }

  function handleVideoEnd() {
    setPhase("survey");
    persistState({ phase: "survey" });
  }

  async function handleSurveySubmit(answers: Record<string, string>) {
    // 构建提交数据（与后端 viewer_feedback.py schema 对齐）
    const submission = {
      project_id: projectId,
      viewer_id: `anon_${Math.random().toString(36).slice(2, 8)}`,
      events: events.map((e) => ({
        id: e.id,
        project_id: e.project_id,
        viewer_id: e.viewer_id,
        timestamp: e.timestamp,
        event_type: e.event_type,
        comment: e.comment ?? undefined,
        created_at: e.created_at,
      })),
      survey_answers: Object.entries(answers).map(([question_id, answer]) => ({
        question_id,
        question: question_id,
        answer,
      })),
      submitted_at: new Date().toISOString(),
    };

    // 提交到后端
    try {
      await submitViewerFeedback(submission as any);
    } catch (err) {
      console.warn('[ViewerTest] 反馈提交失败（数据已保存在本地）:', err);
    }

    // 同时存到 localStorage 作为本地备份
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ projectId, events, answers, submittedAt: new Date().toISOString() }));
    setPhase("done");
  }

  // Handle gaze/emotion frames from camera capture
  const handleGazeFrame = useCallback((frame: GazeEmotionFrame) => {
    setGazeFrames((prev) => [...prev, frame]);

    // Send to WebSocket if connected
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        timestamp: frame.timestamp,
        gaze_x: frame.gazeX,
        gaze_y: frame.gazeY,
        emotions: frame.emotions,
        dominant_emotion: frame.dominantEmotion,
        face_detected: frame.faceDetected,
      }));
    }
  }, [ws]);

  // Handle end of camera capture session
  const handleCameraEnd = useCallback(async () => {
    if (sessionId) {
      try {
        await endSession(sessionId);
      } catch {}
    }
    if (ws) {
      ws.close();
      setWs(null);
    }
    setSessionId(null);
  }, [sessionId, ws]);

  // Toggle camera mode on/off
  const handleCameraToggle = useCallback(async (enabled: boolean) => {
    if (enabled) {
      setCameraActivating(true);
      try {
        // Create session via API
        const result = await createSession(projectId);
        const newSessionId = result.session_id;
        setSessionId(newSessionId);

        // Connect WebSocket
        const wsInstance = createWebSocket(newSessionId);
        setWs(wsInstance);
        wsInstance.onopen = () => console.log("[WS] Camera session connected:", newSessionId);
        wsInstance.onerror = () => console.warn("[WS] Camera session connection failed — local mode only");
        wsInstance.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === "ack") { /* frame received */ }
          } catch {}
        };

        setCameraMode(true);
      } catch {
        console.error("Failed to start camera session");
      } finally {
        setCameraActivating(false);
      }
    } else {
      await handleCameraEnd();
      setCameraMode(false);
    }
  }, [projectId, handleCameraEnd]);

  return (
    <div className="viewer-test-page">
      {/* Camera capture UI (floating panel) */}
      {cameraMode && sessionId && (
        <CameraCaptureUI
          sessionId={sessionId}
          onFrame={handleGazeFrame}
          onEnd={() => handleCameraToggle(false)}
        />
      )}

      <div className="viewer-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <img src="/ui/大ui.png" alt="Emotion Puppet" style={{ width: 28, height: 28, objectFit: 'contain' }} />
          <span className="viewer-brand" style={{ color: 'var(--primary)', fontWeight: 800 }}>
            Emotion Puppet 观众测试
            {cameraMode && (
              <span style={{
                marginLeft: 8, padding: '2px 8px', borderRadius: 6,
                background: 'rgba(14,165,165,0.15)', border: '1px solid rgba(14,165,165,0.3)',
                fontSize: 10, color: 'var(--primary)',
              }}>
                摄像头模式
              </span>
            )}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Camera toggle (only show if no pre-assigned camera session) */}
          {!initCameraSessionId && (
            <label style={{
              display: 'flex', alignItems: 'center', gap: 6, fontSize: 12,
              cursor: 'pointer', color: cameraMode ? '#10B981' : 'var(--muted)',
              fontWeight: cameraMode ? 800 : 400,
            }}>
              <input
                type="checkbox"
                checked={cameraMode}
                onChange={(e) => handleCameraToggle(e.target.checked)}
                disabled={cameraActivating}
                style={{ accentColor: '#10B981' }}
              />
              {cameraActivating ? '开启中...' : cameraMode ? '摄像头模式' : '开启摄像头'}
            </label>
          )}
          {cameraMode && gazeFrames.length > 0 && (
            <span style={{
              padding: '4px 10px', borderRadius: 8,
              background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)',
              fontSize: 11, color: '#10B981',
            }}>
              眼动帧: {gazeFrames.length}
            </span>
          )}
          <span className="viewer-counter">已收到 <strong style={{ color: 'var(--primary)' }}>{events.length}</strong> 条反馈</span>
        </div>
      </div>

      {phase === "watching" && (
        <div className="viewer-watching-phase">
          {videoStartTime !== null && (
            <div style={{
              padding: '10px 16px', borderRadius: 'var(--radius-sm)',
              background: 'var(--primary-soft)', border: '1px solid rgba(14,165,165,0.2)',
              fontSize: 13, color: 'var(--primary)', textAlign: 'center', marginBottom: 8,
            }}>
              已恢复上次的观看进度（{Math.floor(videoStartTime / 60)}:{Math.floor(videoStartTime % 60).toString().padStart(2, '0')}）
            </div>
          )}
          <ViewerVideoPlayer
            src={DEMO_VIDEO_URL}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleVideoEnd}
            initialTime={videoStartTime ?? undefined}
          />
          <FeedbackButtons
            onFeedback={handleFeedback}
            disabled={false}
            currentTime={currentTime}
          />
          <div className="event-log">
            <h4>
              <span>已记录反馈</span>
              {events.length > 0 && (
                <span style={{ float: 'right', fontSize: 11, color: 'var(--muted)', fontWeight: 400 }}>
                  {events.length} 条
                </span>
              )}
            </h4>
            {events.length === 0 && (
              <p className="no-events">还没有反馈，继续看视频随时点击上方按钮</p>
            )}
            {events.slice(-5).map((evt) => (
              <div key={evt.id} className="event-log-item">
                <span className="event-time">{Math.floor(evt.timestamp / 60)}:{Math.floor(evt.timestamp % 60).toString().padStart(2, '0')}</span>
                <span className="event-type">
                  <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: 'var(--primary)', marginRight: 4 }} />
                  {evt.event_type}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {phase === "survey" && (
        <EndSurvey onSubmit={handleSurveySubmit} />
      )}

      {phase === "done" && (
        <div className="viewer-done">
          <div style={{ fontSize: 64, marginBottom: 20 }}>🎉</div>
          <h2>感谢参与！</h2>
          <p>你的反馈已记录，感谢帮助创作者改进内容</p>
          {cameraMode && gazeFrames.length > 0 && (
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>
              同时记录了 {gazeFrames.length} 帧眼动+情绪数据
            </p>
          )}
          <p className="done-hint">共提交 {events.length} 条实时反馈</p>
        </div>
      )}
    </div>
  );
}
