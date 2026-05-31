import { useState } from "react";
import VideoUploader from "../project/VideoUploader";
import type { Platform, VideoType, TargetAudience, TargetEmotion } from "../../lib/types";

const PLATFORMS: { value: Platform; label: string }[] = [
  { value: "douyin", label: "抖音" },
  { value: "xiaohongshu", label: "小红书" },
  { value: "bilibili", label: "B站" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
];

const VIDEO_TYPES: { value: VideoType; label: string }[] = [
  { value: "knowledge", label: "知识类" },
  { value: "vlog", label: "日常 vlog" },
  { value: "product", label: "产品种草" },
  { value: "story", label: "故事叙事" },
  { value: "funny", label: "搞笑娱乐" },
  { value: "emotion", label: "情绪价值" },
  { value: "ad", label: "品牌广告" },
];

const AUDIENCES: { value: TargetAudience; label: string }[] = [
  { value: "路人观众", label: "路人观众（不了解你）" },
  { value: "粉丝观众", label: "粉丝观众（已关注）" },
  { value: "目标观众", label: "目标观众（感兴趣）" },
  { value: "学生观众", label: "学生群体" },
  { value: "消费者观众", label: "消费者" },
  { value: "专业观众", label: "专业观众" },
];

const EMOTIONS: { value: TargetEmotion; label: string; desc: string; icon?: string }[] = [
  { value: "好奇", label: "好奇", desc: "让观众想继续探索" },
  { value: "惊讶", label: "惊讶", desc: "出乎意料的反转或信息" },
  { value: "共鸣", label: "共鸣", desc: "让观众感到被理解" },
  { value: "治愈", label: "治愈", desc: "温暖、舒适的感受" },
  { value: "紧张", label: "紧张", desc: "悬疑、冲突的紧张感" },
  { value: "信任", label: "信任", desc: "建立对品牌/人的信任" },
  { value: "购买欲", label: "购买欲", desc: "激发购买冲动" },
  { value: "评论欲", label: "评论欲", desc: "激发观众留言" },
];

interface ProjectCreateFormProps {
  onSubmit: (data: {
    title: string;
    platform: Platform;
    video_type: VideoType;
    target_audience: TargetAudience;
    target_emotion: TargetEmotion;
    video_file?: File;
    video_url: string;
  }) => void;
}

export default function ProjectCreateForm({ onSubmit }: ProjectCreateFormProps) {
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<Platform>("douyin");
  const [videoType, setVideoType] = useState<VideoType>("knowledge");
  const [audience, setAudience] = useState<TargetAudience>("路人观众");
  const [emotion, setEmotion] = useState<TargetEmotion>("好奇");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState("");

  function handleSubmit() {
    if (!title.trim()) {
      alert("请输入视频标题");
      return;
    }
    if (!videoFile && !videoUrl.trim()) {
      alert("请上传本地视频或输入视频链接");
      return;
    }
    onSubmit({
      title,
      platform,
      video_type: videoType,
      target_audience: audience,
      target_emotion: emotion,
      video_file: videoFile ?? undefined,
      video_url: videoUrl,
    });
  }

  return (
    <div className="project-create-form">
      <div className="form-section">
        <label className="form-label">视频标题</label>
        <input
          type="text"
          className="form-input"
          placeholder="输入视频标题，例如：5分钟学会自律的方法"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      {/* 本地上传（主要方式）+ URL 备选 */}
      <div className="form-section">
        <label className="form-label">上传视频</label>
        <VideoUploader onUpload={(file) => { setVideoFile(file); setVideoUrl(""); }} />
        {videoFile && (
          <div style={{
            marginTop: 8, padding: '8px 12px', borderRadius: 'var(--radius-sm)',
            background: 'var(--primary-soft)', border: '1px solid rgba(14,165,165,0.3)',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ fontSize: 16 }}>✅</span>
            <span style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 600 }}>{videoFile.name}</span>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>{(videoFile.size / 1024 / 1024).toFixed(1)} MB</span>
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
          <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
          <span style={{ fontSize: 11, color: 'var(--muted)', flexShrink: 0 }}>或者使用视频链接</span>
          <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
        </div>
        <input
          type="url"
          className="form-input"
          placeholder="输入视频 URL（例如 B站/抖音分享链接）"
          value={videoUrl}
          onChange={(e) => { setVideoUrl(e.target.value); if (e.target.value) setVideoFile(null); }}
          style={{ marginTop: 8 }}
        />
        <p className="form-hint">
          {videoFile ? "已选择本地文件，URL 将被忽略" : "支持 MP4/MOV/AVI/MKV，上传后自动开始分析"}
        </p>
      </div>

      <div className="form-row">
        <div className="form-section">
          <label className="form-label">发布平台</label>
          <select className="form-select" value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
            {PLATFORMS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>
        <div className="form-section">
          <label className="form-label">视频类型</label>
          <select className="form-select" value={videoType} onChange={(e) => setVideoType(e.target.value as VideoType)}>
            {VIDEO_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-section">
        <label className="form-label">目标观众</label>
        <div className="chip-grid">
          {AUDIENCES.map((a) => (
            <button
              key={a.value}
              className={`chip ${audience === a.value ? "active" : ""}`}
              onClick={() => setAudience(a.value)}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div className="form-section">
        <label className="form-label">目标情绪</label>
        <div className="emotion-grid">
          {EMOTIONS.map((e) => (
            <button
              key={e.value}
              className={`emotion-chip ${emotion === e.value ? "active" : ""}`}
              onClick={() => setEmotion(e.value)}
              title={e.desc}
            >
              <img
                src={`/ui/${e.value}.png`}
                alt={e.label}
                style={{ width: 40, height: 40, objectFit: 'contain', display: 'block', margin: '0 auto' }}
              />
              <span className="emotion-name">{e.label}</span>
              <span className="emotion-desc">{e.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <button className="form-submit-btn" onClick={handleSubmit}>
        开始诊断
      </button>
    </div>
  );
}
