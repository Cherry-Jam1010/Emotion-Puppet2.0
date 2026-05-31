import { useState, useEffect, useRef } from "react";
import { MOCK_PROJECT, MOCK_DIAGNOSIS_REPORT } from "../../lib/mock-data";

const DEMO_VIDEO_URL = MOCK_PROJECT.video_url ?? "";

const STATS = [
  { label: "已完成诊断", value: "2,847", suffix: "个视频" },
  { label: "平均提升", value: "+23%", suffix: "留存率" },
  { label: "创作者覆盖", value: "1.2", suffix: "万+" },
];

const SAMPLE_PROJECTS = [
  { title: "2024年最值得学习的10个习惯", platform: "抖音", score: 81, type: "知识类" },
  { title: "这件衣服谁穿谁好看！", platform: "小红书", score: 74, type: "种草类" },
  { title: "不敢相信这是真的...", platform: "抖音", score: 65, type: "剧情类" },
  { title: "手把手教你做这道菜", platform: "B站", score: 88, type: "教程类" },
];

const FEATURES = [
  {
    icon: "🎬",
    title: "情绪留存地图",
    desc: "精准定位观众流失节点，以可视化方式呈现观看过程中的情绪波动",
    color: "#5BC8C8",
    tag: "核心功能",
  },
  {
    icon: "✂️",
    title: "剪辑处方卡",
    desc: "AI 智能诊断，针对每个问题段落给出具体的剪辑修改建议",
    color: "#F97316",
    tag: "AI 驱动",
  },
  {
    icon: "🧠",
    title: "虚拟观众面板",
    desc: "模拟路人、目标观众、粉丝三类人群视角，提供多维反馈",
    color: "#8B5CF6",
    tag: "创新设计",
  },
  {
    icon: "🔗",
    title: "真实观众测试",
    desc: "生成专属测试链接，分发给真实观众收集实时反馈数据",
    color: "#10B981",
    tag: "数据闭环",
  },
  {
    icon: "📊",
    title: "多维评分体系",
    desc: "综合评分、开头钩子、情绪达成、留存风险四维评估",
    color: "#EC4899",
    tag: "全面分析",
  },
  {
    icon: "⚡",
    title: "秒级诊断生成",
    desc: "上传即分析，无需等待，AI 在云端完成全链路分析",
    color: "#3B82F6",
    tag: "极速体验",
  },
];

const PLATFORMS = [
  { name: "抖音", icon: "📱", color: "#FE2C55" },
  { name: "小红书", icon: "📕", color: "#FF2442" },
  { name: "B站", icon: "📺", color: "#00A1D6" },
  { name: "YouTube", icon: "🌐", color: "#FF0000" },
];

