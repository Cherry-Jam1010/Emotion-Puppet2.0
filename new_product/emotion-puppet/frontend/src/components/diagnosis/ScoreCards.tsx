import { getDropoffRiskLabel } from "../../lib/types";

interface ScoreCardsProps {
  overallScore: number;
  hookScore: number;
  emotionAchievement: number;
  dropoffRisk: "low" | "medium" | "high";
  platform: string;
  videoType: string;
  targetEmotion: string;
}

function ScoreRing({ value, label, color }: { value: number; label: string; color: string }) {
  const r = 36;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (value / 100) * circumference;
  return (
    <div className="score-ring">
      <svg width="88" height="88" viewBox="0 0 88 88">
        <circle cx="44" cy="44" r={r} fill="none" stroke="#e2e8f0" strokeWidth="8" />
        <circle
          cx="44" cy="44" r={r} fill="none"
          stroke={color} strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 44 44)"
          style={{ transition: "stroke-dashoffset 1s ease-out" }}
        />
      </svg>
      <div className="score-ring-inner">
        <span className="score-value">{value}</span>
        <span className="score-label">{label}</span>
      </div>
    </div>
  );
}

function RiskBadge({ risk }: { risk: "low" | "medium" | "high" }) {
  const colors = { low: "#5BC8C8", medium: "#F0A040", high: "#F25C54" };
  const labels = { low: "低风险", medium: "中等风险", high: "高风险" };
  return (
    <span className="risk-badge" style={{ background: colors[risk] }}>
      {labels[risk]}
    </span>
  );
}

export default function ScoreCards({
  overallScore,
  hookScore,
  emotionAchievement,
  dropoffRisk,
  platform,
  videoType,
  targetEmotion,
}: ScoreCardsProps) {
  return (
    <div className="score-cards-container">
      <div className="score-card score-card-main">
        <div className="score-card-header">
          <span className="score-card-tag">综合评分</span>
        </div>
        <ScoreRing value={overallScore} label="总分" color="#5BC8C8" />
        <div className="score-meta">
          <RiskBadge risk={dropoffRisk} />
          <span className="score-platform">{platform}</span>
          <span className="score-type">{videoType}</span>
        </div>
      </div>

      <div className="score-card">
        <div className="score-card-header">
          <span className="score-card-tag">开头钩子</span>
        </div>
        <ScoreRing value={hookScore} label="钩子评分" color={hookScore >= 70 ? "#5BC8C8" : hookScore >= 50 ? "#F0A040" : "#F25C54"} />
        <p className="score-desc">
          {hookScore >= 70 ? "开头吸引力强" : hookScore >= 50 ? "开头有一定吸引力" : "开头吸引力不足"}
        </p>
      </div>

      <div className="score-card">
        <div className="score-card-header">
          <span className="score-card-tag">目标情绪达成</span>
        </div>
        <ScoreRing value={emotionAchievement} label={targetEmotion} color={emotionAchievement >= 70 ? "#5BC8C8" : emotionAchievement >= 50 ? "#F0A040" : "#F25C54"} />
        <p className="score-desc">
          {emotionAchievement >= 70 ? "目标情绪传达良好" : emotionAchievement >= 50 ? "部分情绪达成" : "情绪传达不足"}
        </p>
      </div>

      <div className="score-card score-card-mini">
        <div className="score-card-header">
          <span className="score-card-tag">留存风险</span>
        </div>
        <RiskBadge risk={dropoffRisk} />
        <p className="score-desc">{getDropoffRiskLabel(dropoffRisk)}</p>
        <div className="risk-detail">
          {dropoffRisk === "high" && "多处高风险流失点"}
          {dropoffRisk === "medium" && "存在中等流失风险"}
          {dropoffRisk === "low" && "整体留存良好"}
        </div>
      </div>
    </div>
  );
}
