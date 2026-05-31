import { useRef, useState, useCallback } from 'react';
import type { GazeEmotionFrame } from '../../lib/camera-capture';
import {
  EMOTION_COLORS,
  EMOTION_LABELS,
  EMOTION_ICONS,
  EMOTION_KEYS,
  emotionColor,
  emotionLabel,
  emotionIcon,
} from '../../lib/emotion-constants';

interface TooltipData {
  x: number;
  y: number;
  timestamp: number;
  frame: GazeEmotionFrame;
}

interface EmotionCurveChartProps {
  frames: GazeEmotionFrame[];
  videoDuration?: number; // seconds
  onSeek?: (time: number) => void;
  width?: number;
  height?: number;
}

export default function EmotionCurveChart({
  frames,
  videoDuration,
  onSeek,
  width = 800,
  height = 240,
}: EmotionCurveChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredTime, setHoveredTime] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const [activeEmotions, setActiveEmotions] = useState<Set<string>>(
    new Set(['happy', 'sad', 'surprise', 'neutral'])
  );

  const PADDING = { top: 20, right: 20, bottom: 40, left: 48 };
  const chartW = width - PADDING.left - PADDING.right;
  const chartH = height - PADDING.top - PADDING.bottom;

  const maxTime = videoDuration
    ? videoDuration * 1000
    : frames.length > 0
    ? frames[frames.length - 1].timestamp
    : 0;

  function xScale(t: number) {
    return PADDING.left + (t / maxTime) * chartW;
  }
  function yScale(v: number) {
    return PADDING.top + chartH - v * chartH;
  }

  // Find closest frame to a given timestamp for tooltip
  const findClosestFrame = useCallback((t: number): GazeEmotionFrame | null => {
    if (frames.length === 0) return null;
    let best = frames[0];
    let bestDist = Infinity;
    for (const f of frames) {
      const d = Math.abs(f.timestamp - t);
      if (d < bestDist) {
        bestDist = d;
        best = f;
      }
    }
    return best;
  }, [frames]);

  function toggleEmotion(e: string) {
    setActiveEmotions((prev) => {
      const next = new Set(prev);
      if (next.has(e)) {
        if (next.size > 1) next.delete(e);
      } else {
        next.add(e);
      }
      return next;
    });
  }

  // Build path for each emotion
  function buildPath(key: string): string {
    const pts = frames.filter((f) => f.faceDetected);
    if (pts.length < 2) return '';
    return pts
      .map((f, i) => {
        const x = xScale(f.timestamp);
        const y = yScale(f.emotions[key as keyof typeof f.emotions] as number ?? 0);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  // Build area under all active dominant emotion curves
  function buildArea(): string {
    if (frames.length < 2) return '';
    const pts = frames.filter((f) => f.faceDetected);
    if (pts.length < 2) return '';
    const bottom = PADDING.top + chartH;
    let d = `M${xScale(pts[0].timestamp).toFixed(1)},${bottom}`;
    pts.forEach((p) => {
      d += ` L${xScale(p.timestamp).toFixed(1)},${yScale(p.emotions[p.dominantEmotion as keyof typeof p.emotions] as number ?? 0).toFixed(1)}`;
    });
    d += ` L${xScale(pts[pts.length - 1].timestamp).toFixed(1)},${bottom} Z`;
    return d;
  }

  // Count emotion occurrences for dominant detection
  const emotionCounts = EMOTION_KEYS.map((k) => ({
    key: k,
    count: frames.filter((f) => f.dominantEmotion === k).length,
  }));
  const dominantKey = emotionCounts.reduce(
    (best, e) => (e.count > best.count ? e : best),
    { key: 'neutral' as string, count: 0 }
  ).key;

  // Time axis ticks
  const tickCount = Math.max(4, Math.floor(maxTime / 15000));
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) =>
    Math.round((i / tickCount) * maxTime)
  );

  function formatTime(ms: number) {
    const s = Math.round(ms / 1000);
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
  }

  function handleSvgMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - PADDING.left;
    if (x < 0 || x > chartW) {
      setHoveredTime(null);
      setTooltip(null);
      return;
    }
    const t = (x / chartW) * maxTime;
    setHoveredTime(t);
    const frame = findClosestFrame(t);
    if (frame) {
      const svgY = e.clientY - rect.top;
      setTooltip({ x: e.clientX - rect.left, y: svgY, timestamp: t, frame });
    }
  }

  function handleClick(e: React.MouseEvent<SVGSVGElement>) {
    if (!onSeek || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - PADDING.left;
    if (x < 0 || x > chartW) return;
    const t = Math.round((x / chartW) * maxTime);
    onSeek(t / 1000);
  }

  if (frames.length === 0) {
    return (
      <div style={{
        height, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--panel-soft)', borderRadius: 12,
        border: '1px solid var(--line)', color: 'var(--muted)', fontSize: 13,
      }}>
        暂无情绪数据，请开启摄像头开始采集
      </div>
    );
  }

  const validFrames = frames.filter((f) => f.faceDetected).length;

  return (
    <div>
      {/* Legend toggles */}
      <div style={{
        display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12,
        alignItems: 'center',
      }}>
        {EMOTION_KEYS.map((k) => (
          <button
            key={k}
            onClick={() => toggleEmotion(k)}
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '4px 10px', borderRadius: 999,
              border: `1.5px solid ${EMOTION_COLORS[k]}`,
              background: activeEmotions.has(k) ? `${EMOTION_COLORS[k]}20` : 'transparent',
              color: EMOTION_COLORS[k],
              fontSize: 11, fontWeight: 700,
              cursor: 'pointer',
              opacity: activeEmotions.has(k) ? 1 : 0.35,
              transition: 'all 0.2s',
            }}
          >
            <span>{EMOTION_ICONS[k]}</span>
            <span>{EMOTION_LABELS[k]}</span>
          </button>
        ))}
      </div>

      {/* Summary stats */}
      <div style={{
        display: 'flex', gap: 12, marginBottom: 12,
        padding: '8px 14px', borderRadius: 8,
        background: 'var(--primary-soft)',
        border: '1px solid rgba(14,165,165,0.2)',
        fontSize: 12, color: 'var(--primary)',
        flexWrap: 'wrap',
      }}>
        <span>
          主导情绪：<strong>{EMOTION_ICONS[dominantKey as keyof typeof EMOTION_ICONS]} {EMOTION_LABELS[dominantKey as keyof typeof EMOTION_LABELS]}</strong>
        </span>
        <span>·</span>
        <span>有效帧：<strong>{validFrames}</strong> / {frames.length}</span>
        <span>·</span>
        <span>时长：<strong>{formatTime(maxTime)}</strong></span>
        {hoveredTime !== null && (
          <>
            <span>·</span>
            <span style={{ color: '#5BC8C8', fontWeight: 700 }}>
              {formatTime(hoveredTime)}
            </span>
          </>
        )}
      </div>

      {/* SVG Chart */}
      <div style={{ position: 'relative' }}>
        <svg
          ref={svgRef}
          width={width}
          height={height}
          style={{ display: 'block', cursor: onSeek ? 'crosshair' : 'default' }}
          onClick={handleClick}
          onMouseMove={handleSvgMouseMove}
          onMouseLeave={() => { setHoveredTime(null); setTooltip(null); }}
        >
          {/* Background grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((v) => {
            const y = yScale(v);
            return (
              <g key={v}>
                <line
                  x1={PADDING.left} y1={y}
                  x2={width - PADDING.right} y2={y}
                  stroke="var(--line)" strokeWidth={1}
                  strokeDasharray={v === 0 ? 'none' : '3,3'}
                />
                <text
                  x={PADDING.left - 6} y={y + 4}
                  textAnchor="end" fontSize={10} fill="var(--muted)"
                >
                  {Math.round(v * 100)}
                </text>
              </g>
            );
          })}

          {/* Time axis */}
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={xScale(t)} y1={PADDING.top}
                x2={xScale(t)} y2={PADDING.top + chartH}
                stroke="var(--line)" strokeWidth={1}
                strokeDasharray="3,3"
              />
              <text
                x={xScale(t)} y={height - PADDING.bottom + 16}
                textAnchor="middle" fontSize={10} fill="var(--muted)"
              >
                {formatTime(t)}
              </text>
            </g>
          ))}

          {/* Area fill under dominant emotion */}
          {activeEmotions.has(dominantKey) && (
            <path
              d={buildArea()}
              fill={EMOTION_COLORS[dominantKey as keyof typeof EMOTION_COLORS]}
              opacity={0.08}
            />
          )}

          {/* Emotion curves */}
          {EMOTION_KEYS.filter((k) => activeEmotions.has(k)).map((key) => (
            <g key={key}>
              <path
                d={buildPath(key)}
                fill="none"
                stroke={EMOTION_COLORS[key]}
                strokeWidth={key === dominantKey ? 2.5 : 1.5}
                opacity={key === dominantKey ? 1 : 0.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {/* End label */}
              {frames.length > 0 && (
                <text
                  x={xScale(frames[frames.length - 1].timestamp) + 4}
                  y={yScale(frames[frames.length - 1].emotions[key as keyof typeof frames[0]['emotions']] as number ?? 0) + 4}
                  fontSize={9} fill={EMOTION_COLORS[key]}
                  fontWeight={700}
                >
                  {EMOTION_LABELS[key]}
                </text>
              )}
            </g>
          ))}

          {/* Hover cursor */}
          {hoveredTime !== null && (
            <line
              x1={xScale(hoveredTime)} y1={PADDING.top}
              x2={xScale(hoveredTime)} y2={PADDING.top + chartH}
              stroke="var(--text-2)" strokeWidth={1}
            />
          )}

          {/* Hover dot on dominant curve */}
          {hoveredTime !== null && tooltip && activeEmotions.has(dominantKey) && (
            <circle
              cx={xScale(tooltip.timestamp)}
              cy={yScale(tooltip.frame.emotions[dominantKey as keyof typeof tooltip.frame.emotions] as number ?? 0)}
              r={4}
              fill={EMOTION_COLORS[dominantKey as keyof typeof EMOTION_COLORS]}
              stroke="#fff"
              strokeWidth={1.5}
            />
          )}

          {/* Y-axis label */}
          <text
            x={12} y={PADDING.top + chartH / 2}
            transform={`rotate(-90,12,${PADDING.top + chartH / 2})`}
            textAnchor="middle" fontSize={10} fill="var(--muted)"
          >
            情绪强度
          </text>

          {/* X-axis label */}
          <text
            x={PADDING.left + chartW / 2} y={height - 4}
            textAnchor="middle" fontSize={10} fill="var(--muted)"
          >
            视频时间
          </text>
        </svg>

        {/* Tooltip */}
        {tooltip && (
          <div
            style={{
              position: 'absolute',
              left: Math.min(tooltip.x + 12, width - 180),
              top: Math.max(tooltip.y - 80, 0),
              background: 'rgba(10,10,20,0.95)',
              border: '1px solid rgba(91,200,200,0.3)',
              borderRadius: 10,
              padding: '10px 12px',
              pointerEvents: 'none',
              zIndex: 10,
              minWidth: 160,
              backdropFilter: 'blur(8px)',
              boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', marginBottom: 6, fontWeight: 700 }}>
              {formatTime(tooltip.timestamp)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {EMOTION_KEYS.map((k) => {
                const val = tooltip.frame.emotions[k as keyof typeof tooltip.frame.emotions] as number ?? 0;
                const isDom = k === tooltip.frame.dominantEmotion;
                return (
                  <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12 }}>{EMOTION_ICONS[k]}</span>
                    <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.6)', minWidth: 24 }}>
                      {EMOTION_LABELS[k]}
                    </span>
                    <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 2 }}>
                      <div style={{
                        width: `${Math.round(val * 100)}%`,
                        height: '100%',
                        background: EMOTION_COLORS[k],
                        borderRadius: 2,
                        opacity: activeEmotions.has(k) ? 1 : 0.3,
                        transition: 'width 0.2s',
                      }} />
                    </div>
                    <span style={{ fontSize: 10, color: EMOTION_COLORS[k], fontWeight: 700, minWidth: 28, textAlign: 'right' }}>
                      {Math.round(val * 100)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