export default function DemoEntry() {
  const [scrollY, setScrollY] = useState(0);
  const [demoPhase, setDemoPhase] = useState<"landing" | "demo">("landing");
  const [phase, setPhase] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Reset demo phase when navigating back to demo landing page
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === "#/demo" || window.location.hash === "#/demo/landing") {
        setDemoPhase("landing");
        setPhase(0);
      }
    };
    window.addEventListener("hashchange", handleHashChange);
    // Also reset on mount in case user navigated back
    handleHashChange();
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  function startDemo() {
    setDemoPhase("demo");
    setPhase(1);
    setTimeout(() => setPhase(2), 3000);
    setTimeout(() => setPhase(3), 6000);
    setTimeout(() => {
      window.location.hash = "/demo/result";
    }, 10000);
  }

  function handleVideoClick() {
    if (!videoRef.current) return;
    if (videoPlaying) {
      videoRef.current.pause();
      setVideoPlaying(false);
    } else {
      videoRef.current.play().then(() => setVideoPlaying(true)).catch(() => {});
    }
  }

  if (demoPhase === "demo") {
    return (
      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(160deg, #FAFBFC 0%, #EDF8F8 60%, #E0F4F4 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 24px",
      }}>
        {/* Always-visible exit button */}
        <div style={{ position: "fixed", top: 16, right: 24 }}>
          <button
            onClick={() => { setDemoPhase("landing"); setPhase(0); }}
            style={{
              padding: "6px 16px", borderRadius: 8,
              border: "1.5px solid rgba(255,255,255,0.4)",
              background: "rgba(0,0,0,0.25)",
              color: "#fff", fontSize: 13, fontWeight: 700,
              cursor: "pointer", backdropFilter: "blur(8px)",
            }}
          >
            ✕ 退出演示
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 40 }}>
          <img src="/ui/大ui.png" alt="EP" style={{ width: 44, height: 44, objectFit: "contain" }} />
          <span style={{ fontSize: 18, fontWeight: 900, color: "var(--text)", letterSpacing: "-0.02em" }}>
            Emotion Puppet
          </span>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 40 }}>
          {[1, 2, 3].map((p) => (
            <div key={p} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{
                width: 32, height: 32, borderRadius: "50%",
                background: phase >= p ? "var(--primary)" : "var(--panel-soft)",
                border: `2px solid ${phase >= p ? "var(--primary)" : "var(--line)"}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 12, fontWeight: 800,
                color: phase >= p ? "#fff" : "var(--muted)",
                transition: "all 0.3s",
              }}>
                {phase > p ? "✓" : p}
              </div>
              {p < 3 && (
                <div style={{
                  width: 40, height: 2,
                  background: phase > p ? "var(--primary)" : "var(--line)",
                  transition: "all 0.3s",
                }} />
              )}
            </div>
          ))}
        </div>

        <div style={{
          background: "var(--panel-solid)", borderRadius: 16,
          border: "1px solid var(--line)", padding: "40px 32px",
          maxWidth: 520, width: "100%", textAlign: "center",
          boxShadow: "var(--shadow-lg)",
        }}>
          {phase === 1 && (
            <div className="animate-fade-in">
              <div style={{ fontSize: 56, marginBottom: 20 }}>📤</div>
              <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 12, letterSpacing: "-0.02em" }}>
                正在上传视频...
              </h2>
              <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 24 }}>
                「{MOCK_PROJECT.title}」
              </p>
              <div style={{
                height: 6, borderRadius: 3, background: "var(--bg-2)",
                overflow: "hidden", marginBottom: 12,
              }}>
                <div style={{
                  height: "100%", width: "68%",
                  background: "linear-gradient(90deg, #5BC8C8, #7DD3D3)",
                  borderRadius: 3,
                  animation: "progress-fill 2.5s ease-in-out forwards",
                }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--muted)" }}>正在处理中，请稍候...</p>
            </div>
          )}

          {phase === 2 && (
            <div className="animate-fade-in">
              <div style={{ fontSize: 56, marginBottom: 20 }}>🤖</div>
              <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 12, letterSpacing: "-0.02em" }}>
                AI 正在分析中...
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24, textAlign: "left" }}>
                {[
                  { label: "视频结构解析", done: true, icon: "✓" },
                  { label: "关键帧提取", done: true, icon: "✓" },
                  { label: "音频情绪采样", done: true, icon: "✓" },
                  { label: "LLM 诊断分析", done: false, icon: "⟳" },
                  { label: "生成处方卡", done: false, icon: "○" },
                ].map((step, i) => (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "10px 14px", borderRadius: 8,
                    background: step.done ? "rgba(91,200,200,0.08)" : "var(--bg)",
                    border: `1px solid ${step.done ? "rgba(91,200,200,0.2)" : "var(--line)"}`,
                    fontSize: 13, color: step.done ? "var(--primary)" : "var(--muted)",
                    fontWeight: step.done ? 700 : 400,
                  }}>
                    <span style={{ fontSize: 14 }}>{step.icon}</span>
                    {step.label}
                    {i === 3 && (
                      <span style={{ marginLeft: "auto", fontSize: 12 }}>
                        <span style={{
                          display: "inline-block", width: 14, height: 14,
                          border: "2px solid var(--primary)",
                          borderTopColor: "transparent",
                          borderRadius: "50%",
                          animation: "spin 0.7s linear infinite",
                          verticalAlign: "middle",
                        }} />
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <p style={{ fontSize: 12, color: "var(--muted)" }}>预计还需 5 秒...</p>
            </div>
          )}

          {phase === 3 && (
            <div className="animate-fade-in">
              <div style={{ fontSize: 56, marginBottom: 20 }}>✅</div>
              <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 12, letterSpacing: "-0.02em" }}>
                诊断完成！
              </h2>
              <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 24 }}>
                正在跳转到诊断报告...
              </p>
              <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                {[
                  { label: "综合评分", value: String(MOCK_DIAGNOSIS_REPORT.overall_score), color: "#5BC8C8" },
                  { label: "开头钩子", value: String(MOCK_DIAGNOSIS_REPORT.hook_score), color: "#F0A040" },
                  { label: "情绪达成", value: String(MOCK_DIAGNOSIS_REPORT.emotion_achievement), color: "#5BC8C8" },
                ].map((s) => (
                  <div key={s.label} style={{
                    padding: "12px 20px", borderRadius: 12,
                    background: `${s.color}15`, border: `1.5px solid ${s.color}40`,
                    textAlign: "center",
                  }}>
                    <div style={{ fontSize: 22, fontWeight: 900, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <style>{`
          @keyframes progress-fill {
            from { width: 0%; }
            to { width: 100%; }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div>
      {/* Demo Banner */}
      <div style={{
        padding: "10px 24px",
        background: "linear-gradient(90deg, #5BC8C8, #4ABABA)",
        color: "#fff", display: "flex",
        alignItems: "center", justifyContent: "space-between",
        fontSize: 13, fontWeight: 700,
      }}>
        <div>
          🎭 演示模式 · 当前展示的是模拟数据
        </div>
        <a href="#/" style={{ color: "#fff", textDecoration: "underline" }}>
          前往真实产品 →
        </a>
      </div>

      {/* Hero Section */}
      <section className="hero" style={{ position: "relative", overflow: "hidden" }}>
        <div style={{
          position: "absolute", top: "10%", left: "5%",
          width: 300, height: 300, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(91,200,200,0.12) 0%, transparent 70%)",
          transform: `translateY(${scrollY * 0.3}px)`,
          pointerEvents: "none",
        }} />
        <div style={{
          position: "absolute", bottom: "10%", right: "8%",
          width: 250, height: 250, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,107,107,0.08) 0%, transparent 70%)",
          transform: `translateY(${scrollY * 0.2}px)`,
          pointerEvents: "none",
        }} />

        <div style={{ width: "100%", maxWidth: 900, position: "relative", zIndex: 1 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "5px 14px", borderRadius: 999,
            background: "var(--primary-soft)", border: "1px solid rgba(14,165,165,0.2)",
            fontSize: 12, fontWeight: 700, color: "var(--primary)",
            marginBottom: 20, letterSpacing: "0.05em",
          }}>
            <span style={{ fontSize: 14 }}>✨</span>
            专为短视频创作者设计 · AI 驱动情绪诊断
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, marginBottom: 20 }}>
            <img
              src="/ui/大ui.png"
              alt="Emotion Puppet"
              style={{
                width: 88, height: 88, objectFit: "contain",
                filter: "drop-shadow(0 8px 24px rgba(91,200,200,0.3))",
              }}
            />
          </div>

          <h1 className="hero-title" style={{ marginBottom: 16 }}>Emotion Puppet</h1>
          <p className="hero-subtitle" style={{ marginBottom: 12 }}>
            上传你的短视频，AI 自动分析观众情绪留存点，<br />
            生成具体到时间轴的剪辑处方，让每一部作品都能留住观众。
          </p>

          <div style={{
            display: "flex", gap: 0, justifyContent: "center",
            marginBottom: 32, background: "var(--panel-solid)",
            borderRadius: 12, border: "1px solid var(--line)",
            overflow: "hidden", boxShadow: "var(--shadow-sm)",
            maxWidth: 560,
          }}>
            {STATS.map((s, i) => (
              <div key={i} style={{
                flex: 1, padding: "14px 16px", textAlign: "center",
                borderRight: i < STATS.length - 1 ? "1px solid var(--line)" : "none",
              }}>
                <div style={{ fontSize: 22, fontWeight: 900, color: "var(--primary)", letterSpacing: "-0.02em" }}>
                  {s.value}
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", marginLeft: 4 }}>{s.suffix}</span>
                </div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div className="hero-actions" style={{ marginBottom: 0 }}>
            <button className="btn btn-primary btn-lg" onClick={startDemo}>
              <span style={{ fontSize: 18 }}>▶</span>
              立即体验演示
            </button>
            <button
              className="btn btn-ghost btn-lg"
              onClick={() => window.location.hash = "/demo/viewer"}
            >
              <span style={{ fontSize: 18 }}>👁</span>
              观众测试演示
            </button>
          </div>

          <div style={{
            display: "flex", alignItems: "center", justifyContent: "center",
            gap: 8, marginTop: 24,
          }}>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>支持平台：</span>
            {PLATFORMS.map((p) => (
              <div key={p.name} style={{
                display: "flex", alignItems: "center", gap: 4,
                padding: "3px 10px", borderRadius: 999,
                background: `${p.color}12`, border: `1px solid ${p.color}30`,
                fontSize: 12, fontWeight: 700, color: p.color,
              }}>
                <span>{p.icon}</span>
                <span>{p.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Video Preview Section */}
      <section className="section">
        <div className="container">
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 420px", gap: 32,
            alignItems: "center",
          }}>
            <div style={{
              borderRadius: 16, overflow: "hidden",
              background: "#000", aspectRatio: "16/9",
              boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
              cursor: "pointer",
              position: "relative",
            }} onClick={handleVideoClick}>
              <video
                ref={videoRef}
                src={DEMO_VIDEO_URL}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                muted
                loop
              />
              {!videoPlaying && (
                <div style={{
                  position: "absolute", inset: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: "rgba(0,0,0,0.35)",
                }}>
                  <div style={{
                    width: 72, height: 72, borderRadius: "50%",
                    background: "rgba(255,255,255,0.95)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 28, color: "var(--primary)",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
                  }}>
                    ▶
                  </div>
                </div>
              )}
            </div>

            <div>
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "4px 12px", borderRadius: 999,
                background: "var(--primary-soft)",
                fontSize: 12, fontWeight: 700, color: "var(--primary)",
                marginBottom: 16,
              }}>
                💡 诊断示例
              </div>
              <h2 style={{ fontSize: 26, fontWeight: 900, letterSpacing: "-0.03em", marginBottom: 12, lineHeight: 1.2 }}>
                点击播放，<br />感受完整诊断流程
              </h2>
              <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.75, marginBottom: 20 }}>
                左侧播放的是我们准备的示例视频，演示了从上传到诊断完成的完整流程。点击播放按钮，预览 AI 如何分析视频中的每一个情绪波动点。
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  { icon: "📤", text: "上传视频，设定目标受众" },
                  { icon: "🔍", text: "AI 多维度分析" },
                  { icon: "📊", text: "生成诊断报告" },
                  { icon: "🔗", text: "生成测试链接收集真实反馈" },
                ].map((item, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 16 }}>{item.icon}</span>
                    <span style={{ fontSize: 13, color: "var(--text-2)" }}>{item.text}</span>
                    <span style={{
                      marginLeft: "auto", fontSize: 11, color: "var(--primary)",
                      fontWeight: 700,
                    }}>Step {i + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="section">
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <h2 style={{ fontSize: 32, fontWeight: 900, letterSpacing: "-0.03em", marginBottom: 10 }}>
              六大核心能力
            </h2>
            <p style={{ fontSize: 15, color: "var(--muted)" }}>
              从分析到优化，一站式完成短视频情绪留存诊断
            </p>
          </div>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 16,
            maxWidth: 960,
            margin: "0 auto",
          }}>
            {FEATURES.map((f) => (
              <div key={f.title} className="card" style={{ cursor: "default" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: `${f.color}15`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 20,
                  }}>
                    {f.icon}
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 800 }}>{f.title}</h3>
                    <span style={{
                      fontSize: 10, fontWeight: 700, color: f.color,
                      background: `${f.color}15`, padding: "1px 7px", borderRadius: 999,
                    }}>
                      {f.tag}
                    </span>
                  </div>
                </div>
                <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.7 }}>
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Diagnoses Preview */}
      <section className="section">
        <div className="container-sm">
          <div style={{ textAlign: "center", marginBottom: 28 }}>
            <h2 style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.03em", marginBottom: 8 }}>
              最近诊断案例
            </h2>
            <p style={{ fontSize: 14, color: "var(--muted)" }}>
              来自真实创作者的作品，覆盖多种内容类型
            </p>
          </div>
          <div style={{
            background: "var(--panel-solid)", borderRadius: 16,
            border: "1px solid var(--line)", overflow: "hidden",
            boxShadow: "var(--shadow-sm)",
          }}>
            {SAMPLE_PROJECTS.map((p, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "center", gap: 16,
                padding: "14px 20px",
                borderBottom: i < SAMPLE_PROJECTS.length - 1 ? "1px solid var(--line)" : "none",
                transition: "background 0.2s",
              }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 8,
                  background: p.score >= 80 ? "rgba(91,200,200,0.1)" : p.score >= 70 ? "rgba(240,160,64,0.1)" : "rgba(242,92,84,0.1)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 18, flexShrink: 0,
                }}>
                  {p.score >= 80 ? "🌟" : p.score >= 70 ? "👍" : "⚠"}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 14, fontWeight: 700, color: "var(--text)",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>
                    {p.title}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                    {p.platform} · {p.type}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  <span style={{
                    fontSize: 18, fontWeight: 900,
                    color: p.score >= 80 ? "var(--primary)" : p.score >= 70 ? "#F0A040" : "#F25C54",
                  }}>
                    {p.score}
                  </span>
                  <span style={{ fontSize: 11, color: "var(--muted)" }}>分</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section">
        <div className="container-sm" style={{ textAlign: "center" }}>
          <div style={{
            background: "linear-gradient(135deg, #0EA5A5, #5BC8C8)",
            borderRadius: 20, padding: "48px 32px",
            color: "#fff",
            boxShadow: "0 20px 60px rgba(14,165,165,0.25)",
          }}>
            <img
              src="/ui/大ui.png"
              alt="EP"
              style={{ width: 64, height: 64, objectFit: "contain", marginBottom: 16, opacity: 0.9 }}
            />
            <h2 style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.03em", marginBottom: 10 }}>
              准备好提升你的视频质量了吗？
            </h2>
            <p style={{ fontSize: 15, opacity: 0.85, marginBottom: 28 }}>
              上传你的第一部作品，让 AI 为你诊断情绪留存问题
            </p>
            <button
              className="btn btn-lg"
              style={{ background: "#fff", color: "var(--primary)", border: "none" }}
              onClick={startDemo}
            >
              <span>▶</span> 立即开始体验
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
