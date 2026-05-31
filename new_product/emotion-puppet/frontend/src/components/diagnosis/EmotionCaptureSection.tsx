import { useState } from 'react';
import EmotionCurveChart from '../session/EmotionCurveChart';
import GazeHeatmap from '../session/GazeHeatmap';
import type { GazeEmotionFrame } from '../../lib/camera-capture';
import type { AggregatedSessionSummary } from '../../lib/api';
import {
  sortEmotionsByValue,
  emotionIcon,
  emotionColor,
  emotionLabel,
} from '../../lib/emotion-constants';

interface EmotionCaptureSectionProps {
  aggregated?: AggregatedSessionSummary;
  frames?: GazeEmotionFrame[];
  videoDuration?: number;
  onSeek?: (time: number) => void;
}

export default function EmotionCaptureSection({
  aggregated,
  frames = [],
  videoDuration,
  onSeek,
}: EmotionCaptureSectionProps) {
  const [activeTab, setActiveTab] = useState<'curve' | 'heatmap'>('curve');
  const [viewerMode, setViewerMode] = useState<'aggregated' | 'individual'>('aggregated');
  const [selectedSessionIdx, setSelectedSessionIdx] = useState(0);

  const hasData = aggregated && aggregated.total_frames > 0;

  // Convert gaze frames to heatmap points
  const gazePoints = frames.map((f) => ({
    x: f.gazeX,
    y: f.gazeY,
    t: f.timestamp,
    weight: 1,
  }));

  const faceRate = aggregated?.face_detection_rate ?? 0;
  const faceRateWarning = faceRate > 0 && faceRate < 0.6;

  // Which session data to display
  const displaySession = aggregated?.sessions?.[selectedSessionIdx] ?? null;

  if (!hasData) {
    return (
      <div style={{
        background: 'var(--panel-solid)', borderRadius: 16,
        border: '1px solid var(--line)', padding: '32px 24px',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>
          <img
            src="/ui/情绪采集卡.png"
            alt="情绪采集"
            style={{ width: 64, height: 64, objectFit: 'contain' }}
          />
        </div>
        <h3 style={{ fontSize: 18, fontWeight: 900, marginBottom: 8, letterSpacing: '-0.02em' }}>
          眼动 + 情绪采集数据
        </h3>
        <p style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.7, marginBottom: 20 }}>
          暂无真实观众测试数据。<br />
          通过「观众测试」功能邀请观众用摄像头观看视频，即可获得眼动轨迹和情绪曲线。
        </p>
        <div style={{
          display: 'inline-flex', gap: 8, padding: '10px 16px',
          borderRadius: 12, background: 'var(--primary-soft)',
          border: '1px solid rgba(14,165,165,0.2)',
          fontSize: 12, color: 'var(--primary)',
        }}>
          <span>支持 WebGazer 眼动追踪 + face-api.js 情绪识别</span>
        </div>
      </div>
    );
  }

  const dominantEmotion = aggregated?.dominant_emotion ?? 'neutral';
  const dominantColor = emotionColor(dominantEmotion);

  // Sorted emotions for bar chart
  const sortedEmotions = sortEmotionsByValue(aggregated?.avg_emotions ?? {});

  return (
    <div>
      {/* Face detection rate warning */}
      {faceRateWarning && (
        <div style={{
          marginBottom: 12, padding: '10px 16px', borderRadius: 10,
          background: 'rgba(242,92,84,0.1)', border: '1px solid rgba(242,92,84,0.3)',
          display: 'flex', alignItems: 'center', gap: 10,
          fontSize: 13, color: '#F25C54',
        }}>
          <span style={{ fontSize: 16 }}>⚠️</span>
          <span>
            <strong>面部检测率偏低（{Math.round(faceRate * 100)}%）</strong>，
            可能影响情绪数据准确性。建议：光线充足、正对摄像头、避免侧脸。
          </span>
        </div>
      )}

      {/* Header with stats */}
      <div style={{
        background: 'var(--panel-solid)', borderRadius: 16,
        border: '1px solid var(--line)', padding: '20px 24px',
        marginBottom: 16, boxShadow: 'var(--shadow-sm)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <img
            src="/ui/情绪采集卡.png"
            alt="情绪采集"
            style={{ width: 36, height: 36, objectFit: 'contain' }}
          />
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: 16, fontWeight: 900, letterSpacing: '-0.02em', margin: 0 }}>
              眼动 + 情绪采集报告
            </h3>
            <p style={{ fontSize: 12, color: 'var(--muted)', margin: 0 }}>
              {aggregated!.session_count > 1
                ? `${aggregated!.session_count} 位观众 · ${aggregated!.total_frames} 帧 · ${aggregated!.valid_frames} 帧有效`
                : `基于 ${aggregated!.total_frames} 帧真实数据 · ${aggregated!.valid_frames} 帧有效`
              }
            </p>
          </div>

          {/* Viewer mode toggle */}
          {aggregated && aggregated.sessions && aggregated.sessions.length > 1 && (
            <div style={{
              display: 'flex', gap: 4, background: 'var(--bg)',
              border: '1px solid var(--line)', borderRadius: 8, padding: 3,
            }}>
              <button
                onClick={() => setViewerMode('aggregated')}
                style={{
                  padding: '4px 10px', borderRadius: 6, border: 'none',
                  background: viewerMode === 'aggregated' ? 'var(--primary-soft)' : 'transparent',
                  color: viewerMode === 'aggregated' ? 'var(--primary)' : 'var(--muted)',
                  fontSize: 11, fontWeight: 700, cursor: 'pointer',
                }}
              >
                聚合视图
              </button>
              <button
                onClick={() => setViewerMode('individual')}
                style={{
                  padding: '4px 10px', borderRadius: 6, border: 'none',
                  background: viewerMode === 'individual' ? 'var(--primary-soft)' : 'transparent',
                  color: viewerMode === 'individual' ? 'var(--primary)' : 'var(--muted)',
                  fontSize: 11, fontWeight: 700, cursor: 'pointer',
                }}
              >
                单独观众
              </button>
            </div>
          )}
        </div>

        {/* Per-viewer selector */}
        {viewerMode === 'individual' && aggregated?.sessions && aggregated.sessions.length > 0 && (
          <div style={{
            display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12,
          }}>
            {aggregated.sessions.map((s, i) => {
              const dom = s.dominant_emotion;
              const isSelected = i === selectedSessionIdx;
              return (
                <button
                  key={s.session_id}
                  onClick={() => setSelectedSessionIdx(i)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '5px 12px', borderRadius: 8,
                    border: `1.5px solid ${isSelected ? emotionColor(dom) : 'var(--line)'}`,
                    background: isSelected ? `${emotionColor(dom)}10` : 'var(--bg)',
                    color: isSelected ? emotionColor(dom) : 'var(--muted)',
                    fontSize: 11, fontWeight: 700, cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  <span>{emotionIcon(dom)}</span>
                  <span>观众{i + 1}</span>
                  <span style={{ opacity: 0.6 }}>{Math.round(s.face_detection_rate * 100)}%</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Stats grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
          {/* Dominant emotion */}
          <div style={{
            padding: '12px 14px', borderRadius: 12,
            background: `${dominantColor}12`,
            border: `1.5px solid ${dominantColor}30`,
            textAlign: 'center',
          }}>
            <div style={{ fontSize: 24, marginBottom: 4 }}>
              {emotionIcon(dominantEmotion)}
            </div>
            <div style={{ fontSize: 18, fontWeight: 900, color: dominantColor }}>
              {emotionLabel(dominantEmotion)}
            </div>
            <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>主导情绪</div>
          </div>

          {/* Face detection rate */}
          <div style={{
            padding: '12px 14px', borderRadius: 12,
            background: faceRateWarning ? 'rgba(242,92,84,0.08)' : 'rgba(91,200,200,0.08)',
            border: `1.5px solid ${faceRateWarning ? 'rgba(242,92,84,0.2)' : 'rgba(91,200,200,0.2)'}`,
            textAlign: 'center',
          }}>
            <div style={{
              fontSize: 24, fontWeight: 900,
              color: faceRateWarning ? '#F25C54' : 'var(--primary)',
            }}>
              {Math.round(faceRate * 100)}%
            </div>
            <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>
              面部检测率
              {faceRateWarning && (
                <span style={{ color: '#F25C54', display: 'block' }}>数据质量不足</span>
              )}
            </div>
          </div>

          {/* Duration */}
          <div style={{
            padding: '12px 14px', borderRadius: 12,
            background: 'var(--bg)', border: '1.5px solid var(--line)',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--text)' }}>
              {Math.floor((aggregated?.duration_seconds ?? 0) / 60)}:{((aggregated?.duration_seconds ?? 0) % 60).toString().padStart(2, '0')}
            </div>
            <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>平均观看时长</div>
          </div>

          {/* Emotion peaks */}
          <div style={{
            padding: '12px 14px', borderRadius: 12,
            background: 'var(--bg)', border: '1.5px solid var(--line)',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--text)' }}>
              {aggregated?.emotion_peaks.length ?? 0}
            </div>
            <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>情绪峰值</div>
          </div>
        </div>

        {/* Emotion bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {sortedEmotions.map(({ key, value }) => (
            <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 14, minWidth: 28 }}>
                {emotionIcon(key)}
              </span>
              <span style={{ fontSize: 12, color: 'var(--muted)', minWidth: 32 }}>
                {emotionLabel(key)}
              </span>
              <div style={{
                flex: 1, height: 8, borderRadius: 4,
                background: 'var(--bg)', overflow: 'hidden',
              }}>
                <div style={{
                  height: '100%', borderRadius: 4,
                  background: emotionColor(key),
                  width: `${Math.round(value * 100)}%`,
                  transition: 'width 0.5s ease',
                }} />
              </div>
              <span style={{ fontSize: 11, color: 'var(--muted)', minWidth: 36, textAlign: 'right' }}>
                {Math.round(value * 100)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Tab navigation */}
      <div className="dashboard-tabs" style={{ marginBottom: 12 }}>
        <button
          className={`tab-btn ${activeTab === 'curve' ? 'active' : ''}`}
          onClick={() => setActiveTab('curve')}
        >
          情绪曲线
        </button>
        <button
          className={`tab-btn ${activeTab === 'heatmap' ? 'active' : ''}`}
          onClick={() => setActiveTab('heatmap')}
        >
          眼动热力图
        </button>
      </div>

      {/* Tab content */}
      {activeTab === 'curve' && (
        <div style={{
          background: 'var(--panel-solid)', borderRadius: 16,
          border: '1px solid var(--line)', padding: '20px',
          boxShadow: 'var(--shadow-sm)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <span style={{ fontSize: 16 }}>📈</span>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: 0 }}>实时情绪曲线</h4>
            {onSeek && (
              <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 'auto' }}>
                点击曲线跳转到视频位置
              </span>
            )}
          </div>
          <EmotionCurveChart
            frames={frames}
            videoDuration={videoDuration}
            onSeek={onSeek}
            width={700}
            height={220}
          />
        </div>
      )}

      {activeTab === 'heatmap' && (
        <div style={{
          background: 'var(--panel-solid)', borderRadius: 16,
          border: '1px solid var(--line)', padding: '20px',
          boxShadow: 'var(--shadow-sm)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <span style={{ fontSize: 16 }}>🔥</span>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: 0 }}>眼动热力图</h4>
            <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 'auto' }}>
              视线在视频区域的分布
            </span>
          </div>
          <GazeHeatmap
            gazePoints={gazePoints}
            width={700}
            height={394}
          />
        </div>
      )}

      {/* Emotion peaks */}
      {aggregated && aggregated.emotion_peaks.length > 0 && (
        <div style={{
          marginTop: 12, background: 'var(--panel-solid)',
          borderRadius: 12, border: '1px solid var(--line)',
          padding: '16px 20px', boxShadow: 'var(--shadow-sm)',
        }}>
          <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 10 }}>
            情绪峰值时刻
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {aggregated.emotion_peaks.slice(0, 5).map((peak, i) => (
              <div
                key={i}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '8px 12px', borderRadius: 8,
                  background: 'var(--bg)',
                  border: `1px solid ${emotionColor(peak.emotion)}30`,
                  cursor: onSeek ? 'pointer' : 'default',
                  transition: 'background 0.2s',
                }}
                onClick={() => onSeek?.(peak.timestamp / 1000)}
              >
                <span style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: `${emotionColor(peak.emotion)}20`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14,
                }}>
                  {emotionIcon(peak.emotion)}
                </span>
                <span style={{ fontSize: 12, color: 'var(--text-2)', flex: 1 }}>
                  {emotionLabel(peak.emotion)} 峰值
                </span>
                <span style={{ fontSize: 12, fontFamily: 'monospace', color: 'var(--muted)' }}>
                  {Math.floor(peak.timestamp / 60000)}:{(Math.floor((peak.timestamp % 60000) / 1000)).toString().padStart(2, '0')}
                </span>
                <div style={{
                  width: 60, height: 6, borderRadius: 3,
                  background: 'var(--line)', overflow: 'hidden',
                }}>
                  <div style={{
                    height: '100%', borderRadius: 3,
                    background: emotionColor(peak.emotion),
                    width: `${Math.round(peak.value * 100)}%`,
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
