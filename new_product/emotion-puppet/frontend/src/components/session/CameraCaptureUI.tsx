import { useEffect, useRef, useState, useCallback } from 'react';
import { initWebgazer, startCalibration, stopCapture } from '../../lib/camera-capture';
import type { GazeEmotionFrame, CaptureState } from '../../lib/camera-capture';
import { EMOTION_ICONS } from '../../lib/emotion-constants';

interface CameraCaptureUIProps {
  sessionId: string;
  onFrame: (frame: GazeEmotionFrame) => void;
  onEnd: () => void;
}

/**
 * 摄像头眼动追踪 UI 浮窗
 *
 * 流程：
 * 1. idle 状态 → 用户点击"开启摄像头"按钮
 * 2. 请求 getUserMedia（用户手势 → 权限弹窗 → 获得 stream）
 * 3. stream → initWebgazer (加载模型)
 * 4. ready 状态 → 用户点击"开始校准"
 * 5. calibrating → 校准动画（点击5个点）
 * 6. capturing → 眼动追踪采集中
 */
export default function CameraCaptureUI({
  sessionId,
  onFrame,
  onEnd,
}: CameraCaptureUIProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);
  const [captureState, setCaptureState] = useState<CaptureState>({
    status: 'idle',
    modelProgress: '',
    calibrationProgress: 0,
    isCalibrated: false,
  });
  const [showPreview, setShowPreview] = useState(true);
  const [realTimeEmotion, setRealTimeEmotion] = useState<string>('neutral');
  const frameCountRef = useRef(0);

  // 稳定回调 ref
  const onFrameRef = useRef(onFrame);
  const onStatusRef = useRef<(s: Partial<CaptureState>) => void>(() => {});
  useEffect(() => { onFrameRef.current = onFrame; }, [onFrame]);
  useEffect(() => {
    onStatusRef.current = (s) => setCaptureState((prev) => ({ ...prev, ...s }));
  }, []);

  // ── 用户点击"开启摄像头"按钮 ─────────────────────────────────────────────
  async function handleRequestCamera() {
    setCaptureState({ status: 'requesting-camera', modelProgress: '请求摄像头权限...', calibrationProgress: 0, isCalibrated: false });

    // 请求摄像头（必须由用户点击触发 → 浏览器显示权限弹窗）
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      });
    } catch (err: any) {
      const friendlyMsg = (() => {
        const msg = err?.message ?? String(err);
        if (msg.includes('Permission denied') || msg.includes('PermissionDeniedError') || msg.includes('NotAllowedError')) {
          return '摄像头权限被拒绝，请在浏览器设置中允许摄像头访问后重试';
        }
        if (msg.includes('NotFoundError') || msg.includes('DevicesNotFoundError')) {
          return '未找到摄像头，请确认设备已连接且未被其他应用占用';
        }
        if (msg.includes('NotReadableError') || msg.includes('TrackStartError')) {
          return '摄像头被其他程序占用，请关闭其他使用摄像头的应用后重试';
        }
        return `摄像头初始化失败: ${msg}`;
      })();
      setCaptureState((s) => ({ ...s, status: 'error', error: friendlyMsg }));
      return;
    }

    videoStreamRef.current = stream;

    // 渲染视频预览
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.muted = true;
      await videoRef.current.play().catch(() => {});
    }

    // 初始化 WebGazer（内部加载模型）
    try {
      await initWebgazer(
        stream,
        videoRef.current!,
        (frame) => {
          frameCountRef.current++;
          setRealTimeEmotion(frame.dominantEmotion);
          onFrameRef.current(frame);
        },
        (s) => onStatusRef.current(s),
      );
    } catch (err: any) {
      setCaptureState((s) => ({
        ...s,
        status: 'error',
        error: `初始化失败: ${err?.message ?? err}`,
      }));
      return;
    }
  }

  // ── 用户点击"开始校准" ────────────────────────────────────────────────────
  async function handleCalibrate() {
    setCaptureState((s) => ({ ...s, status: 'calibrating', calibrationProgress: 0 }));
    try {
      await startCalibration((p) => {
        setCaptureState((s) => ({ ...s, calibrationProgress: p }));
      });
      setCaptureState((s) => ({
        ...s,
        status: 'capturing',
        isCalibrated: true,
        calibrationProgress: 1,
      }));
      // 显示 WebGazer 内置预测点
      const w = window as any;
      if (w.webgazer) w.webgazer.showPredictionPoints(true);
    } catch (err) {
      setCaptureState((s) => ({
        ...s,
        status: 'error',
        error: '校准失败，请重试',
      }));
    }
  }

  // ── 用户点击"停止采集" ────────────────────────────────────────────────────
  function handleStop() {
    stopCapture();
    if (videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach((t) => t.stop());
      videoStreamRef.current = null;
    }
    setCaptureState((s) => ({ ...s, status: 'stopped' }));
    onEnd();
  }

  // 组件卸载时清理
  useEffect(() => {
    return () => {
      stopCapture();
      if (videoStreamRef.current) {
        videoStreamRef.current.getTracks().forEach((t) => t.stop());
        videoStreamRef.current = null;
      }
    };
  }, []);

  // ── UI 状态 ──────────────────────────────────────────────────────────────
  const isIdle        = captureState.status === 'idle';
  const isRequesting  = captureState.status === 'requesting-camera';
  const isLoadingModels = captureState.status === 'loading-models';
  const isReady       = captureState.status === 'ready';
  const isCalibrating = captureState.status === 'calibrating';
  const isCapturing   = captureState.status === 'capturing';
  const hasError      = captureState.status === 'error';
  const isStopped     = captureState.status === 'stopped';

  const isModelsReady = isReady || isCalibrating || isCapturing;

  const statusConfig = (() => {
    switch (captureState.status) {
      case 'idle':              return { text: '点击下方按钮开启摄像头', color: '#888' };
      case 'requesting-camera': return { text: '正在请求摄像头...', color: '#F0A040' };
      case 'loading-models':    return { text: captureState.modelProgress || '加载模型中...', color: '#F0A040' };
      case 'ready':             return { text: '已就绪，等待校准', color: '#10B981' };
      case 'calibrating':       return { text: '校准进行中', color: '#F0A040' };
      case 'capturing':         return { text: '采集中', color: '#10B981' };
      case 'stopped':           return { text: '已停止', color: '#888' };
      case 'error':             return { text: '出错', color: '#F25C54' };
      default:                  return { text: captureState.status, color: '#888' };
    }
  })();

  const calibrationTip = (() => {
    if (isCalibrating) return '看着屏幕上的圆点 → 点击页面任意位置';
    if (isModelsReady && !captureState.isCalibrated) return '点击按钮开始校准（5步）';
    if (isCapturing) return '眼动追踪采集中';
    return '';
  })();

  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24,
      width: 220, zIndex: 1000,
      background: 'rgba(10,10,20,0.95)',
      border: `1px solid ${isCapturing ? 'rgba(16,185,129,0.5)' : 'rgba(91,200,200,0.3)'}`,
      borderRadius: 16, padding: 14,
      backdropFilter: 'blur(16px)',
      boxShadow: isCapturing
        ? '0 0 20px rgba(16,185,129,0.2), 0 8px 32px rgba(0,0,0,0.5)'
        : '0 8px 32px rgba(0,0,0,0.5)',
      transition: 'border-color 0.3s, box-shadow 0.3s',
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: statusConfig.color,
            boxShadow: `0 0 8px ${statusConfig.color}`,
            animation: isCapturing ? 'pulse-glow 1.5s ease-in-out infinite' : 'none',
          }} />
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', fontWeight: 700 }}>
            眼动追踪
          </span>
        </div>
        <button
          onClick={() => setShowPreview((s) => !s)}
          style={{
            background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)',
            cursor: 'pointer', fontSize: 11, padding: '2px 4px',
          }}
        >
          {showPreview ? '隐藏' : '显示'}
        </button>
      </div>

      {/* Video preview */}
      {showPreview && (
        <div style={{
          borderRadius: 10, overflow: 'hidden', marginBottom: 10, position: 'relative', background: '#000',
        }}>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: '100%', display: 'block',
              transform: 'scaleX(-1)',
              opacity: isIdle || isRequesting ? 0.4 : 1,
              transition: 'opacity 0.3s',
            }}
          />

          {/* Emotion emoji overlay */}
          {isModelsReady && (
            <div style={{
              position: 'absolute', top: 6, right: 6,
              background: 'rgba(0,0,0,0.6)', borderRadius: 8,
              padding: '4px 8px', fontSize: 16,
              backdropFilter: 'blur(4px)',
            }}>
              {EMOTION_ICONS[realTimeEmotion as keyof typeof EMOTION_ICONS] ?? '😐'}
            </div>
          )}

          {/* Gaze prediction dot (drawn by WebgazerOverlay below) */}
          {isCapturing && (
            <WebgazerDot videoRef={videoRef} />
          )}
        </div>
      )}

      {/* Status bar */}
      <div style={{
        fontSize: 11, color: statusConfig.color,
        marginBottom: 6, textAlign: 'center', fontWeight: 600,
      }}>
        {statusConfig.text}
      </div>

      {/* Model loading message */}
      {isLoadingModels && captureState.modelProgress && (
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginBottom: 6, textAlign: 'center' }}>
          {captureState.modelProgress}
        </div>
      )}

      {/* Calibration progress bar */}
      {isCalibrating && (
        <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.1)', marginBottom: 8, overflow: 'hidden' }}>
          <div style={{
            height: '100%', borderRadius: 2,
            background: 'linear-gradient(90deg, #0EA5A5, #10B981)',
            width: `${captureState.calibrationProgress * 100}%`,
            transition: 'width 0.3s',
          }} />
        </div>
      )}

      {/* Error message */}
      {hasError && (
        <div style={{
          marginBottom: 8, padding: '6px 8px', borderRadius: 6,
          background: 'rgba(242,92,84,0.15)', border: '1px solid rgba(242,92,84,0.3)',
          fontSize: 10, color: '#F25C54', textAlign: 'center',
          wordBreak: 'break-word',
        }}>
          {captureState.error ?? '初始化失败'}
        </div>
      )}

      {/* Control buttons */}
      <div style={{ display: 'flex', gap: 6 }}>
        {/* idle → 请求摄像头 */}
        {isIdle && (
          <button
            onClick={handleRequestCamera}
            style={{
              flex: 1, padding: '8px 0', borderRadius: 8, border: 'none',
              background: 'linear-gradient(135deg, #0EA5A5, #5BC8C8)',
              color: '#fff', fontSize: 12, fontWeight: 800, cursor: 'pointer',
            }}
          >
            📷 开启摄像头
          </button>
        )}

        {/* requesting → 加载中 */}
        {isRequesting && (
          <button
            disabled
            style={{
              flex: 1, padding: '8px 0', borderRadius: 8, border: 'none',
              background: 'rgba(91,200,200,0.3)',
              color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: 800,
              cursor: 'not-allowed',
            }}
          >
            请求中...
          </button>
        )}

        {/* 模型加载中（无视频预览时） */}
        {isLoadingModels && (
          <button
            disabled
            style={{
              flex: 1, padding: '8px 0', borderRadius: 8, border: 'none',
              background: 'rgba(91,200,200,0.3)',
              color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: 800,
              cursor: 'not-allowed',
            }}
          >
            加载中...
          </button>
        )}

        {/* ready → 开始校准 */}
        {isReady && !captureState.isCalibrated && !isCalibrating && (
          <button
            onClick={handleCalibrate}
            style={{
              flex: 1, padding: '7px 0', borderRadius: 8, border: 'none',
              background: 'linear-gradient(135deg, #0EA5A5, #5BC8C8)',
              color: '#fff', fontSize: 12, fontWeight: 800, cursor: 'pointer',
            }}
          >
            🎯 开始校准
          </button>
        )}

        {/* calibrating → 校准中（禁用按钮） */}
        {isCalibrating && (
          <button
            disabled
            style={{
              flex: 1, padding: '7px 0', borderRadius: 8, border: 'none',
              background: 'rgba(91,200,200,0.3)',
              color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: 800,
              cursor: 'not-allowed',
            }}
          >
            校准中...
          </button>
        )}

        {/* capturing → 停止采集 + 重新校准 */}
        {isCapturing && (
          <>
            <button
              onClick={handleStop}
              style={{
                flex: 1, padding: '7px 0', borderRadius: 8,
                border: '1.5px solid rgba(242,92,84,0.5)',
                background: 'rgba(242,92,84,0.1)',
                color: '#F25C54', fontSize: 12, fontWeight: 800, cursor: 'pointer',
              }}
            >
              ⏹ 停止
            </button>
            <button
              onClick={handleCalibrate}
              style={{
                flex: 1, padding: '7px 0', borderRadius: 8,
                border: '1.5px solid rgba(91,200,200,0.3)',
                background: 'rgba(91,200,200,0.1)',
                color: '#5BC8C8', fontSize: 12, fontWeight: 700, cursor: 'pointer',
              }}
            >
              🔄 重新校准
            </button>
          </>
        )}

        {/* stopped → 重新开始 */}
        {isStopped && (
          <button
            onClick={() => {
              setCaptureState({ status: 'idle', modelProgress: '', calibrationProgress: 0, isCalibrated: false });
            }}
            style={{
              flex: 1, padding: '8px 0', borderRadius: 8, border: 'none',
              background: 'linear-gradient(135deg, #0EA5A5, #5BC8C8)',
              color: '#fff', fontSize: 12, fontWeight: 800, cursor: 'pointer',
            }}
          >
            🔄 重新开始
          </button>
        )}

        {/* error → 重试 */}
        {hasError && (
          <button
            onClick={() => {
              stopCapture();
              if (videoStreamRef.current) {
                videoStreamRef.current.getTracks().forEach((t) => t.stop());
                videoStreamRef.current = null;
              }
              setCaptureState({ status: 'idle', modelProgress: '', calibrationProgress: 0, isCalibrated: false });
            }}
            style={{
              flex: 1, padding: '8px 0', borderRadius: 8, border: 'none',
              background: 'linear-gradient(135deg, #F0A040, #F59E0B)',
              color: '#fff', fontSize: 12, fontWeight: 800, cursor: 'pointer',
            }}
          >
            🔄 重试
          </button>
        )}
      </div>

      {/* Calibration tip */}
      {calibrationTip && (
        <div style={{
          marginTop: 8, textAlign: 'center',
          fontSize: 10, color: isCalibrating ? '#F0A040' : 'rgba(255,255,255,0.35)',
          lineHeight: 1.5, fontWeight: isCalibrating ? 600 : 400,
        }}>
          {calibrationTip}
        </div>
      )}

      {/* Frame counter */}
      <div style={{ marginTop: 6, textAlign: 'center', fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>
        Session: {sessionId.slice(0, 12)}... | {frameCountRef.current}帧
      </div>
    </div>
  );
}

// ─── 实时眼动预测点覆盖层 ────────────────────────────────────────────────────────

function WebgazerDot({
  videoRef,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
}) {
  const [dotPos, setDotPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      const gaze = (window as any).__epGazePos;
      const video = videoRef.current;
      if (!gaze || !video) return;

      const rect = video.getBoundingClientRect();
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh || !rect.width) return;

      // 屏幕坐标 → 镜像视频内坐标
      const videoX = gaze.x - rect.left;
      const videoY = gaze.y - rect.top;
      const mirroredX = rect.width - videoX;

      setDotPos({ x: mirroredX, y: videoY });
    }, 80);

    return () => clearInterval(interval);
  }, [videoRef]);

  if (!dotPos) return null;

  return (
    <div style={{
      position: 'absolute',
      left: dotPos.x,
      top: dotPos.y,
      width: 10, height: 10,
      borderRadius: '50%',
      background: 'rgba(91,200,200,0.9)',
      boxShadow: '0 0 8px rgba(91,200,200,0.8)',
      transform: 'translate(-50%, -50%)',
      pointerEvents: 'none',
      zIndex: 10,
      animation: 'pulse-glow 1s ease-in-out infinite',
    }} />
  );
}
