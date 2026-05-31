/**
 * Emotion Puppet - 摄像头 + 眼动追踪 + 情绪识别 采集核心
 *
 * 使用方式：
 * 1. 组件通过用户点击按钮触发 navigator.mediaDevices.getUserMedia (用户手势)
 * 2. 将获得的 MediaStream 传入 initWebgazer
 * 3. initWebgazer 内部加载 WebGazer + face-api.js
 * 4. 通过 onFrame 回调返回 { timestamp, gazeX, gazeY, emotions, dominantEmotion, faceDetected }
 */

const MODEL_URL = '/lib/face-api/weights';
const WEBGAZER_URL = '/lib/webgazer/';

export const FACE_API_MODELS = {
  tinyFaceDetector: `${MODEL_URL}/tiny_face_detector_model-weights_manifest.json`,
  faceExpressionNet: `${MODEL_URL}/face_expression_model-weights_manifest.json`,
};

export type EmotionType = 'angry' | 'disgust' | 'fear' | 'happy' | 'sad' | 'surprise' | 'neutral';

export interface GazeEmotionFrame {
  timestamp: number; // ms since session start
  gazeX: number;     // normalized screen coords 0-1
  gazeY: number;
  emotions: Record<EmotionType, number>;
  dominantEmotion: EmotionType;
  faceDetected: boolean;
}

export interface CaptureState {
  status: 'idle' | 'requesting-camera' | 'loading-models' | 'ready' | 'calibrating' | 'capturing' | 'stopped' | 'error';
  error?: string;
  modelProgress: string;
  calibrationProgress: number; // 0-1
  isCalibrated: boolean;
  currentFrame?: GazeEmotionFrame;
}

type FrameCallback = (frame: GazeEmotionFrame) => void;
type StatusCallback = (s: Partial<CaptureState>) => void;

// Global module-level state
let webgazerInstance: any = null;
let faceApiLoaded = false;
let emotionCanvas: HTMLCanvasElement | null = null;
let lastEmotionTime = 0;
let wasmPatchesInstalled = false;

// Debug log
(window as any).__mediapipePatchLog = [] as string[];
function patchLog(msg: string) {
  (window as any).__mediapipePatchLog.push(`[${Date.now()}] ${msg}`);
  console.log(`[MediapipePatch] ${msg}`);
}

// ─── MediaPipe WASM 补丁 ───────────────────────────────────────────────────────────

function redirectSimdUrl(url: string): string {
  let result = url
    .replace(/_simd_/g, '_')
    .replace(/https?:\/\/[^/]+\/npm\/@?mediapipe\/face_mesh[^/]*/gi, '/mediapipe/face_mesh');
  if (!result.startsWith('/') && !result.startsWith('http')) {
    result = '/' + result;
  }
  return result;
}

