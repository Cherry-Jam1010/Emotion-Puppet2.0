import { useState, useRef } from "react";
import { MOCK_PROJECT, MOCK_VIEWER_EVENTS, MOCK_GAZE_FRAMES } from "../../lib/mock-data";
import EmotionCurveChart from "../../components/session/EmotionCurveChart";
import GazeHeatmap from "../../components/session/GazeHeatmap";
import CameraCaptureUI from "../../components/session/CameraCaptureUI";
import { createWebSocket, createSession, endSession } from "../../lib/api";
import type { GazeEmotionFrame } from "../../lib/camera-capture";
import { emotionIcon } from "../../lib/emotion-constants";

const DEMO_VIDEO_URL = MOCK_PROJECT.video_url ?? "";

const FEEDBACK_OPTIONS = [
  { type: "want_to_continue", label: "想继续看", emoji: "👀", color: "#5BC8C8" },
  { type: "want_to_skip", label: "想划走", emoji: "⏭", color: "#F25C54" },
  { type: "bored", label: "有点无聊", emoji: "😴", color: "#F0A040" },
  { type: "confused", label: "没看懂", emoji: "😕", color: "#B07FD4" },
  { type: "touched", label: "被打动", emoji: "❤️", color: "#E88A9E" },
  { type: "want_to_comment", label: "想说两句", emoji: "💬", color: "#5BAFD4" },
];

const SURVEY_QUESTIONS = [
  { id: "q1", question: "你最想继续看的地方是哪里？（大概时间段）", placeholder: "例如：2分钟到3分钟之间" },
  { id: "q2", question: "你最想划走的地方是哪里？（大概时间段）", placeholder: "例如：开头30秒" },
  { id: "q3", question: "你觉得这个视频最应该改哪里？", placeholder: "例如：开头太快了，或者中间有点无聊" },
];

const DEMO_AUTO_EVENTS = MOCK_VIEWER_EVENTS.slice(0, 8).map((e) => ({
  type: e.event_type,
  label: e.event_type.replace(/_/g, " "),
  time: `${Math.floor(e.timestamp / 60)}:${Math.floor(e.timestamp % 60).toString().padStart(2, "0")}`,
  color: {
    want_to_continue: "#5BC8C8",
    want_to_skip: "#F25C54",
    bored: "#F0A040",
    confused: "#B07FD4",
    touched: "#E88A9E",
    want_to_comment: "#5BAFD4",
    want_to_save: "#F59E0B",
    want_to_share: "#14B8A6",
  }[e.event_type] ?? "#94a3b8",
}));

