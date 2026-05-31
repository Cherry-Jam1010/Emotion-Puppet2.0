import { useState, useRef } from "react";
import type { DiagnosisReport, VideoSegment, ViewerTestSession } from "../../lib/types";
import ScoreCards from "./ScoreCards";
import EmotionRetentionTimeline from "./EmotionRetentionTimeline";
import PrescriptionCard from "./PrescriptionCard";
import VirtualAudiencePanel from "./VirtualAudiencePanel";
import EmotionCaptureSection from "./EmotionCaptureSection";
import { MOCK_VIEWER_EVENTS } from "../../lib/mock-data";
import type { AggregatedSessionSummary } from "../../lib/api";
import type { GazeEmotionFrame } from "../../lib/camera-capture";

interface DiagnosisDashboardProps {
  report: DiagnosisReport;
  projectTitle: string;
  testSession?: ViewerTestSession | null;
  onGenerateTestLink?: () => void;
  generatingTest?: boolean;
  onCopyTestLink?: () => void;
  aggregatedSession?: AggregatedSessionSummary | null;
  sessionFrames?: GazeEmotionFrame[];
  onExportPdf?: () => void;
  exportingPdf?: boolean;
}

export default function DiagnosisDashboard({
  report,
  projectTitle,
  testSession,
  onGenerateTestLink,
  generatingTest,
  onCopyTestLink,
  aggregatedSession,
  sessionFrames,
  onExportPdf,
  exportingPdf,
}: DiagnosisDashboardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeTab, setActiveTab] = useState<"timeline" | "prescriptions" | "audience" | "capture">("timeline");
  const [selectedSegment, setSelectedSegment] = useState<VideoSegment | null>(null);

  const duration = report.segments.length > 0
    ? report.segments[report.segments.length - 1].end
    : 180;

  function handleSeek(time: number) {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      videoRef.current.play();
    }
    setCurrentTime(time);
  }

  function handleSegmentClick(segment: VideoSegment) {
    setSelectedSegment(segment);
    handleSeek(segment.start);
  }

  // 演示视频路径
  const videoSrc = "/videos/demo.mp4";

  return (
    <div className="diagnosis-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 className="dashboard-title">诊断结果</h2>
            <p className="dashboard-subtitle">{projectTitle}</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {testSession ? (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <div style={{
                  padding: '7px 14px', borderRadius: 'var(--radius-sm)',
                  border: '1px solid rgba(14,165,165,0.3)', background: 'var(--primary-soft)',
                  fontSize: 13, color: 'var(--primary)', fontWeight: 600,
                }}>
                  已生成测试链接
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={onCopyTestLink}
                >
                  复制链接
                </button>
              </div>
            ) : (
              <button
                className="btn btn-ghost btn-sm"
                onClick={onGenerateTestLink}
                disabled={generatingTest}
              >
                {generatingTest ? "生成中..." : "生成观众测试链接"}
              </button>
            )}
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => window.location.hash = "/projects/create"}
            >
              新建诊断
            </button>
            {onExportPdf && (
              <button
                className="btn btn-sm"
                style={{
                  background: exportingPdf ? 'rgba(14,165,165,0.5)' : 'var(--primary-soft)',
                  border: '1px solid rgba(14,165,165,0.3)',
                  color: 'var(--primary)',
                  fontWeight: 700,
                  display: 'flex', alignItems: 'center', gap: 6,
                  minHeight: 36, padding: '7px 14px', fontSize: 13,
                }}
                onClick={onExportPdf}
                disabled={exportingPdf}
              >
                {exportingPdf ? (
                  <>
                    <div style={{
                      width: 14, height: 14, border: '2px solid rgba(14,165,165,0.4)',
                      borderTopColor: 'var(--primary)', borderRadius: '50%',
                      animation: 'spin 0.8s linear infinite',
                    }} />
                    生成中...
                  </>
                ) : (
                  <>
                    <span style={{ fontSize: 14 }}>📄</span>
                    导出 PDF
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Video Player + Score Cards */}
      <div className="dashboard-top">
        <div className="video-panel">
          <video
            ref={videoRef}
            className="diagnosis-video"
            src={videoSrc}
            controls
            onTimeUpdate={() => {
              if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
            }}
          />
          {selectedSegment && (
            <div className="segment-info">
              <span>当前段落：{selectedSegment.transcript?.slice(0, 50)}...</span>
            </div>
          )}
        </div>

        <div className="score-panel">
          <ScoreCards
            overallScore={report.overall_score}
            hookScore={report.hook_score}
            emotionAchievement={report.emotion_achievement}
            dropoffRisk={report.dropoff_risk}
            platform="抖音"
            videoType="知识类"
            targetEmotion={report.top_issues[0]?.problem_type ?? "好奇"}
          />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="dashboard-tabs">
        <button
          className={`tab-btn ${activeTab === "timeline" ? "active" : ""}`}
          onClick={() => setActiveTab("timeline")}
        >
          情绪留存地图
        </button>
        <button
          className={`tab-btn ${activeTab === "prescriptions" ? "active" : ""}`}
          onClick={() => setActiveTab("prescriptions")}
        >
          剪辑处方卡 ({report.prescription_cards.length})
        </button>
        <button
          className={`tab-btn ${activeTab === "audience" ? "active" : ""}`}
          onClick={() => setActiveTab("audience")}
        >
          虚拟观众
        </button>
        <button
          className={`tab-btn ${activeTab === "capture" ? "active" : ""}`}
          onClick={() => setActiveTab("capture")}
        >
          真实观众采集
          {aggregatedSession && aggregatedSession.session_count > 0 && (
            <span style={{
              marginLeft: 4, padding: '1px 5px', borderRadius: 6,
              background: 'var(--primary-soft)', color: 'var(--primary)',
              fontSize: 10, fontWeight: 700,
            }}>
              {aggregatedSession.session_count}
            </span>
          )}
        </button>
      </div>

      {/* Tab Content */}
      <div className="dashboard-content">
        {activeTab === "timeline" && (
          <EmotionRetentionTimeline
            segments={report.segments}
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <img src="/ui/剪辑处方卡.png" alt="剪辑处方卡" style={{ width: 28, height: 28, objectFit: 'contain' }} />
                <h3 style={{ marginLeft: 4 }}>剪辑处方卡</h3>
              </div>
              <p>每张卡片对应一个需要修改的时间段，按优先级排序</p>
            </div>
            <div className="prescriptions-grid">
              {report.prescription_cards.map((card) => (
                <PrescriptionCard key={card.id} item={card} />
              ))}
            </div>
          </div>
        )}

        {activeTab === "audience" && (
          <VirtualAudiencePanel
            comment={report.virtual_audience_comment}
            projectTitle={projectTitle}
            targetEmotion={report.top_issues[0]?.problem_type ?? "好奇"}
          />
        )}

        {activeTab === "capture" && (
          <EmotionCaptureSection
            aggregated={aggregatedSession ?? undefined}
            frames={sessionFrames}
            videoDuration={duration}
            onSeek={handleSeek}
          />
        )}
      </div>
    </div>
  );
}
