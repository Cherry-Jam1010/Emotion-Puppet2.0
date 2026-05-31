import { useState } from "react";
import type { ViewerEventType } from "../../lib/types";

const FEEDBACK_OPTIONS: { type: ViewerEventType; label: string; emoji: string; color: string }[] = [
  { type: "want_to_continue", label: "想继续看", emoji: "👀", color: "#5BC8C8" },
  { type: "want_to_skip", label: "想划走", emoji: "⏭", color: "#F25C54" },
  { type: "bored", label: "有点无聊", emoji: "😴", color: "#F0A040" },
  { type: "confused", label: "没看懂", emoji: "😕", color: "#B07FD4" },
  { type: "touched", label: "被打动", emoji: "❤️", color: "#E88A9E" },
  { type: "want_to_comment", label: "想说两句", emoji: "💬", color: "#5BAFD4" },
];

interface FeedbackButtonsProps {
  onFeedback: (type: ViewerEventType, timestamp: number) => void;
  disabled: boolean;
  currentTime: number;
}

export default function FeedbackButtons({ onFeedback, disabled, currentTime }: FeedbackButtonsProps) {
  const [selected, setSelected] = useState<ViewerEventType | null>(null);

  function handleClick(type: ViewerEventType) {
    if (disabled) return;
    setSelected(type);
    onFeedback(type, currentTime);
    setTimeout(() => setSelected(null), 1000);
  }

  return (
    <div className="feedback-buttons-container">
      <p className="feedback-prompt">看视频时随时点击你的感受</p>
      <div className="feedback-buttons-grid">
        {FEEDBACK_OPTIONS.map((opt) => (
          <button
            key={opt.type}
            className={`feedback-btn ${selected === opt.type ? "selected" : ""}`}
            style={{
              borderColor: opt.color,
              background: selected === opt.type ? opt.color : "transparent",
            }}
            onClick={() => handleClick(opt.type)}
            disabled={disabled}
          >
            <span className="feedback-emoji">{opt.emoji}</span>
            <span className="feedback-label">{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
