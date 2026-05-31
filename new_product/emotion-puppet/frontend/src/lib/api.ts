// ============================================================
// Emotion Puppet - API 调用层
// ============================================================

import type {
  Project,
  DiagnosisReport,
  ViewerTestSession,
  ViewerTestSubmission,
} from "./types";
import type { GazeEmotionFrame } from "./camera-capture";
import {
  MOCK_PROJECT,
  MOCK_DIAGNOSIS_REPORT,
} from "./mock-data";

// 通过 Vite 开发服务器代理访问后端（生产环境用 Nginx/Caddy 反向代理）
const API_BASE = "/api";

// ---------- 项目 API ----------

export async function createProject(data: Partial<Project>): Promise<Project> {
  try {
    const res = await fetch(`${API_BASE}/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`创建项目失败: ${res.statusText}`);
    return res.json();
  } catch {
    // Fallback to mock when backend is unavailable
    return { ...MOCK_PROJECT, id: `proj_${Date.now()}`, title: data.title ?? "新建项目", video_url: data.video_url ?? "" };
  }
}

export async function getProject(id: string): Promise<Project> {
  try {
    const res = await fetch(`${API_BASE}/projects/${id}`);
    if (!res.ok) throw new Error(`获取项目失败: ${res.statusText}`);
    return res.json();
  } catch {
    return { ...MOCK_PROJECT, id };
  }
}

export async function uploadVideo(projectId: string, file: File): Promise<{ video_url: string }> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/projects/${projectId}/video`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error(`上传视频失败: ${res.statusText}`);
  return res.json();
}

export async function startAnalysis(projectId: string): Promise<{ task_id: string; status: string }> {
  try {
    const res = await fetch(`${API_BASE}/projects/${projectId}/analyze`, {
      method: "POST",
    });
    if (!res.ok) throw new Error(`启动分析失败: ${res.statusText}`);
    return res.json();
  } catch {
    return { task_id: `mock_task_${Date.now()}`, status: "processing" };
  }
}

// ---------- 分析状态 API ----------

export interface AnalysisStatus {
  task_id: string;
  project_id: string;
  status: "pending" | "processing" | "done" | "failed";
  progress: number;
  stage: string;
  error?: string;
}

export async function getAnalysisStatus(projectId: string, taskId: string): Promise<AnalysisStatus> {
  const res = await fetch(`${API_BASE}/projects/${projectId}/analysis-status?task_id=${taskId}`);
  if (!res.ok) throw new Error(`获取分析状态失败: ${res.statusText}`);
  return res.json();
}

export async function pollAnalysisUntilDone(
  projectId: string,
  taskId: string,
  onProgress?: (progress: number, stage: string) => void,
  maxAttempts: number = 120,
  intervalMs: number = 3000,
): Promise<AnalysisStatus> {
  for (let i = 0; i < maxAttempts; i++) {
    const status = await getAnalysisStatus(projectId, taskId);
    onProgress?.(status.progress, status.stage);
    if (status.status === "done") return status;
    if (status.status === "failed") throw new Error(status.error ?? "分析失败");
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error("分析超时");
}

// ---------- 诊断 API ----------

export async function getDiagnosis(projectId: string): Promise<DiagnosisReport> {
  try {
    const res = await fetch(`${API_BASE}/projects/${projectId}/diagnosis`);
    if (!res.ok) throw new Error(`获取诊断结果失败: ${res.statusText}`);
    return res.json();
  } catch {
    return MOCK_DIAGNOSIS_REPORT;
  }
}

// ---------- 观众测试 API ----------

export async function createViewerTest(projectId: string): Promise<ViewerTestSession> {
  try {
    const res = await fetch(`${API_BASE}/projects/${projectId}/viewer-test`, {
      method: "POST",
    });
    if (!res.ok) throw new Error(`创建测试链接失败: ${res.statusText}`);
    return res.json();
  } catch {
    return {
      project_id: projectId,
      test_token: `mock_${Date.now()}`,
      test_url: `http://localhost:3000/#/test/viewer?project=${projectId}&token=mock_${Date.now()}`,
      created_at: new Date().toISOString(),
      feedback_count: 0,
    };
  }
}

export async function submitViewerFeedback(submission: ViewerTestSubmission): Promise<{ success: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/viewer-feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(submission),
    });
    if (!res.ok) throw new Error(`提交反馈失败: ${res.statusText}`);
    return res.json();
  } catch {
    console.warn("[API] 提交反馈失败，切换到 Mock 模式");
    return { success: true };
  }
}