function installMediapipePatches() {
  if (wasmPatchesInstalled) return;
  wasmPatchesInstalled = true;

  const w = window as any;

  // Patch 0: document.createElement → redirect SIMD script src
  const OrigCreateElement = document.createElement.bind(document);
  document.createElement = function(tagName: string, ...args: any) {
    const el = OrigCreateElement(tagName, ...args);
    if (tagName.toLowerCase() === 'script') {
      const desc = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src');
      if (desc?.set) {
        Object.defineProperty(el, 'src', {
          ...desc,
          set(value: string) {
            if (value.includes('simd') && value.includes('face_mesh')) {
              patchLog(`Script src redirect: ${value} → ${redirectSimdUrl(value)}`);
              desc.set!.call(el, redirectSimdUrl(value));
              return;
            }
            desc.set!.call(el, value);
          },
          get: desc.get,
        });
      }
      const OrigSetAttribute = el.setAttribute.bind(el);
      el.setAttribute = function(name: string, value: string) {
        if (name === 'src' && typeof value === 'string' && value.includes('simd') && value.includes('face_mesh')) {
          patchLog(`setAttribute redirect: ${value} → ${redirectSimdUrl(value)}`);
          OrigSetAttribute(name, redirectSimdUrl(value));
          return;
        }
        OrigSetAttribute(name, value as any);
      };
    }
    return el;
  };
  patchLog('Patch 0: document.createElement intercept ✓');

  // Patch 1: Module constructor → force non-SIMD wasm
  const originalModule = w.Module;
  w.Module = function Module(opts: any) {
    const instance = opts instanceof Object ? { ...opts } : (opts || {});
    const originalLocate = instance.locateFile;
    instance.locateFile = function(file: string) {
      if (typeof file === 'string' && file.endsWith('.wasm')) {
        const redirected = redirectSimdUrl(file);
        patchLog(`locateFile redirect: ${file} → ${redirected}`);
        return redirected;
      }
      return originalLocate ? originalLocate(file) : `/${file}`;
    };
    if (originalModule) {
      if (typeof originalModule === 'function') return new (originalModule as any)(instance);
      return Object.assign(Object.create(originalModule.prototype || {}), instance);
    }
    return instance;
  };
  if (originalModule) {
    if (typeof originalModule === 'object') Object.assign(w.Module, originalModule);
    else if (typeof originalModule === 'function') Object.assign(w.Module, originalModule);
    w.Module.prototype = originalModule?.prototype || {};
  }
  patchLog('Patch 1: Module constructor ✓');

  // Patch 2: createMediapipeSolutionsWasm factory
  const origFactory = w.createMediapipeSolutionsWasm;
  w.createMediapipeSolutionsWasm = function patchedFactory(ModuleCtor: any) {
    patchLog('createMediapipeSolutionsWasm factory called');
    const PatchedModule = function(this: any, opts: any) {
      const defaults: any = opts && typeof opts === 'object' ? opts : {};
      defaults.locateFile = function(file: string) {
        if (typeof file === 'string' && file.endsWith('.wasm')) {
          return redirectSimdUrl(file);
        }
        return `/${file}`;
      };
      if (ModuleCtor) ModuleCtor.call(this, defaults);
    };
    PatchedModule.prototype = ModuleCtor?.prototype || {};
    if (origFactory) return origFactory.call(w, PatchedModule);
    return PatchedModule;
  };
  patchLog('Patch 2: createMediapipeSolutionsWasm factory ✓');

  // Patch 3: WebAssembly.validate → block SIMD detection
  if (w.WebAssembly) {
    const origValidate = w.WebAssembly.validate;
    if (origValidate) {
      w.WebAssembly.validate = function patchedValidate(bytes: BufferSource) {
        if (bytes instanceof Uint8Array && bytes.length > 5 &&
            bytes[0] === 0 && bytes[1] === 97 && bytes[2] === 115 && bytes[3] === 109) {
          patchLog('WebAssembly.validate: blocking SIMD wasm magic → return false');
          return false;
        }
        return origValidate.call(w.WebAssembly, bytes);
      };
    }
    const origCompile = w.WebAssembly.compile;
    if (origCompile) {
      w.WebAssembly.compile = function patchedCompile(bytes: BufferSource, ...args: any[]) {
        if (bytes instanceof Uint8Array && bytes.length > 5 &&
            bytes[0] === 0 && bytes[1] === 97 && bytes[2] === 115 && bytes[3] === 109) {
          patchLog('WebAssembly.compile: blocking SIMD wasm → return empty module');
          return Promise.resolve({} as WebAssembly.Module);
        }
        return origCompile.call(w.WebAssembly, bytes, ...args);
      };
    }
    patchLog('Patch 3: WebAssembly.validate/compile ✓');
  }

  // Patch 4: XMLHttpRequest.open → redirect SIMD wasm
  const OrigXHROpen = w.XMLHttpRequest.prototype.open;
  w.XMLHttpRequest.prototype.open = function patchedOpen(method: string, url: string | URL, ...rest: any[]) {
    const urlStr = typeof url === 'string' ? url : String(url);
    if (urlStr.includes('simd') && (urlStr.includes('wasm') || urlStr.includes('face_mesh'))) {
      patchLog(`XHR redirect: ${urlStr} → ${redirectSimdUrl(urlStr)}`);
      return OrigXHROpen.call(this, method, redirectSimdUrl(urlStr), ...rest);
    }
    return OrigXHROpen.call(this, method, url, ...rest);
  };
  patchLog('Patch 4: XMLHttpRequest ✓');

  // Patch 5: fetch → redirect SIMD wasm
  const origFetch = w.fetch;
  w.fetch = function patchedFetch(input: RequestInfo | URL, init?: RequestInit) {
    let url = '';
    if (typeof input === 'string') url = input;
    else if (input instanceof URL) url = input.href;
    else url = (input as Request).url;
    if (url.includes('simd') && (url.includes('wasm') || url.includes('face_mesh'))) {
      patchLog(`fetch redirect: ${url} → ${redirectSimdUrl(url)}`);
      return origFetch.call(w, redirectSimdUrl(url), init);
    }
    return origFetch.call(w, input, init);
  };
  patchLog('Patch 5: fetch ✓');

  // Patch 6: importScripts → redirect SIMD wasm
  const OrigImportScripts = w.importScripts;
  if (OrigImportScripts) {
    w.importScripts = function patchedImportScripts(...urls: string[]) {
      const redirected = urls.map(url =>
        url.includes('simd') && (url.includes('wasm') || url.includes('face_mesh'))
          ? redirectSimdUrl(url)
          : url
      );
      patchLog(`importScripts: ${urls.join(', ')} → ${redirected.join(', ')}`);
      return OrigImportScripts.apply(w, redirected as any);
    };
    patchLog('Patch 6: importScripts ✓');
  }

  patchLog('ALL patches installed successfully ✓');
}

