import { useEffect, useRef, useState } from "react";
import type { VideoSegment, ViewerFeedbackEvent } from "../../lib/types";
import { formatTime, getProblemTypeLabel } from "../../lib/types";

interface EmotionRetentionTimelineProps {
  segments: VideoSegment[];
  events: ViewerFeedbackEvent[];
  duration: number;
  currentTime: number;
  onSeek: (time: number) => void;
  onSegmentClick: (segment: VideoSegment) => void;
}

const EVENT_COLORS: Record<string, string> = {
  want_to_continue: "#22c55e",
  want_to_skip: "#ef4444",
  bored: "#f97316",
  confused: "#a855f7",
  touched: "#ec4899",
  want_to_comment: "#3b82f6",
  want_to_save: "#f59e0b",
  want_to_share: "#14b8a6",
};

export default function EmotionRetentionTimeline({
  segments,
  events,
  duration,
  currentTime,
  onSeek,
  onSegmentClick,
}: EmotionRetentionTimelineProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverX, setHoverX] = useState(0);

  function handleTrackClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const time = ratio * duration;
    onSeek(Math.max(0, Math.min(time, duration)));
  }

  function handleTrackHover(e: React.MouseEvent<HTMLDivElement>) {
    if (!trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    setHoverTime(ratio * duration);
    setHoverX(e.clientX - rect.left);
  }

  function handleTrackLeave() {
    setHoverTime(null);
  }

  function getSegmentColor(segment: VideoSegment): string {
    const risk = segment.attention_risk ?? 0;
    if (risk < 0.2) return "rgba(91, 200, 200, 0.45)";
    if (risk < 0.5) return "rgba(240, 160, 64, 0.45)";
    return "rgba(242, 92, 84, 0.45)";
  }

  function getEmotionColor(score: number): string {
    if (score >= 75) return "#5BC8C8";
    if (score >= 55) return "#F0A040";
    return "#F25C54";
  }

  return (
    <div className="timeline-container">
      <div className="timeline-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="/ui/情绪留存地图.png" alt="情绪留存地图" style={{ width: 28, height: 28, objectFit: 'contain' }} />
          <h3 className="timeline-title" style={{ marginLeft: 4 }}>情绪留存地图</h3>
        </div>
        <div className="timeline-legend">
          <span className="legend-item"><span className="legend-dot" style={{ background: "#22c55e" }}></span>高注意力</span>
          <span className="legend-item"><span className="legend-dot" style={{ background: "#f59e0b" }}></span>中风险</span>
          <span className="legend-item"><span className="legend-dot" style={{ background: "#ef4444" }}></span>高风险</span>
        </div>
      </div>

      {/* Time ruler */}
      <div className="timeline-ruler">
        {Array.from({ length: Math.ceil(duration / 30) + 1 }).map((_, i) => (
          <span key={i} className="ruler-mark" style={{ left: `${(i * 30 / duration) * 100}%` }}>
            {formatTime(i * 30)}
          </span>
        ))}
      </div>

      {/* Main timeline track */}
      <div
        className="timeline-track"
        ref={trackRef}
        onClick={handleTrackClick}
        onMouseMove={handleTrackHover}
        onMouseLeave={handleTrackLeave}
      >
        {/* Segment blocks */}
        {segments.map((seg) => {
          const left = (seg.start / duration) * 100;
          const width = ((seg.end - seg.start) / duration) * 100;
          return (
            <div
              key={seg.id}
              className="timeline-segment"
              style={{
                left: `${left}%`,
                width: `${width}%`,
                background: getSegmentColor(seg),
              }}
              onClick={(e) => { e.stopPropagation(); onSegmentClick(seg); }}
              title={`${formatTime(seg.start)}-${formatTime(seg.end)}: ${getProblemTypeLabel(seg.problem_type ?? ("weak_hook" as const))}`}
            />
          );
        })}

        {/* Emotion curve line (simplified) */}
        <svg className="timeline-curve" viewBox={`0 0 1000 60`} preserveAspectRatio="none">
          {segments.map((seg, i) => {
            const x1 = (seg.start / duration) * 1000;
            const x2 = (seg.end / duration) * 1000;
            const y = 60 - ((seg.emotion_score ?? 60) / 100) * 60;
            return (
              <line
                key={`curve-${i}`}
                x1={x1} y1={y} x2={x2} y2={y}
                stroke={getEmotionColor(seg.emotion_score ?? 60)}
                strokeWidth="2"
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* Viewer event markers */}
        {events.map((evt) => {
          const left = (evt.timestamp / duration) * 100;
          return (
            <div
              key={evt.id}
              className="timeline-event"
              style={{
                left: `${left}%`,
                background: EVENT_COLORS[evt.event_type] || "#94a3b8",
              }}
              title={`${formatTime(evt.timestamp)}: ${evt.event_type}`}
            />
          );
        })}

        {/* Playhead */}
        <div
          className="timeline-playhead"
          style={{ left: `${(currentTime / duration) * 100}%` }}
        />

        {/* Hover indicator */}
        {hoverTime !== null && (
          <div className="timeline-hover" style={{ left: hoverX }}>
            {formatTime(hoverTime)}
          </div>
        )}
      </div>

      {/* Segment detail below */}
      <div className="timeline-segments-list">
        {segments.map((seg) => (
          <div
            key={seg.id}
            className={`timeline-segment-card ${seg.attention_risk && seg.attention_risk > 0.4 ? "risk" : ""}`}
            onClick={() => onSegmentClick(seg)}
          >
            <span className="seg-time">{formatTime(seg.start)} - {formatTime(seg.end)}</span>
            <span className="seg-emotion" style={{ color: getEmotionColor(seg.emotion_score ?? 60) }}>
              {seg.emotion_score}
            </span>
            {seg.problem_type && (
              <span className="seg-problem">{getProblemTypeLabel(seg.problem_type)}</span>
            )}
            <span className="seg-risk" style={{
              color: seg.attention_risk && seg.attention_risk > 0.4 ? "#ef4444" : "#94a3b8"
            }}>
              {(seg.attention_risk ?? 0) > 0.4 ? "⚠" : ""} {(seg.attention_risk ?? 0) * 100 | 0}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
