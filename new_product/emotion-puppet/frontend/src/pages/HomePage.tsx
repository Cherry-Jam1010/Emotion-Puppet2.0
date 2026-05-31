import { useState } from "react";

const PROCESS_STEPS = [
  {
    step: 1,
    title: "上传视频",
    desc: "上传你的短视频，设定目标平台和受众",
    icon: "📤",
    color: "#5BC8C8",
  },
  {
    step: 2,
    title: "AI 诊断分析",
    desc: "系统分析情绪留存点，生成剪辑处方卡",
    icon: "🔍",
    color: "#5BC8C8",
  },
  {
    step: 3,
    title: "获取报告",
    desc: "查看具体问题定位和可执行的修改建议",
    icon: "📊",
    color: "#5BC8C8",
  },
];

const EMOTION_OPTIONS = [
  { value: "好奇", icon: "好奇", desc: "让观众想继续探索" },
  { value: "惊讶", icon: "惊讶", desc: "出乎意料的反转" },
  { value: "共鸣", icon: "共鸣", desc: "让观众感到被理解" },
  { value: "治愈", icon: "治愈", desc: "温暖舒适的感受" },
  { value: "紧张", icon: "紧张", desc: "悬疑冲突感" },
  { value: "信任", icon: "信任", desc: "建立信任感" },
];

export default function HomePage() {
  const [selectedEmotion, setSelectedEmotion] = useState<string | null>(null);

  function handleStart() {
    window.location.hash = "/projects/create";
  }

  function handleDemo() {
    window.location.hash = "/projects/result";
  }

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div style={{ width: "100%", maxWidth: "860px" }}>
          <p className="hero-tag">短视频创作者必备工具</p>
          <img
            src="/ui/大ui.png"
            alt="Emotion Puppet"
            style={{ width: 100, height: 100, objectFit: 'contain', display: 'block', margin: '0 auto 20px' }}
          />
          <h1 className="hero-title">Emotion Puppet</h1>
          <p className="hero-subtitle">
            上传视频，设定目标，系统分析观众情绪留存点，<br />
            生成具体到时间点的剪辑处方。
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" onClick={handleStart}>
              开始诊断
            </button>
            <button className="btn btn-ghost btn-lg" onClick={handleDemo}>
              查看示例报告
            </button>
            <button
              className="btn btn-lg"
              style={{
                background: "linear-gradient(135deg, #FF6B6B, #FF8E8E)",
                color: "#fff",
                border: "none",
                boxShadow: "0 4px 16px rgba(255,107,107,0.3)",
              }}
              onClick={() => window.location.hash = "/demo"}
            >
              🎭 演示体验
            </button>
          </div>
        </div>
      </section>

      {/* Process Steps */}
      <section className="section">
        <div className="container">
          <div className="create-info-cards">
            {PROCESS_STEPS.map((item) => (
              <div key={item.step} className="info-card">
                <div style={{
                  width: 52, height: 52, borderRadius: '50%',
                  background: 'var(--primary-soft)', display: 'grid',
                  placeItems: 'center', margin: '0 auto 14px',
                  border: '2px solid rgba(14,165,165,0.2)',
                }}>
                  <span style={{ fontSize: 24 }}>{item.icon}</span>
                </div>
                <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 8 }}>{item.title}</h3>
                <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.65 }}>{item.desc}</p>
                <div style={{
                  display: 'inline-block', marginTop: 10, padding: '2px 10px',
                  borderRadius: 999, background: 'var(--primary-soft)',
                  color: 'var(--primary)', fontSize: 11, fontWeight: 700,
                }}>
                  Step {item.step}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Emotion Selector */}
      <section className="section-sm" style={{ paddingTop: 0 }}>
        <div className="container-sm">
          <div className="panel" style={{ textAlign: 'center' }}>
            <h2 style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.02em', marginBottom: 8 }}>
              想让观众感受到什么？
            </h2>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 24 }}>
              选择你的目标情绪，AI 将据此评估视频的情绪传达效果
            </p>
            <div style={{
              display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center',
              marginBottom: 20,
            }}>
              {EMOTION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  className={`emotion-pick-btn ${selectedEmotion === opt.value ? 'active' : ''}`}
                  onClick={() => setSelectedEmotion(opt.value)}
                  style={{ minWidth: 90, padding: '14px 10px' }}
                >
                  <img
                    src={`/ui/${opt.icon}.png`}
                    alt={opt.value}
                    style={{ width: 36, height: 36, objectFit: 'contain', display: 'block', margin: '0 auto 6px' }}
                  />
                  <span className="emotion-pick-label">{opt.value}</span>
                  <span className="emotion-pick-desc">{opt.desc}</span>
                </button>
              ))}
            </div>
            {selectedEmotion && (
              <div style={{
                padding: '10px 16px', borderRadius: 'var(--radius-sm)',
                background: 'var(--primary-soft)', color: 'var(--primary)',
                fontSize: 13, fontWeight: 700,
                display: 'inline-flex', alignItems: 'center', gap: 6,
              }}>
                已选择目标情绪：{selectedEmotion}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