// ---------- Mock 模式（后端未启动时使用） ----------

let useMock = true;

export function setMockMode(enabled: boolean) {
  useMock = enabled;
}

export function isMockMode(): boolean {
  return useMock;
}

// 封装的统一请求函数，支持 mock fallback
export async function apiRequest<T>(
  fetcher: () => Promise<T>,
  mockData: T
): Promise<T> {
  if (useMock) return mockData;
  try {
    return await fetcher();
  } catch {
    console.warn("[API] 后端不可用，切换到 Mock 模式");
    useMock = true;
    return mockData;
  }
}

export async function fetchProject(id: string): Promise<Project> {
  return apiRequest(() => getProject(id), MOCK_PROJECT);
}

export async function fetchDiagnosis(projectId: string): Promise<DiagnosisReport> {
  return apiRequest(() => getDiagnosis(projectId), MOCK_DIAGNOSIS_REPORT);
}

// ---------- Session API (gaze + emotion capture) ----------

export interface SessionSummary {
  session_id: string;
  project_id: string;
  duration_seconds: number;
  total_frames: number;
  valid_frames: number;
  face_detection_rate: number;
  avg_emotions: Record<string, number>;
  dominant_emotion: string;
  emotion_peaks: Array<{ emotion: string; timestamp: number; value: number }>;
  focus_regions: Array<{ x: number; y: number; weight: number }>;
  avg_gaze_x: number;
  avg_gaze_y: number;
}

export async function createSession(projectId: string): Promise<{ session_id: string }> {
  try {
    const res = await fetch(`${API_BASE}/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projectId }),
    });
    if (!res.ok) throw new Error(`创建 Session 失败: ${res.statusText}`);
    return res.json();
  } catch {
    return { session_id: `session_mock_${Date.now()}` };
  }
}

export async function startSession(sessionId: string): Promise<void> {
  try {
    await fetch(`${API_BASE}/sessions/${sessionId}/start`, { method: "POST" });
  } catch {
    // silently ignore
  }
}

export async function endSession(sessionId: string): Promise<SessionSummary> {
  try {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/end`, { method: "POST" });
    if (!res.ok) throw new Error(`结束 Session 失败`);
    return res.json();
  } catch {
    return {
      session_id: sessionId,
      project_id: "proj_demo_001",
      duration_seconds: 180,
      total_frames: 180,
      valid_frames: 162,
      face_detection_rate: 0.9,
      avg_emotions: { angry: 0.02, disgust: 0.01, fear: 0.03, happy: 0.71, sad: 0.05, surprise: 0.08, neutral: 0.1 },
      dominant_emotion: "happy",
      emotion_peaks: [
        { emotion: "happy", timestamp: 45000, value: 0.89 },
        { emotion: "surprise", timestamp: 120000, value: 0.72 },
      ],
      focus_regions: [
        { x: 0.5, y: 0.4, weight: 0.72 },
        { x: 0.25, y: 0.3, weight: 0.18 },
      ],
      avg_gaze_x: 0.48,
      avg_gaze_y: 0.38,
    };
  }
}

export async function getSessionSummary(sessionId: string): Promise<SessionSummary> {
  try {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/summary`);
    if (!res.ok) throw new Error(`获取 Session Summary 失败`);
    return res.json();
  } catch {
    return endSession(sessionId);
  }
}

/** Raw frame data returned by backend */
export interface SessionFrameData {
  frames: Array<{
    timestamp: number;
    gaze_x: number;
    gaze_y: number;
    emotions: Record<string, number>;
    dominant_emotion: string;
    face_detected: boolean;
  }>;
}

/**
 * Fetch raw gaze+emotion frames for a session.
 * Converts snake_case backend response to camelCase GazeEmotionFrame.
 */
export async function getSessionFrames(sessionId: string): Promise<GazeEmotionFrame[]> {
  try {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/data`);
    if (!res.ok) throw new Error(`获取 Session 帧数据失败`);
    const data: SessionFrameData = await res.json();
    return data.frames.map((f) => ({
      timestamp: f.timestamp,
      gazeX: f.gaze_x,
      gazeY: f.gaze_y,
      emotions: f.emotions as Record<EmotionType, number>,
      dominantEmotion: f.dominant_emotion as EmotionType,
      faceDetected: f.face_detected,
    }));
  } catch {
    return [];
  }
}

/** EmotionType for use in type-safe API functions */
type EmotionType = 'angry' | 'disgust' | 'fear' | 'happy' | 'sad' | 'surprise' | 'neutral';

