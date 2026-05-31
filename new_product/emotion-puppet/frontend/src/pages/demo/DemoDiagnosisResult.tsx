import { useState, useRef } from "react";
import ScoreCards from "../../components/diagnosis/ScoreCards";
import EmotionRetentionTimeline from "../../components/diagnosis/EmotionRetentionTimeline";
import PrescriptionCard from "../../components/diagnosis/PrescriptionCard";
import VirtualAudiencePanel from "../../components/diagnosis/VirtualAudiencePanel";
import EmotionCaptureSection from "../../components/diagnosis/EmotionCaptureSection";
import { MOCK_PROJECT, MOCK_DIAGNOSIS_REPORT, MOCK_VIEWER_EVENTS, MOCK_GAZE_FRAMES, MOCK_SESSION_AGGREGATED } from "../../lib/mock-data";

const DEMO_VIDEO_URL = MOCK_PROJECT.video_url ?? "";

export default function DemoDiagnosisResult() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeTab, setActiveTab] = useState<"timeline" | "prescriptions" | "audience" | "capture">("timeline");
  const [selectedSegment, setSelectedSegment] = useState<any>(null);
  const [showCopied, setShowCopied] = useState(false);
  const [showTestPanel, setShowTestPanel] = useState(false);

  const duration = MOCK_DIAGNOSIS_REPORT.segments.length > 0
    ? MOCK_DIAGNOSIS_REPORT.segments[MOCK_DIAGNOSIS_REPORT.segments.length - 1].end
    : 180;

  function handleSeek(time: number) {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      videoRef.current.play();
    }
    setCurrentTime(time);
  }

  function handleSegmentClick(segment: any) {
    setSelectedSegment(segment);
    handleSeek(segment.start);
  }

  function handleCopyLink() {
    const testUrl = `${window.location.origin}${window.location.pathname}#/test/viewer?projectId=${MOCK_PROJECT.id}&token=demo_token`;
    navigator.clipboard.writeText(testUrl).then(() => {
      setShowCopied(true);
      setTimeout(() => setShowCopied(false), 2000);
    });
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #FAFBFC 0%, #EDF8F8 60%, #E0F4F4 100%)",
    }}>
      {/* Demo Banner */}
      <div style={{
        padding: "10px 24px",
        background: "linear-gradient(90deg, #5BC8C8, #4ABABA)",
        color: "#fff",
        textAlign: "center",
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: "0.02em",
      }}>
        🎭 演示模式 · 当前展示的是模拟数据 ·{" "}
        <a href="#/demo/viewer" style={{ color: "#fff", textDecoration: "underline" }}>
          点击这里体验观众测试界面 →
        </a>{" "}
        · <a href="#/projects/result" style={{ color: "#fff", textDecoration: "underline" }}>
          前往真实产品 →
        </a>
      </div>

      {/* Header */}
      <div style={{
        padding: "20px 32px",
        background: "var(--panel-solid)",
        borderBottom: "1px solid var(--line)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 16,
      }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <img src="/ui/大ui.png" alt="EP" style={{ width: 32, height: 32, objectFit: "contain" }} />
            <h1 style={{ fontSize: 18, fontWeight: 900, letterSpacing: "-0.02em" }}>诊断报告</h1>
          </div>
          <p style={{ fontSize: 13, color: "var(--muted)", marginLeft: 42 }}>{MOCK_PROJECT.title}</p>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {showTestPanel ? (
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "6px 12px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid rgba(14,165,165,0.3)",
              background: "var(--primary-soft)",
            }}>
              <span style={{ fontSize: 13, color: "var(--primary)", fontWeight: 700 }}>✅ 测试链接已生成</span>
              <button onClick={handleCopyLink} className="btn btn-sm btn-ghost" style={{ fontSize: 12 }}>
                {showCopied ? "已复制 ✓" : "复制链接"}
              </button>
            </div>
          ) : (
            <button className="btn btn-ghost btn-sm" onClick={() => setShowTestPanel(true)}>
              🔗 生成观众测试链接
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={() => window.location.hash = "/demo"}>
            ← 返回首页
          </button>
          <button className="btn btn-sm" style={{ background: "var(--primary-soft)", color: "var(--primary)", border: "1.5px solid rgba(14,165,165,0.3)" }} onClick={() => window.location.hash = "/projects/result"}>
            🚀 前往真实产品
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 24px" }}>
        {/* Video + Score Cards */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 380px",
          gap: 20,
          marginBottom: 24,
          alignItems: "start",
        }}>
          <div style={{
            background: "var(--panel-solid)",
            border: "1px solid var(--line)",
            borderRadius: "var(--radius)",
            overflow: "hidden",
            boxShadow: "var(--shadow-sm)",
          }}>
            <video
              ref={videoRef}
              className="diagnosis-video"
              src={DEMO_VIDEO_URL}
              controls
              onTimeUpdate={() => {
                if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
              }}
              style={{ maxHeight: "55vh" }}
            />
            {selectedSegment && (
              <div className="segment-info">
                <span>📍 当前段落：{selectedSegment.transcript?.slice(0, 60)}...</span>
              </div>
            )}
          </div>

          <ScoreCards
            overallScore={MOCK_DIAGNOSIS_REPORT.overall_score}
            hookScore={MOCK_DIAGNOSIS_REPORT.hook_score}
            emotionAchievement={MOCK_DIAGNOSIS_REPORT.emotion_achievement}
            dropoffRisk={MOCK_DIAGNOSIS_REPORT.dropoff_risk}
            platform="抖音"
            videoType="知识类"
            targetEmotion="好奇"
          />
        </div>

        {/* Tab Navigation */}
        <div className="dashboard-tabs">
          <button className={`tab-btn ${activeTab === "timeline" ? "active" : ""}`} onClick={() => setActiveTab("timeline")}>
            🗺️ 情绪留存地图
          </button>
          <button className={`tab-btn ${activeTab === "prescriptions" ? "active" : ""}`} onClick={() => setActiveTab("prescriptions")}>
            ✂️ 剪辑处方卡 ({MOCK_DIAGNOSIS_REPORT.prescription_cards.length})
          </button>
          <button className={`tab-btn ${activeTab === "audience" ? "active" : ""}`} onClick={() => setActiveTab("audience")}>
            🧠 虚拟观众
          </button>
          <button className={`tab-btn ${activeTab === "capture" ? "active" : ""}`} onClick={() => setActiveTab("capture")}>
            👁️ 真实观众采集
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "timeline" && (
          <EmotionRetentionTimeline
            segments={MOCK_DIAGNOSIS_REPORT.segments}
            events={MOCK_VIEWER_EVENTS}
            duration={duration}
            currentTime={currentTime}
            onSeek={handleSeek}
            onSegmentClick={handleSegmentClick}
          />
        )}

        {activeTab === "prescriptions" && (
          <div className="prescriptions-list">
            <div className="prescriptions-intro">
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <img src="/ui/剪辑处方卡.png" alt="剪辑处方卡" style={{ width: 28, height: 28, objectFit: "contain" }} />
                <h3 style={{ marginLeft: 4 }}>剪辑处方卡</h3>
              </div>
              <p style={{ fontSize: 13, color: "var(--muted)" }}>
                共生成 {MOCK_DIAGNOSIS_REPORT.prescription_cards.length} 张处方卡，按优先级排序。点击任意卡片可查看详情。
              </p>
            </div>
            <div className="prescriptions-grid">
              {MOCK_DIAGNOSIS_REPORT.prescription_cards.map((card) => (
                <PrescriptionCard key={card.id} item={card} />
              ))}
            </div>
          </div>
        )}

        {activeTab === "audience" && (
          <VirtualAudiencePanel
            comment={MOCK_DIAGNOSIS_REPORT.virtual_audience_comment}
            projectTitle={MOCK_PROJECT.title}
            targetEmotion="好奇"
          />
        )}

        {activeTab === "capture" && (
          <EmotionCaptureSection
            aggregated={MOCK_SESSION_AGGREGATED}
            frames={MOCK_GAZE_FRAMES}
            videoDuration={duration}
            onSeek={handleSeek}
          />
        )}
      </div>
    </div>
  );
}
