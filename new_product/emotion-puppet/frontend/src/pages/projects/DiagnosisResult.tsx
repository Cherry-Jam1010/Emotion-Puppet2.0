import { useEffect, useState } from "react";
import DiagnosisDashboard from "../../components/diagnosis/DiagnosisDashboard";
import {
  fetchProject,
  fetchDiagnosis,
  createViewerTest,
  getSessionsForProject,
  aggregateSessionSummaries,
  getSessionFrames,
  startAnalysis,
  pollAnalysisUntilDone,
} from "../../lib/api";
import type { DiagnosisReport, Project, ViewerTestSession } from "../../lib/types";
import { MOCK_DIAGNOSIS_REPORT, MOCK_PROJECT, MOCK_GAZE_FRAMES } from "../../lib/mock-data";
import type { AggregatedSessionSummary } from "../../lib/api";
import type { GazeEmotionFrame } from "../../lib/camera-capture";
import { exportDiagnosisToPdf } from "../../lib/pdf-export";

const STAGE_LABELS: Record<string, string> = {
  analyzing_video: "分析视频内容...",
  generating_subtitles: "生成字幕...",
  audio_emotion_sampling: "采样音频情绪...",
  llm_diagnosis: "AI 诊断分析...",
  assembling: "组装报告...",
};

interface DiagnosisResultProps {
  projectId?: string;
}

