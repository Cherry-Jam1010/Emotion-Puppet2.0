interface VirtualAudiencePanelProps {
  comment: string;
  projectTitle: string;
  targetEmotion: string;
}

interface PersonaData {
  persona: string;
  emoji: string;
  quote: string;
  color: string;
  sentiment: "positive" | "neutral" | "negative";
}

function PersonaCard({ persona, emoji, quote, color }: {
  persona: string;
  emoji: string;
  quote: string;
  color: string;
}) {
  return (
    <div className="persona-card" style={{ borderLeft: `3px solid ${color}` }}>
      <div className="persona-header">
        <span className="persona-emoji">{emoji}</span>
        <span className="persona-name">{persona}</span>
      </div>
      <p className="persona-quote">"{quote}"</p>
    </div>
  );
}

export default function VirtualAudiencePanel({
  comment,
  projectTitle,
  targetEmotion,
}: VirtualAudiencePanelProps) {
  const personas: PersonaData[] = [
    {
      persona: "路人观众",
      emoji: "🚶",
      quote: `我被标题吸引进来，但开头没有给我足够的理由留下来。看到一半有点想划走...`,
      color: "#B07FD4",
      sentiment: "negative",
    },
    {
      persona: "目标观众",
      emoji: "🎯",
      quote: `我对"${targetEmotion}"这个话题很感兴趣，整体内容有收获，但中间节奏有点快。`,
      color: "#5BC8C8",
      sentiment: "neutral",
    },
    {
      persona: "粉丝观众",
      emoji: "❤️",
      quote: `内容很实用！结尾要是能给一个具体的行动计划就好了，我很想试试你说的方法。`,
      color: "#5BC8C8",
      sentiment: "positive",
    },
  ];

  return (
    <div className="virtual-audience-panel">
      <div className="va-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <img src="/ui/虚拟观众反馈.png" alt="虚拟观众反馈" style={{ width: 28, height: 28, objectFit: 'contain' }} />
          <h3 style={{ marginLeft: 4 }}>虚拟观众反馈</h3>
        </div>
        <p className="va-panel-desc">
          基于视频内容分析和观众反馈模式，模拟三类观众的真实感受
        </p>
      </div>

      <div className="persona-cards">
        {personas.map((p) => (
          <PersonaCard key={p.persona} {...p} />
        ))}
      </div>

      <div className="va-summary">
        <h4>综合总结</h4>
        <p>{comment}</p>
      </div>

      <div className="va-action-hints">
        <h4>最需要改进的地方</h4>
        <div className="action-hint-items">
          <div className="action-hint-item">
            <span className="hint-number">1</span>
            <span>优化开头前三秒的内容呈现</span>
          </div>
          <div className="action-hint-item">
            <span className="hint-number">2</span>
            <span>中间节奏加快，减少重复解释</span>
          </div>
          <div className="action-hint-item">
            <span className="hint-number">3</span>
            <span>结尾增加明确的行动号召</span>
          </div>
        </div>
      </div>
    </div>
  );
}