export function createWebSocket(sessionId: string): WebSocket {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const wsUrl = `${proto}//${window.location.host}/ws/session/${sessionId}`;
  return new WebSocket(wsUrl);
}

// ---------- Multi-session aggregation ----------

export interface AggregatedSessionSummary {
  session_count: number;
  total_frames: number;
  valid_frames: number;
  face_detection_rate: number;
  duration_seconds: number;
  avg_emotions: Record<string, number>;
  dominant_emotion: string;
  emotion_peaks: Array<{ emotion: string; timestamp: number; value: number }>;
  focus_regions: Array<{ x: number; y: number; weight: number }>;
  avg_gaze_x: number;
  avg_gaze_y: number;
  sessions: SessionSummary[];
}

/**
 * Aggregate multiple session summaries into a single view.
 * Averages emotion values, merges emotion peaks, combines focus regions.
 */
export function aggregateSessionSummaries(summaries: SessionSummary[]): AggregatedSessionSummary {
  if (summaries.length === 0) {
    return {
      session_count: 0,
      total_frames: 0,
      valid_frames: 0,
      face_detection_rate: 0,
      duration_seconds: 0,
      avg_emotions: { angry: 0, disgust: 0, fear: 0, happy: 0, sad: 0, surprise: 0, neutral: 1 },
      dominant_emotion: 'neutral',
      emotion_peaks: [],
      focus_regions: [],
      avg_gaze_x: 0.5,
      avg_gaze_y: 0.5,
      sessions: [],
    };
  }

  const emotionKeys = ['angry', 'disgust', 'fear', 'happy', 'sad', 'surprise', 'neutral'];

  // Average emotions
  const avgEmotions: Record<string, number> = {};
  for (const key of emotionKeys) {
    const vals = summaries
      .map((s) => s.avg_emotions?.[key] ?? 0)
      .filter((v) => v !== undefined);
    avgEmotions[key] = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  }

  // Weighted dominant emotion (by session frame count)
  const emotionCounts: Record<string, number> = {};
  for (const key of emotionKeys) emotionCounts[key] = 0;
  for (const s of summaries) {
    emotionCounts[s.dominant_emotion] = (emotionCounts[s.dominant_emotion] ?? 0) + s.valid_frames;
  }
  const dominantEmotion = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'neutral';

  // Merge all emotion peaks, sort by value, take top 5
  const allPeaks = summaries.flatMap((s) => s.emotion_peaks ?? []);
  const emotionPeaks = allPeaks
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
    .slice(0, 5);

  // Average gaze position
  const avgGazeX = summaries.reduce((sum, s) => sum + (s.avg_gaze_x ?? 0.5), 0) / summaries.length;
  const avgGazeY = summaries.reduce((sum, s) => sum + (s.avg_gaze_y ?? 0.5), 0) / summaries.length;

  return {
    session_count: summaries.length,
    total_frames: summaries.reduce((sum, s) => sum + s.total_frames, 0),
    valid_frames: summaries.reduce((sum, s) => sum + s.valid_frames, 0),
    face_detection_rate: summaries.length > 0
      ? summaries.reduce((sum, s) => sum + s.face_detection_rate, 0) / summaries.length
      : 0,
    duration_seconds: summaries.length > 0
      ? summaries.reduce((sum, s) => sum + s.duration_seconds, 0) / summaries.length
      : 0,
    avg_emotions: avgEmotions,
    dominant_emotion: dominantEmotion,
    emotion_peaks: emotionPeaks,
    focus_regions: summaries.flatMap((s) => s.focus_regions ?? []).slice(0, 3),
    avg_gaze_x: avgGazeX,
    avg_gaze_y: avgGazeY,
    sessions: summaries,
  };
}

export async function getSessionsForProject(projectId: string): Promise<SessionSummary[]> {
  try {
    const res = await fetch(`${API_BASE}/sessions?project_id=${encodeURIComponent(projectId)}`);
    if (!res.ok) throw new Error('获取 Session 列表失败');

    const sessions: Array<{ session_id: string; status: string }> = await res.json();
    const summaries: SessionSummary[] = [];

    for (const s of sessions) {
      if (s.status === 'ended') {
        try {
          const sum = await fetch(`${API_BASE}/sessions/${s.session_id}/summary`);
          if (sum.ok) {
            summaries.push(await sum.json());
          }
        } catch {
          // Skip failed summaries
        }
      }
    }
    return summaries;
  } catch {
    return [];
  }
}
