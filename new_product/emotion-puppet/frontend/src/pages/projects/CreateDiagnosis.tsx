import { useState } from "react";
import ProjectCreateForm from "../../components/project/ProjectCreateForm";
import type { Platform, VideoType, TargetAudience, TargetEmotion } from "../../lib/types";
import { createProject, uploadVideo } from "../../lib/api";

interface CreateDiagnosisProps {
  onCreated: (projectId: string) => void;
}

type Step = "form" | "uploading";

export default function CreateDiagnosis({ onCreated }: CreateDiagnosisProps) {
  const [step, setStep] = useState<Step>("form");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  async function handleFormSubmit(data: {
    title: string;
    platform: Platform;
    video_type: VideoType;
    target_audience: TargetAudience;
    target_emotion: TargetEmotion;
    video_file?: File;
    video_url: string;
  }) {
    setLoading(true);
    setError(null);
    setStep("uploading");
    setUploadProgress(10);

    try {
      // 1. 创建项目
      setUploadProgress(20);
      const project = await createProject({
        title: data.title,
        platform: data.platform,
        video_type: data.video_type,
        target_audience: data.target_audience,
        target_emotion: data.target_emotion,
        video_url: data.video_url,
      });

      // 2. 如果有本地视频，上传视频文件
      if (data.video_file) {
        setUploadProgress(40);
        await uploadVideo(project.id, data.video_file);
        setUploadProgress(100);
      } else {
        setUploadProgress(100);
      }

      // 3. 直接跳转到结果页（不触发分析，等观众数据）
      onCreated(project.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "发生错误，请重试");
      setLoading(false);
      setStep("form");
    }
  }

  if (step === "uploading") {
    return (
      <div className="create-diagnosis-page">
        <div style={{
          maxWidth: 520, margin: '80px auto', textAlign: 'center', padding: '0 24px',
        }}>
          <div style={{ marginBottom: 32 }}>
            <div style={{
              width: 80, height: 80, borderRadius: '50%',
              background: 'var(--primary-soft)',
              display: 'grid', placeItems: 'center', margin: '0 auto 20px',
              border: '3px solid rgba(14,165,165,0.3)',
            }}>
              <span style={{ fontSize: 40 }}>📤</span>
            </div>
            <h2 style={{ fontSize: 26, fontWeight: 900, letterSpacing: '-0.02em', marginBottom: 8 }}>
              {uploadProgress < 80 ? "正在上传视频..." : "上传完成"}
            </h2>
            <p style={{ fontSize: 14, color: 'var(--muted)', marginBottom: 24 }}>
              {uploadProgress < 80 ? "请稍候，视频较大需要一点时间" : "准备跳转..."}
            </p>
          </div>

          <div style={{
            height: 12, borderRadius: 999,
            background: 'var(--primary-soft)', overflow: 'hidden', marginBottom: 20,
          }}>
            <div style={{
              height: '100%',
              width: `${uploadProgress}%`,
              background: 'linear-gradient(90deg, #5BC8C8, #7DD3D3)',
              borderRadius: 999,
              transition: 'width 0.4s ease-out',
              boxShadow: '0 0 8px rgba(91,200,200,0.5)',
            }} />
          </div>

          <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 24, lineHeight: 1.7 }}>
            上传完成后，生成观众测试链接发送给真实观众<br />
            收集到数据后，再进行 AI 诊断分析
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="create-diagnosis-page">
      <div className="page-hero">
        <h1 className="page-title">新建视频诊断</h1>
        <p className="page-desc">
          上传视频，设定目标，收集真实观众反馈，再进行 AI 诊断
        </p>
      </div>

      {error && (
        <div style={{
          color: '#ef4444', padding: '12px 16px', background: '#fef2f2',
          borderRadius: 8, maxWidth: 800, margin: '0 auto 16px', paddingLeft: 24, paddingRight: 24,
        }}>
          {error}
        </div>
      )}

      <div className="create-form-container">
        <ProjectCreateForm onSubmit={handleFormSubmit} />
      </div>

      <div className="create-info-cards">
        <div className="info-card">
          <img src="/ui/情绪留存地图.png" alt="情绪留存地图" style={{ width: 40, height: 40, objectFit: 'contain', display: 'block', margin: '0 auto 12px' }} />
          <h3>情绪留存地图</h3>
          <p>可视化展示观众在哪些时间点可能流失</p>
        </div>
        <div className="info-card">
          <img src="/ui/剪辑处方卡.png" alt="剪辑处方卡" style={{ width: 40, height: 40, objectFit: 'contain', display: 'block', margin: '0 auto 12px' }} />
          <h3>剪辑处方卡</h3>
          <p>具体到时间点的修改建议，可直接执行</p>
        </div>
        <div className="info-card">
          <img src="/ui/虚拟观众反馈.png" alt="观众测试链接" style={{ width: 40, height: 40, objectFit: 'contain', display: 'block', margin: '0 auto 12px' }} />
          <h3>观众测试链接</h3>
          <p>生成轻量链接，让真实观众帮你验证</p>
        </div>
      </div>
    </div>
  );
}