export default function DiagnosisResult({ projectId }: DiagnosisResultProps) {
  const [report, setReport] = useState<DiagnosisReport | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [testSession, setTestSession] = useState<ViewerTestSession | null>(null);
  const [generatingTest, setGeneratingTest] = useState(false);
  const [aggregatedSession, setAggregatedSession] = useState<AggregatedSessionSummary | null>(null);
  const [sessionFrames, setSessionFrames] = useState<GazeEmotionFrame[]>([]);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // 诊断状态
  const [analysisPhase, setAnalysisPhase] = useState<"idle" | "analyzing">("idle");
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisStageLabel, setAnalysisStageLabel] = useState("");

  // 是否为 Demo 模式
  const isDemo = !projectId;

  useEffect(() => {
    if (isDemo) {
      setReport(MOCK_DIAGNOSIS_REPORT);
      setProject(MOCK_PROJECT);
      setAggregatedSession({
        session_count: 2, total_frames: 360, valid_frames: 320,
        face_detection_rate: 0.89, duration_seconds: 180,
        avg_emotions: { angry: 0.02, disgust: 0.01, fear: 0.03, happy: 0.72, sad: 0.05, surprise: 0.09, neutral: 0.08 },
        dominant_emotion: 'happy',
        emotion_peaks: [
          { emotion: 'happy', timestamp: 45000, value: 0.89 },
          { emotion: 'surprise', timestamp: 120000, value: 0.72 },
          { emotion: 'happy', timestamp: 150000, value: 0.81 },
        ],
        focus_regions: [
          { x: 0.5, y: 0.4, weight: 0.72 },
          { x: 0.25, y: 0.3, weight: 0.18 },
          { x: 0.75, y: 0.6, weight: 0.10 },
        ],
        avg_gaze_x: 0.48, avg_gaze_y: 0.38,
        sessions: [],
      });
      setSessionFrames(MOCK_GAZE_FRAMES.slice(0, 120));
      setLoading(false);
      return;
    }

    async function load() {
      setLoading(true);
      setError(null);
      const id = projectId!;
      try {
        const [p, r] = await Promise.all([fetchProject(id), fetchDiagnosis(id)]);
        setProject(p);
        setReport(r ?? null);

        // 加载观众 session 数据
        try {
          const sessions = await getSessionsForProject(id);
          if (sessions.length > 0) {
            const aggregated = aggregateSessionSummaries(sessions);
            setAggregatedSession(aggregated);
            const allFrames: GazeEmotionFrame[] = [];
            for (const s of sessions) {
              if (s.total_frames > 0) {
                try {
                  const frames = await getSessionFrames(s.session_id);
                  allFrames.push(...frames);
                } catch { /* skip */ }
              }
            }
            if (allFrames.length > 0) setSessionFrames(allFrames);
          }
        } catch { /* no sessions yet */ }
      } catch (e) {
        setError(e instanceof Error ? e.message : "加载失败");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [projectId, isDemo]);

  // 创作者点击「开始诊断」→ 触发后端 LLM 诊断（接入观众数据）
  async function handleStartDiagnosis() {
    if (!projectId) return;
    setAnalysisPhase("analyzing");
    setAnalysisProgress(0);
    setAnalysisStageLabel("正在启动分析...");
    setToast("正在启动 AI 诊断...");
    try {
      const { task_id } = await startAnalysis(projectId);
      const result = await pollAnalysisUntilDone(
        projectId,
        task_id,
        (prog, stage) => {
          setAnalysisProgress(prog);
          setAnalysisStageLabel(STAGE_LABELS[stage] ?? stage);
        },
        120, 3000,
      );
      // 重新拉取诊断报告
      const r = await fetchDiagnosis(projectId);
      setReport(r);
      setAnalysisPhase("idle");
      setToast("诊断完成！");
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setAnalysisPhase("idle");
      setToast("诊断失败，请重试");
      setTimeout(() => setToast(null), 3000);
    }
  }

  async function handleGenerateTestLink() {
    if (!projectId) return;
    setGeneratingTest(true);
    try {
      const session = await createViewerTest(projectId);
      setTestSession(session);
    } catch {
      setError("生成测试链接失败");
    } finally {
      setGeneratingTest(false);
    }
  }

  async function handleExportPdf() {
    const element = document.getElementById('diagnosis-dashboard-root');
    if (!element) return;
    setExportingPdf(true);
    setToast('正在生成 PDF 报告...');
    try {
      await exportDiagnosisToPdf(element, {
        filename: `emotion-puppet-${project?.title || 'report'}-${Date.now()}`,
        projectTitle: project?.title || '',
        overallScore: report?.overall_score,
        hookScore: report?.hook_score,
        emotionAchievement: report?.emotion_achievement,
        dropoffRisk: report?.dropoff_risk,
      });
      setToast('PDF 已下载！');
      setTimeout(() => setToast(null), 3000);
    } catch {
      setToast('PDF 导出失败，请重试');
      setTimeout(() => setToast(null), 3000);
    } finally {
      setExportingPdf(false);
    }
  }

  function copyTestLink() {
    if (testSession?.test_url) {
      navigator.clipboard.writeText(testSession.test_url).then(() => {
        setToast("测试链接已复制到剪贴板！");
        setTimeout(() => setToast(null), 3000);
      });
    }
  }

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 400, gap: 16 }}>
        <div style={{ width: 48, height: 48, border: "3px solid #e5e7eb", borderTopColor: "#5BC8C8", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
        <p style={{ color: "#6b7280", fontSize: 14 }}>正在加载...</p>
      </div>
    );
  }

  // ── 尚未开始诊断状态 ──────────────────────────────────────────────────────────
  // 当 report 为 null 且不是 demo 模式时，显示引导页
  if (!isDemo && !report && !error) {
    return (
      <div style={{
        minHeight: "60vh", display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", gap: 24,
        padding: "40px 24px",
      }}>
        <div style={{ fontSize: 64, marginBottom: 8 }}>📊</div>
        <h2 style={{ fontSize: 24, fontWeight: 900, letterSpacing: "-0.02em", color: "var(--text)" }}>
          尚未开始诊断
        </h2>
        <p style={{ fontSize: 15, color: "var(--muted)", textAlign: "center", maxWidth: 440, lineHeight: 1.7 }}>
          视频已上传成功。接下来请生成观众测试链接，<br />
          发送给真实观众收集反馈数据。<br />
          收集到足够数据后，再进行 AI 诊断分析。
        </p>

        {/* 步骤指引 */}
        <div style={{
          background: "var(--panel-solid)", border: "1px solid var(--line)",
          borderRadius: 12, padding: "20px 28px", maxWidth: 480, width: "100%",
        }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 16 }}>
            诊断流程
          </div>
          {[
            { step: 1, emoji: "✅", label: "上传视频", desc: "已上传完成" },
            { step: 2, emoji: "👉", label: "生成测试链接", desc: "发送给真实观众" },
            { step: 3, emoji: "⏳", label: "等待观众反馈", desc: "收集情绪、眼动、问卷数据" },
            { step: 4, emoji: "🤖", label: "AI 诊断分析", desc: "点击下方按钮开始" },
          ].map(({ step, emoji, label, desc }) => (
            <div key={step} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: step < 4 ? 12 : 0 }}>
              <span style={{ fontSize: 18, width: 28, textAlign: "center", flexShrink: 0 }}>{emoji}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{label}</div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{desc}</div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <button
            onClick={handleGenerateTestLink}
            disabled={generatingTest}
            style={{
              padding: "12px 28px", borderRadius: 10, border: "none",
              background: generatingTest ? "rgba(14,165,165,0.4)" : "var(--primary)",
              color: "#fff", fontSize: 15, fontWeight: 800, cursor: generatingTest ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", gap: 8,
            }}
          >
            {generatingTest ? "生成中..." : "🔗 生成观众测试链接"}
          </button>
        </div>

        {testSession && (
          <div style={{
            background: "rgba(14,165,165,0.08)", border: "1px solid rgba(14,165,165,0.2)",
            borderRadius: 10, padding: "14px 20px", maxWidth: 480, width: "100%",
          }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--primary)", marginBottom: 8 }}>
              测试链接已生成
            </div>
            <div style={{
              background: "#fff", border: "1px solid var(--line)", borderRadius: 6,
              padding: "8px 12px", fontSize: 12, color: "var(--muted)", wordBreak: "break-all",
              marginBottom: 10,
            }}>
              {testSession.test_url}
            </div>
            <button
              onClick={copyTestLink}
              style={{
                padding: "6px 16px", borderRadius: 6, border: "none",
                background: "var(--primary)", color: "#fff", fontSize: 13, fontWeight: 700,
                cursor: "pointer",
              }}
            >
              复制链接
            </button>
          </div>
        )}

        {/* 观众数据统计 */}
        {aggregatedSession && aggregatedSession.session_count > 0 && (
          <div style={{
            background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)",
            borderRadius: 10, padding: "14px 20px", maxWidth: 480, width: "100%",
          }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#10B981", marginBottom: 6 }}>
              已收到观众数据
            </div>
            <div style={{ display: "flex", gap: 16, fontSize: 13, color: "var(--text-2)" }}>
              <span>观众会话：<strong>{aggregatedSession.session_count}</strong> 个</span>
              <span>有效帧：<strong>{aggregatedSession.valid_frames}</strong> 帧</span>
              <span>时长：<strong>{Math.round(aggregatedSession.duration_seconds)}s</strong></span>
            </div>
            <button
              onClick={handleStartDiagnosis}
              style={{
                marginTop: 12, padding: "10px 24px", borderRadius: 8, border: "none",
                background: "linear-gradient(135deg, #10B981, #059669)",
                color: "#fff", fontSize: 14, fontWeight: 800, cursor: "pointer",
              }}
            >
              🤖 开始 AI 诊断分析
            </button>
          </div>
        )}

        {aggregatedSession && aggregatedSession.session_count === 0 && (
          <p style={{ fontSize: 13, color: "var(--muted)", textAlign: "center" }}>
            还没有观众数据，继续等待观众提交反馈
          </p>
        )}
      </div>
    );
  }

  // ── 诊断分析中状态 ────────────────────────────────────────────────────────────
  if (analysisPhase === "analyzing") {
    return (
      <div style={{
        minHeight: "60vh", display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", gap: 20,
      }}>
        <div style={{
          width: 80, height: 80, borderRadius: "50%",
          background: "var(--primary-soft)", border: "3px solid rgba(14,165,165,0.3)",
          display: "grid", placeItems: "center",
        }}>
          <span style={{ fontSize: 40 }}>🤖</span>
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 900, letterSpacing: "-0.02em" }}>AI 诊断分析中...</h2>
        <p style={{ fontSize: 13, color: "var(--muted)" }}>{analysisStageLabel || "准备中..."}</p>
        <div style={{ width: 320, height: 8, borderRadius: 999, background: "var(--primary-soft)", overflow: "hidden" }}>
          <div style={{
            height: "100%", width: `${analysisProgress}%`,
            background: "linear-gradient(90deg, #5BC8C8, #10B981)",
            borderRadius: 999, transition: "width 0.4s",
            boxShadow: "0 0 8px rgba(91,200,200,0.5)",
          }} />
        </div>
        <p style={{ fontSize: 14, color: "var(--primary)", fontWeight: 700 }}>{analysisProgress}%</p>
        <p style={{ fontSize: 12, color: "var(--muted)" }}>分析过程约需 1-3 分钟，请保持页面打开</p>
      </div>
    );
  }

  // ── 有报告 → 渲染 Dashboard ─────────────────────────────────────────────────
  if (error || !project) {
    return (
      <div style={{ padding: 32, textAlign: "center", color: "#ef4444" }}>
        <p style={{ fontSize: 15 }}>{error ?? "无法加载诊断结果"}</p>
        <button
          onClick={() => window.location.hash = "/projects/create"}
          style={{ marginTop: 16, padding: "10px 24px", background: "#5BC8C8", color: "white", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 14, fontWeight: 700 }}
        >
          新建诊断
        </button>
      </div>
    );
  }

  return (
    <div className="diagnosis-result-page" id="diagnosis-dashboard-root">
      <DiagnosisDashboard
        report={report ?? MOCK_DIAGNOSIS_REPORT}
        projectTitle={project?.title ?? '示例诊断'}
        testSession={testSession}
        onGenerateTestLink={handleGenerateTestLink}
        generatingTest={generatingTest}
        onCopyTestLink={copyTestLink}
        aggregatedSession={aggregatedSession}
        sessionFrames={sessionFrames}
        onExportPdf={handleExportPdf}
        exportingPdf={exportingPdf}
      />
      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
          zIndex: 9999, padding: '10px 24px',
          background: 'rgba(26,29,33,0.92)', color: '#fff',
          borderRadius: 999, fontSize: 14, fontWeight: 600,
          backdropFilter: 'blur(8px)', boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          {exportingPdf && (
            <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          )}
          {toast}
        </div>
      )}
    </div>
  );
}