// ─── face-api.js 加载 ──────────────────────────────────────────────────────────────

async function loadFaceApiModels(onProgress?: (msg: string) => void) {
  if (faceApiLoaded) return;
  onProgress?.('Loading face-api.js...');

  const faceapi = (window as any).faceapi;
  if (!faceapi) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/lib/face-api/face-api.min.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load face-api.js'));
      document.head.appendChild(script);
    });
  }

  onProgress?.('Loading face-api models...');
  const api: any = (window as any).faceapi;
  await Promise.all([
    api.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    api.nets.faceExpressionNet.loadFromUri(MODEL_URL),
  ]);

  faceApiLoaded = true;
  onProgress?.('face-api.js models loaded ✓');
}

// ─── 主导情绪计算 ────────────────────────────────────────────────────────────────

function getDominantEmotion(emotions: Record<string, number>): EmotionType {
  let best: EmotionType = 'neutral';
  let maxVal = -1;
  for (const [k, v] of Object.entries(emotions)) {
    if (v > maxVal) { maxVal = v; best = k as EmotionType; }
  }
  return best;
}

// ─── 主初始化函数 ──────────────────────────────────────────────────────────────

/**
 * 初始化 WebGazer + face-api.js
 *
 * @param stream    摄像头 MediaStream（由用户点击按钮获得）
 * @param videoEl   预览用的 <video> 元素（已通过 srcObject=stream 渲染）
 * @param onFrame   每帧回调（500ms throttle）
 * @param onStatus  状态变更回调
 */