export default function DemoViewerTest() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<"watching" | "survey" | "done">("watching");
  const [currentTime, setCurrentTime] = useState(0);
  const [events, setEvents] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [autoPlayDemo, setAutoPlayDemo] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Camera mode
  const [cameraMode, setCameraMode] = useState(false);
  const [cameraActivating, setCameraActivating] = useState(false);
  const [cameraSessionId, setCameraSessionId] = useState<string | null>(null);
  const [gazeFrames, setGazeFrames] = useState<GazeEmotionFrame[]>([]);
  const [gazeWs, setGazeWs] = useState<WebSocket | null>(null);
  const [activeGazeTab, setActiveGazeTab] = useState<'curve' | 'heatmap'>('curve');

  function handleGazeFrame(frame: GazeEmotionFrame) {
    setGazeFrames((prev) => [...prev, frame]);
    if (gazeWs && gazeWs.readyState === WebSocket.OPEN) {
      gazeWs.send(JSON.stringify({
        timestamp: frame.timestamp,
        gaze_x: frame.gazeX,
        gaze_y: frame.gazeY,
        emotions: frame.emotions,
        dominant_emotion: frame.dominantEmotion,
        face_detected: frame.faceDetected,
      }));
    }
  }

  // Triggered by user clicking the "开启摄像头" checkbox — this is the user gesture
  async function handleCameraToggle(enabled: boolean) {
    if (enabled) {
      setCameraActivating(true);
      try {
        // Step 1: Pre-request camera permission (user gesture, triggers browser prompt)
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          stream.getTracks().forEach(t => t.stop());
        } catch {
          // Permission denied or no camera — still allow local mode
        }

        // Step 2: Create session and connect WebSocket
        const result = await createSession(MOCK_PROJECT.id ?? "proj_demo_001");
        const sid = result.session_id;
        setCameraSessionId(sid);

        const ws = createWebSocket(sid);
        setGazeWs(ws);
        ws.onerror = () => {
          console.warn("[WS] Camera session connection failed — local mode only");
        };

        setCameraMode(true);
      } catch (err) {
        console.error("Failed to create camera session", err);
      } finally {
        setCameraActivating(false);
      }
    } else {
      if (gazeWs) { gazeWs.close(); setGazeWs(null); }
      if (cameraSessionId) {
        endSession(cameraSessionId).catch(() => {});
      }
      setCameraSessionId(null);
      setGazeFrames([]);
      setCameraMode(false);
    }
  }

  function handleCameraEnd() {
    if (gazeWs) { gazeWs.close(); setGazeWs(null); }
    if (cameraSessionId) {
      endSession(cameraSessionId).catch(() => {});
    }
    setCameraSessionId(null);
    setGazeFrames([]);
  }

  function formatTime(seconds: number): string {
    return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2, "0")}`;
  }

  function handleVideoTimeUpdate() {
    if (!videoRef.current) return;
    const t = videoRef.current.currentTime;
    setCurrentTime(t);

    if (autoPlayDemo && events.length < DEMO_AUTO_EVENTS.length) {
      const next = DEMO_AUTO_EVENTS[events.length];
      const [m, s] = next.time.split(":").map(Number);
      const eventSeconds = m * 60 + s;
      if (t >= eventSeconds - 0.5 && t <= eventSeconds + 2) {
        setEvents((prev) => {
          if (prev.some((e) => e.id === `auto_${events.length}`)) return prev;
          return [...prev, { id: `auto_${events.length}`, type: next.type, label: next.label, time: next.time, color: next.color }];
        });
      }
    }
  }

  function handleVideoEnded() {
    setPhase("survey");
  }

  function handleFeedback(type: string, label: string, color: string) {
    setSelected(type);
    setEvents((prev) => [
      ...prev,
      { id: `evt_${Date.now()}`, type, label, time: formatTime(currentTime), color },
    ]);
    setTimeout(() => setSelected(null), 1000);
  }

  function handleSurveyChange(id: string, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }

  function handleSurveySubmit() {
    if (Object.keys(answers).length < SURVEY_QUESTIONS.length) {
      alert("请回答所有问题");
      return;
    }
    // Use mock frames if camera mode wasn't used
    if (!cameraMode && gazeFrames.length === 0) {
      setGazeFrames(MOCK_GAZE_FRAMES.slice(0, 60));
    }
    setPhase("done");
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #FAFBFC 0%, #EDF8F8 60%, #E0F4F4 100%)",
    }}>
      {/* Demo Banner */}
      <div style={{
        padding: "8px 24px",
        background: "linear-gradient(90deg, #5BC8C8, #4ABABA)",
        color: "#fff", display: "flex",
        alignItems: "center", justifyContent: "space-between",
        fontSize: 13,
      }}>
        <div>
          🎭 观众测试演示模式 · 当前为模拟反馈数据
        </div>
        <a href="#/demo" style={{ color: "#fff", textDecoration: "underline", fontWeight: 700 }}>
          ← 返回主页
        </a>
        <a href="#/projects/result" style={{ color: "#fff", textDecoration: "underline", fontWeight: 700 }}>
          前往真实产品 →
        </a>
      </div>

      {/* Header */}
      <div style={{
        padding: "12px 20px",
        background: "var(--panel-solid)",
        borderBottom: "1px solid var(--line)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: 12,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <img src="/ui/大ui.png" alt="EP" style={{ width: 28, height: 28, objectFit: "contain" }} />
          <span style={{ fontSize: 15, fontWeight: 800, color: "var(--primary)" }}>
            Emotion Puppet · 观众测试
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 13, color: "var(--muted)" }}>
            已收到 <strong style={{ color: "var(--primary)", fontSize: 15 }}>{events.length}</strong> 条反馈
          </span>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--muted)", cursor: "pointer" }}>
            <input type="checkbox" checked={autoPlayDemo} onChange={(e) => setAutoPlayDemo(e.target.checked)} style={{ accentColor: "var(--primary)" }} />
            自动播放模拟
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={cameraMode}
              onChange={(e) => handleCameraToggle(e.target.checked)}
              disabled={cameraActivating}
              style={{ accentColor: "#10B981" }}
            />
            <span style={{ color: cameraMode ? "#10B981" : "var(--muted)", fontWeight: cameraMode ? 800 : 400 }}>
              {cameraActivating ? "开启中..." : cameraMode ? "摄像头模式" : "开启摄像头"}
            </span>
          </label>
        </div>
      </div>

      {/* Camera capture floating panel */}
      {cameraMode && cameraSessionId && (
        <CameraCaptureUI
          sessionId={cameraSessionId}
          onFrame={handleGazeFrame}
          onEnd={handleCameraEnd}
        />
      )}

      {/* Watching Phase */}
      {phase === "watching" && (
        <div style={{ maxWidth: 860, margin: "0 auto", padding: "20px" }}>
          {/* Video */}
          <div style={{
            borderRadius: "var(--radius)", overflow: "hidden",
            border: "1px solid var(--line)", background: "#000",
            boxShadow: "var(--shadow-sm)", marginBottom: 20,
          }}>
            <video
              ref={videoRef}
              className="viewer-video"
              src={DEMO_VIDEO_URL}
              controls
              onTimeUpdate={handleVideoTimeUpdate}
              onEnded={handleVideoEnded}
              style={{ maxHeight: "55vh" }}
            />
          </div>

          {/* Feedback Buttons */}
          <div style={{
            background: "var(--panel-solid)", border: "1px solid var(--line)",
            borderRadius: "var(--radius)", padding: "20px", marginBottom: 16,
            boxShadow: "var(--shadow-sm)",
          }}>
            <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 14, textAlign: "center" }}>
              🎯 看视频时随时点击你的感受
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
              {FEEDBACK_OPTIONS.map((opt) => (
                <button
                  key={opt.type}
                  onClick={() => handleFeedback(opt.type, opt.label, opt.color)}
                  style={{
                    display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                    minWidth: 72, padding: "10px 8px", borderRadius: "var(--radius-sm)",
                    border: `1.5px solid ${opt.color}`,
                    background: selected === opt.type ? opt.color : "transparent",
                    color: selected === opt.type ? "#fff" : opt.color,
                    fontSize: 11, fontWeight: 700, cursor: "pointer",
                    transition: "all 0.2s",
                    transform: selected === opt.type ? "scale(0.95)" : "scale(1)",
                  }}
                >
                  <span style={{ fontSize: 22, lineHeight: 1 }}>{opt.emoji}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Event Log */}
          <div style={{
            background: "var(--panel-solid)", border: "1px solid var(--line)",
            borderRadius: "var(--radius)", padding: "16px",
            boxShadow: "var(--shadow-sm)",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <h4 style={{ fontSize: 13, fontWeight: 700 }}>📋 已记录反馈</h4>
              {events.length > 0 && <span style={{ fontSize: 11, color: "var(--muted)" }}>{events.length} 条</span>}
            </div>

            {events.length === 0 ? (
              <p style={{ fontSize: 13, color: "var(--muted)", textAlign: "center", padding: "20px 0" }}>
                还没有反馈，继续看视频随时点击上方按钮
              </p>
            ) : (
              <div style={{ maxHeight: 200, overflowY: "auto" }}>
                {events.map((evt) => (
                  <div key={evt.id} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "6px 0", borderBottom: "1px solid var(--line)",
                    fontSize: 12, animation: "fade-in 0.3s ease-out",
                  }}>
                    <span style={{ color: "var(--primary)", fontWeight: 700, minWidth: 40, fontFamily: "monospace" }}>{evt.time}</span>
                    <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: evt.color, flexShrink: 0 }} />
                    <span style={{ color: "var(--text-2)" }}>{evt.label}</span>
                    {evt.id.startsWith("auto_") && (
                      <span style={{ marginLeft: "auto", fontSize: 10, color: "var(--muted)", background: "var(--panel-soft)", padding: "1px 6px", borderRadius: 999 }}>模拟</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div style={{
              marginTop: 12, padding: "10px 14px", borderRadius: "var(--radius-sm)",
              background: "var(--primary-soft)", border: "1px solid rgba(14,165,165,0.2)",
              fontSize: 12, color: "var(--primary)", textAlign: "center",
            }}>
              💡 提示：开启「自动播放模拟」将自动演示观众反馈流程，或手动点击按钮记录反馈
            </div>
          </div>
        </div>
      )}

      {/* Survey Phase */}
      {phase === "survey" && (
        <div style={{ maxWidth: 600, margin: "40px auto", padding: "0 24px" }}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>🎉</div>
            <h2 className="survey-title">视频观看完成！</h2>
            <p className="survey-subtitle">最后几个问题，帮助创作者了解你的真实感受</p>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              marginTop: 12, padding: "8px 16px", borderRadius: 999,
              background: "var(--primary-soft)", fontSize: 13,
              color: "var(--primary)", fontWeight: 700,
            }}>
              ✅ 观看过程中你记录了 {events.length} 条反馈
            </div>
          </div>

          <div className="survey-questions">
            {SURVEY_QUESTIONS.map((q) => (
              <div key={q.id} className="survey-question-item">
                <label className="survey-question-label" htmlFor={q.id}>{q.question}</label>
                <textarea
                  id={q.id} className="survey-textarea" placeholder={q.placeholder}
                  value={answers[q.id] || ""} onChange={(e) => handleSurveyChange(q.id, e.target.value)} rows={3}
                />
              </div>
            ))}
          </div>

          <button className="survey-submit-btn" onClick={handleSurveySubmit}>提交反馈</button>
        </div>
      )}

      {/* Done Phase */}
      {phase === "done" && (
        <div style={{ maxWidth: 500, margin: "80px auto", textAlign: "center", padding: "0 24px" }}>
          <div style={{ fontSize: 72, marginBottom: 24 }}>🎊</div>
          <h2 style={{ fontSize: 28, fontWeight: 900, marginBottom: 16, letterSpacing: "-0.02em" }}>感谢参与！</h2>
          <p style={{ fontSize: 15, color: "var(--muted)", lineHeight: 1.7, marginBottom: 20 }}>
            你的反馈已记录，感谢帮助创作者改进内容
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 24 }}>
            {[
              { label: "实时反馈", value: `${events.length} 条`, icon: "💬" },
              { label: "观看时长", value: `${Math.floor(currentTime / 60)}分${Math.floor(currentTime % 60)}秒`, icon: "⏱" },
              { label: "情绪峰值", value: cameraMode && gazeFrames.length > 0 ? `${Math.min(3, gazeFrames.filter(f => f.dominantEmotion === 'happy').length)} 个` : "1:48", icon: "❤️" },
            ].map((stat) => (
              <div key={stat.label} style={{
                padding: "14px 10px", borderRadius: 12,
                background: "var(--primary-soft)", border: "1px solid rgba(14,165,165,0.2)", textAlign: "center",
              }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>{stat.icon}</div>
                <div style={{ fontSize: 18, fontWeight: 900, color: "var(--primary)" }}>{stat.value}</div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Emotion data summary if camera was used */}
          {gazeFrames.length > 0 && (
            <div style={{ marginBottom: 24, textAlign: "left" }}>
              <div style={{
                padding: "12px 16px", borderRadius: 12,
                background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)",
                marginBottom: 12,
              }}>
                <span style={{ fontSize: 13, color: "#10B981", fontWeight: 800 }}>
                  摄像头采集完成 · 采集 {gazeFrames.length} 帧眼动+情绪数据
                </span>
              </div>

              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                {([['curve', '情绪曲线'], ['heatmap', '眼动热图']] as [string, string][]).map(([tab, label]) => (
                  <button
                    key={tab}
                    onClick={() => setActiveGazeTab(tab as 'curve' | 'heatmap')}
                    style={{
                      padding: "6px 14px", borderRadius: 8, fontSize: 12, fontWeight: 700,
                      border: `1.5px solid ${activeGazeTab === tab ? "#10B981" : "var(--line)"}`,
                      background: activeGazeTab === tab ? "rgba(16,185,129,0.1)" : "transparent",
                      color: activeGazeTab === tab ? "#10B981" : "var(--muted)",
                      cursor: "pointer",
                    }}
                  >
                    {tab === 'curve' ? "情绪曲线" : "眼动热图"}
                  </button>
                ))}
              </div>

              {activeGazeTab === 'curve' && (
                <EmotionCurveChart frames={gazeFrames} width={420} height={180} />
              )}
              {activeGazeTab === 'heatmap' && (
                <GazeHeatmap
                  gazePoints={gazeFrames.map(f => ({ x: f.gazeX, y: f.gazeY, t: f.timestamp, weight: 1 }))}
                  width={420}
                  height={237}
                />
              )}
            </div>
          )}

          <p style={{ fontSize: 14, color: "var(--primary)", fontWeight: 700 }}>
            ✅ 共提交 {events.length} 条实时反馈 + 3 个开放式回答
            {gazeFrames.length > 0 && ` + ${gazeFrames.length} 帧眼动情绪数据`}
          </p>

          <div style={{ marginTop: 24 }}>
            <button className="btn btn-primary btn-lg" onClick={() => { setPhase("watching"); setEvents([]); setAnswers({}); setCurrentTime(0); }}>
              🔄 再看一遍
            </button>
          </div>
          <div style={{ marginTop: 12 }}>
            <a href="#/demo/result" className="btn btn-ghost btn-lg" style={{ textDecoration: "none" }}>
              📊 查看完整诊断报告
            </a>
          </div>
          <div style={{ marginTop: 8 }}>
            <a href="#/projects/result" className="btn btn-lg" style={{ textDecoration: "none", background: "var(--primary-soft)", color: "var(--primary)", border: "1.5px solid rgba(14,165,165,0.3)", fontWeight: 700 }}>
              🚀 前往真实产品页
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