export async function initWebgazer(
  stream: MediaStream,
  videoEl: HTMLVideoElement,
  onFrame: FrameCallback,
  onStatus: StatusCallback,
): Promise<void> {
  const sessionStart = performance.now();

  // 1. 安装 MediaPipe WASM 补丁
  installMediapipePatches();
  onStatus({ status: 'loading-models', modelProgress: 'Installing wasm patches...' });

  // 2. 等待视频元数据就绪（宽高 > 0）
  //    MediaPipe face_mesh 必须拿到非 0x0 的帧，否则 ROI crash
  onStatus({ modelProgress: 'Waiting for camera dimensions...' });
  await new Promise<void>((resolve) => {
    if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) { resolve(); return; }
    const timeout = setTimeout(resolve, 5000);
    const onReady = () => {
      if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
        clearTimeout(timeout);
        videoEl.removeEventListener('loadedmetadata', onReady);
        videoEl.removeEventListener('resize', onReady);
        resolve();
      }
    };
    videoEl.addEventListener('loadedmetadata', onReady);
    videoEl.addEventListener('resize', onReady);
  });

  // 3. 加载 WebGazer.js
  onStatus({ modelProgress: 'Loading WebGazer...' });
  let webgazer = (window as any).webgazer;
  if (!webgazer) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `${WEBGAZER_URL}webgazer.js`;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load WebGazer.js'));
      document.head.appendChild(script);
    });
  }

  // 4. 加载 face-api.js 模型
  onStatus({ modelProgress: 'Loading face-api.js models...' });
  await loadFaceApiModels((msg) => onStatus({ modelProgress: msg }));

  webgazer = (window as any).webgazer;
  webgazerInstance = webgazer;

  // 安全：禁用 SIMD（兜底防护）
  webgazer.removeSimdSupport?.();

  // 5. 设置 Gaze 监听器
  //    每当 WebGazer 产生预测结果时：
  //    - 将 gaze 坐标写入全局存储（供 CameraCaptureUI overlay 读取）
  //    - 500ms throttle 后做 face-api 情绪检测
  webgazer.setGazeListener((data: any, _timestamp: number) => {
    if (!data) return;

    const gazeX = data.x / window.innerWidth;
    const gazeY = data.y / window.innerHeight;

    // 全局 gaze 存储 → CameraCaptureUI 的 WebgazerOverlay 读取
    (window as any).__epGazePos = { x: data.x, y: data.y, gazeX, gazeY };

    // Emotion throttle: 500ms
    const now = Date.now();
    if (now - lastEmotionTime < 500) return;
    lastEmotionTime = now;

    requestAnimationFrame(async () => {
      const vw = videoEl.videoWidth;
      const vh = videoEl.videoHeight;
      if (!vw || !vh || vw < 10 || vh < 10) return;

      // 创建 / 更新情绪检测 canvas
      if (!emotionCanvas || emotionCanvas.width < 10 || emotionCanvas.height < 10) {
        const faceapi: any = (window as any).faceapi;
        if (!faceapi || !faceApiLoaded) return;
        const canvas = faceapi.createCanvasFromMedia(videoEl);
        emotionCanvas = canvas;
        document.body.appendChild(canvas);
        canvas.style.cssText = 'position:fixed;width:1px;height:1px;top:0;left:0;opacity:0;pointer-events:none;z-index:-1';
        // 下帧再处理
        requestAnimationFrame(() => {});
        return;
      }

      emotionCanvas.width = vw;
      emotionCanvas.height = vh;
      const ctx = emotionCanvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, vw, vh);
      ctx.drawImage(videoEl, 0, 0, vw, vh);

      let faceDetected = false;
      let emotions: Record<EmotionType, number> = {
        angry: 0, disgust: 0, fear: 0, happy: 0, sad: 0, surprise: 0, neutral: 1,
      };
      let dominantEmotion: EmotionType = 'neutral';

      try {
        const faceapi: any = (window as any).faceapi;
        const detection = await faceapi
          .detectSingleFace(emotionCanvas, new faceapi.TinyFaceDetectorOptions())
          .withFaceExpressions();

        if (detection) {
          faceDetected = true;
          const expr = detection.expressions as Record<string, number>;
          emotions = {
            angry: expr['angry'] ?? 0,
            disgust: expr['disgust'] ?? 0,
            fear: expr['fear'] ?? 0,
            happy: expr['happy'] ?? 0,
            sad: expr['sad'] ?? 0,
            surprise: expr['surprise'] ?? 0,
            neutral: expr['neutral'] ?? 0,
          };
          dominantEmotion = getDominantEmotion(emotions);
        }
      } catch (faceErr) {
        // face-api wasm crash: session 继续收集 gaze 数据，情绪记为 neutral
        console.warn('[EmotionPuppet] face-api error (non-fatal):', faceErr);
      }

      onFrame({
        timestamp: Math.round(performance.now() - sessionStart),
        gazeX,
        gazeY,
        emotions,
        dominantEmotion,
        faceDetected,
      });
    });
  });

  // 6. 开始 WebGazer 预测循环（不自动校准，用户手动触发）
  webgazer.begin(() => {
    patchLog('WebGazer.begin() ready — waiting for calibration');
  });

  // 等待 webgazer 初始化（通常 1-2 秒）
  await new Promise<void>((resolve) => setTimeout(resolve, 2000));

  onStatus({ status: 'ready', calibrationProgress: 0, isCalibrated: false });
}

// ─── 校准 ───────────────────────────────────────────────────────────────────

export async function startCalibration(onProgress: (p: number) => void) {
  if (!webgazerInstance) throw new Error('WebGazer not initialized');

  // 注入动画样式
  if (!document.getElementById('calibration-animations')) {
    const style = document.createElement('style');
    style.id = 'calibration-animations';
    style.textContent = `
      @keyframes pulse-ring {
        0% { opacity: 0.8; transform: translate(-50%,-50%) scale(0.8); }
        100% { opacity: 0; transform: translate(-50%,-50%) scale(2.2); }
      }
    `;
    document.head.appendChild(style);
  }

  const targets = [
    { x: 0.2, y: 0.2 },
    { x: 0.8, y: 0.2 },
    { x: 0.5, y: 0.5 },
    { x: 0.2, y: 0.8 },
    { x: 0.8, y: 0.8 },
  ];

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];

    const ring = document.createElement('div');
    ring.style.cssText = `
      position:fixed; left:${t.x*100}%; top:${t.y*100}%;
      width:44px; height:44px; border:2px solid rgba(91,200,200,0.6);
      border-radius:50%; transform:translate(-50%,-50%);
      z-index:99998; pointer-events:none;
      animation:pulse-ring 1.5s ease-out infinite;
    `;
    const dot = document.createElement('div');
    dot.style.cssText = `
      position:fixed; left:${t.x*100}%; top:${t.y*100}%;
      width:20px; height:20px; background:#5BC8C8; border-radius:50%;
      transform:translate(-50%,-50%); z-index:99999; cursor:crosshair;
      box-shadow:0 0 16px #5BC8C8; display:flex; align-items:center;
      justify-content:center; font-size:11px; font-weight:800; color:#fff;
    `;
    dot.textContent = String(i + 1);
    const label = document.createElement('div');
    label.style.cssText = `
      position:fixed; left:${t.x*100}%; top:${t.y*100+3}%;
      transform:translate(-50%,0); z-index:99999; pointer-events:none;
      font-size:11px; font-weight:700; color:#fff; white-space:nowrap;
      text-shadow:0 1px 4px rgba(0,0,0,0.8);
    `;
    label.textContent = '点击这里';

    document.body.appendChild(ring);
    document.body.appendChild(dot);
    document.body.appendChild(label);
    onProgress((i + 0.5) / targets.length);

    await new Promise<void>((resolve) => {
      const clickHandler = () => {
        dot.style.background = '#10B981';
        dot.style.transform = 'translate(-50%,-50%) scale(1.5)';
        dot.style.boxShadow = '0 0 16px #10B981';
        setTimeout(() => {
          ring.remove(); dot.remove(); label.remove();
          resolve();
        }, 600);
        document.removeEventListener('click', clickHandler);
      };
      setTimeout(() => {
        document.addEventListener('click', clickHandler);
        setTimeout(() => {
          document.removeEventListener('click', clickHandler);
          ring.remove(); dot.remove(); label.remove();
          resolve();
        }, 3000);
      }, 500);
    });

    onProgress((i + 1) / targets.length);
  }

  (webgazerInstance as any).showPredictionPoints(false);
  onProgress(1);
}

// ─── 停止采集 ───────────────────────────────────────────────────────────────

export function stopCapture() {
  if (webgazerInstance) {
    try { (webgazerInstance as any).end(); } catch { /* already ended */ }
    webgazerInstance = null;
  }

  delete (window as any).__epGazePos;

  if (emotionCanvas) {
    emotionCanvas.remove();
    emotionCanvas = null;
  }
  faceApiLoaded = false;
  lastEmotionTime = 0;
}
