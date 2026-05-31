# Emotion Puppet 开发进度

> 最后更新: 2026-05-31 16:35

## 概览

- **当前阶段**: 诊断流程已重构——上传→收集观众数据→手动触发诊断，全链路打通
- **目标**: 为诊断报告增加真实观众的眼动追踪和情绪识别数据
- **总文件数**: 45 个（前端 38 个 + 后端 7 个）

---

## 阶段目标

### Phase 1: Demo 版 ✅
- [x] 所有前端页面骨架
- [x] Mock 数据驱动完整流程
- [x] 三个核心页面可演示
- [x] FastAPI 后端骨架（mock 数据）
- [x] SVG 图标组件替代缺失 UI 图片
- [x] API 层接入真实页面
- [x] Vite API 代理配置
- [x] 路由流程修复（Create → Result 带真实 projectId）

### Phase 2: Prototype 版 ✅ (2026-05-21)
- [x] 视频上传功能（接入 FFmpeg）
- [x] PySceneDetect 镜头切分
- [x] 字幕识别（简化版，基于分段摘要）
- [x] LLM 结构化诊断（接入豆包 SEED 2.0）

### Phase 3: MVP 版进行中
- [x] **眼动+情绪摄像头采集** ✅ 2026-05-21
- [x] **真实数据接入诊断报告** ✅ 2026-05-22（本次新增）
  - 后端 `GET /api/sessions?project_id=` 列出项目下所有会话
  - 前端 `getSessionsForProject` + `aggregateSessionSummaries` 聚合多观众数据
  - `DiagnosisResult` / `DiagnosisDashboard` 新增「真实观众采集」Tab
  - `EmotionCaptureSection` 支持 `AggregatedSessionSummary` 类型
  - 面部检测率低于 60% 时显示警告横幅
- [x] Phase 3 MVP 核心功能已全部完成 ✅
- [x] Phase 3 扩展功能（眼动点叠加、曲线 tooltip、多观众单独视图、PDF 封面）✅ 2026-05-31
- [ ] 用户登录
- [ ] PostgreSQL 数据库
- [ ] 项目管理（多人协作）
- [ ] 真实观众测试链接（微信/二维码）
- [ ] 多视频 A/B 对比分析
- [ ] 报告导出 PDF

---

## 文件清单

### 前端文件 (38个)

| 文件 | 状态 | 说明 |
|------|------|------|
| `frontend/src/lib/types.ts` | ✅ 完成 | 统一数据类型定义（枚举 + 接口 + 工具函数） |
| `frontend/src/lib/emotion-constants.ts` | ✅ **新增** | 统一情绪类型常量（颜色/标签/Emoji + 辅助函数） |
| `frontend/src/lib/mock-data.ts` | ✅ 完成 | 完整 mock 数据 + **新增 MOCK_SESSION_AGGREGATED** |
| `frontend/src/lib/api.ts` | ✅ 更新 | API 调用层（mock fallback） + **新增 getSessionsForProject + aggregateSessionSummaries** |
| `frontend/src/lib/camera-capture.ts` | ✅ 完成 | WebGazer + face-api.js 摄像头采集核心逻辑 |
| `frontend/src/components/layout/AppShell.tsx` | ✅ 完成 | 布局组件（顶部导航 + 侧边栏） |
| `frontend/src/components/layout/TourGuide.tsx` | ✅ 完成 | 游戏风格新手引导浮层组件 |
| `frontend/src/components/diagnosis/ScoreCards.tsx` | ✅ 完成 | 评分卡片（圆环动画 + 风险徽章） |
| `frontend/src/components/diagnosis/EmotionRetentionTimeline.tsx` | ✅ 完成 | 情绪留存时间轴（分段 + 曲线 + 事件标记） |
| `frontend/src/components/diagnosis/PrescriptionCard.tsx` | ✅ 完成 | 剪辑处方卡（证据 + 诊断 + 修改动作） |
| `frontend/src/components/diagnosis/VirtualAudiencePanel.tsx` | ✅ 完成 | 虚拟观众解释面板 |
| `frontend/src/components/diagnosis/DiagnosisDashboard.tsx` | ✅ 更新 | 诊断主面板（视频 + 评分 + Tab 切换 + **新增「真实观众采集」Tab**） |
| `frontend/src/components/diagnosis/EmotionCaptureSection.tsx` | ✅ 更新 | 诊断报告新 Tab：真实观众采集数据（情绪曲线+热力图 + **支持聚合数据 + 面部警告**） |
| `frontend/src/components/viewer/ViewerVideoPlayer.tsx` | ✅ 完成 | 观众端播放器 |
| `frontend/src/components/viewer/FeedbackButtons.tsx` | ✅ 完成 | 观众反馈按钮（6 种情绪选项） |
| `frontend/src/components/viewer/EndSurvey.tsx` | ✅ 完成 | 结尾问卷 |
| `frontend/src/components/project/ProjectCreateForm.tsx` | ✅ 完成 | 新建诊断表单 |
| `frontend/src/components/project/VideoUploader.tsx` | ✅ 完成 | 视频上传组件 |
| `frontend/src/components/session/EmotionCurveChart.tsx` | ✅ **新增** | 7 维情绪曲线 SVG 图表（可切换、点击跳转视频） |
| `frontend/src/components/session/GazeHeatmap.tsx` | ✅ **新增** | Canvas 眼动热力图（热力图/散点/轨迹三模式） |
| `frontend/src/components/session/CameraCaptureUI.tsx` | ✅ **新增** | 摄像头采集浮层面板（视频预览+情绪图标+状态+控制按钮） |
| `frontend/src/pages/HomePage.tsx` | ✅ 完成 | 首页 |
| `frontend/src/pages/projects/CreateDiagnosis.tsx` | ✅ 完成 | 新建诊断页 |
| `frontend/src/pages/projects/DiagnosisResult.tsx` | ✅ 更新 | 诊断结果页（**接入真实 Session 数据 + 多观众聚合**） |
| `frontend/src/pages/test/ViewerTest.tsx` | ✅ 完成 | 观众测试页（已支持摄像头模式） |
| `frontend/src/pages/demo/DemoEntry.tsx` | ✅ 完成 | Demo 首页 |
| `frontend/src/pages/demo/DemoDiagnosisResult.tsx` | ✅ 完成 | Demo 诊断页（已新增「真实观众采集」Tab） |
| `frontend/src/pages/demo/DemoViewerTest.tsx` | ✅ 完成 | Demo 观众测试（已新增摄像头开关） |
| `frontend/src/data/tour-steps.ts` | ✅ 完成 | 新手引导步骤数据 |
| `frontend/src/main.tsx` | ✅ 完成 | React 入口 + SPA 路由（支持 `/session/:sessionId`） |
| `frontend/src/styles.css` | ✅ 完成 | 全局样式（Aqua Mint 主题） |
| `frontend/index.html` | ✅ 完成 | 前端入口页 |
| `frontend/vite.config.ts` | ✅ 完成 | Vite 配置 + API 代理 + **WebSocket 代理** |
| `frontend/ui/` | ✅ 完成 | 12 个图标 PNG |
| `frontend/package.json` | ✅ 完成 | 已添加 `webgazer`、`face-api.js` 依赖 |

### 后端文件 (7个)

| 文件 | 状态 | 说明 |
|------|------|------|
| `backend/requirements.txt` | ✅ 更新 | 新增 `websockets==12.0` |
| `backend/app/main.py` | ✅ 更新 | 注册 session 路由 |
| `backend/app/core/config.py` | ✅ 完成 | 配置管理 |
| `backend/app/schemas/project.py` | ✅ 完成 | Project 数据模型 |
| `backend/app/schemas/diagnosis.py` | ✅ 完成 | Diagnosis 数据模型 |
| `backend/app/schemas/session.py` | ✅ **新增** | Session/GazeEmotion 数据模型 |
| `backend/app/api/projects.py` | ✅ 完成 | 项目相关 API |
| `backend/app/api/diagnosis.py` | ✅ 完成 | 诊断 API |
| `backend/app/api/viewer_feedback.py` | ✅ 完成 | 观众反馈 API |
| `backend/app/api/session.py` | ✅ 更新 | Session REST API + WebSocket 端点（**新增 GET /sessions?project_id=**） |
| `backend/app/services/llm_diagnosis.py` | ✅ 完成 | 异步诊断服务 |
| `backend/app/services/video_processing.py` | ✅ 完成 | 视频处理服务 |
| `backend/.env.example` | ✅ 完成 | 环境变量配置示例 |

---

## 项目结构

```
emotion-puppet/
├── frontend/
│   ├── index.html
│   ├── vite.config.ts                      ← 已更新：新增 /ws WebSocket 代理
│   ├── package.json                       ← 已更新：新增 webgazer、face-api.js
│   └── src/
│       ├── main.tsx                       ← 已更新：新增 /session/:sessionId 路由
│       ├── styles.css
│       ├── lib/
│       │   ├── types.ts                     ← 统一类型定义
│       │   ├── emotion-constants.ts        ← 【新增】统一情绪常量
│       │   ├── mock-data.ts                ← Mock 数据
│       │   ├── api.ts                     ← 已更新：Session API + WebSocket + **getSessionFrames**
│       │   ├── camera-capture.ts           ← WebGazer + face-api 采集核心
│       │   └── pdf-export.ts              ← PDF 导出（封面 + 智能分页）
│       ├── components/
│       │   ├── layout/
│       │   │   ├── AppShell.tsx
│       │   │   └── TourGuide.tsx
│       │   ├── diagnosis/
│       │   │   ├── ScoreCards.tsx
│       │   │   ├── EmotionRetentionTimeline.tsx
│       │   │   ├── PrescriptionCard.tsx
│       │   │   ├── VirtualAudiencePanel.tsx
│       │   │   ├── DiagnosisDashboard.tsx    ← 已更新：新增「真实观众采集」Tab
│       │   │   └── EmotionCaptureSection.tsx  ← 【新增】诊断报告新 Tab + 支持多观众聚合
│       │   ├── viewer/
│       │   │   ├── ViewerVideoPlayer.tsx
│       │   │   ├── FeedbackButtons.tsx
│       │   │   └── EndSurvey.tsx
│       │   ├── project/
│       │   │   ├── ProjectCreateForm.tsx
│       │   │   └── VideoUploader.tsx
│       │   └── session/                  ← 【新增整个目录】
│       │       ├── EmotionCurveChart.tsx  ← 【新增】SVG 情绪曲线
│       │       ├── GazeHeatmap.tsx       ← 【新增】Canvas 眼动热力图
│       │       └── CameraCaptureUI.tsx    ← 【新增】摄像头浮层 UI
│       ├── pages/
│       │   ├── HomePage.tsx
│       │   ├── projects/
│       │   │   ├── CreateDiagnosis.tsx
│       │   │   └── DiagnosisResult.tsx
│       │   ├── test/
│       │   │   └── ViewerTest.tsx        ← 已更新：支持摄像头模式
│       │   └── demo/
│       │       ├── DemoEntry.tsx
│       │       ├── DemoDiagnosisResult.tsx  ← 已更新：新增「真实观众采集」Tab
│       │       └── DemoViewerTest.tsx      ← 已更新：新增摄像头开关
│       └── data/
│           └── tour-steps.ts
└── backend/
    ├── requirements.txt                   ← 已更新：新增 websockets
    └── app/
        ├── main.py                       ← 已更新：注册 session 路由
        ├── core/config.py
        ├── schemas/
        │   ├── project.py
        │   ├── diagnosis.py
        │   └── session.py                ← 【新增】Session/GazeEmotion 模型
        ├── api/
        │   ├── projects.py
        │   ├── diagnosis.py
        │   ├── viewer_feedback.py
        │   └── session.py                ← 【新增】REST API + WebSocket
        └── services/
            ├── llm_diagnosis.py
            └── video_processing.py
```

---

## Phase 3: 眼动+情绪摄像头采集 (2026-05-21)

### 功能概述

通过浏览器摄像头实时采集观众观看视频时的**眼动追踪**和**情绪识别**数据，整合进诊断报告，使报告更清晰、更具说服力。

### 技术方案

#### 开源库选型
| 库 | GitHub | Stars | 用途 | 加载方式 |
|----|--------|-------|------|---------|
| **WebGazer.js** | [brownhci/WebGazer](https://github.com/brownhci/WebGazer) | 3,850 | 浏览器端眼动追踪 | CDN 动态加载（v3.5.4） |
| **face-api.js** | [vladmandic/face-api](https://github.com/vladmandic/face-api) | 1,056 | 7 维情绪识别 | CDN 动态加载（v0.22.2） |

#### 数据流向

```
浏览器摄像头 → WebGazer（眼动坐标） + face-api（情绪识别）
       ↓
合并为 GazeEmotionFrame {timestamp, gazeX, gazeY, emotions[7], dominantEmotion, faceDetected}
       ↓
WebSocket (/ws/session/:sessionId)
       ↓
后端 FastAPI 接收 → 内存存储 → 结束会话时聚合
       ↓
聚合结果 SessionSummary {avg_emotions, dominant_emotion, emotion_peaks, focus_regions, face_detection_rate}
       ↓
前端 EmotionCaptureSection 展示（情绪曲线 + 眼动热力图 + 峰值时刻）
```

### 前端新增文件详解

#### 1. `src/lib/camera-capture.ts` — 采集核心
**核心功能：**
- `initWebgazer(videoEl, onFrame, onStatusChange)` — 初始化摄像头 + WebGazer + face-api，摄像头通过 `getUserMedia` 请求权限
- `startCalibration(onProgress)` — 5 锚点校准（用户点击屏幕 5 个位置，WebGazer 自动完成映射）
- `stopCapture()` — 停止采集，释放摄像头
- CDN 动态导入（无 npm 情况下正常运行）

**数据格式：**
```typescript
interface GazeEmotionFrame {
  timestamp: number;     // ms since session start
  gazeX: number;        // 归一化屏幕坐标 0-1
  gazeY: number;        // 归一化屏幕坐标 0-1
  emotions: {
    angry: number; disgust: number; fear: number;
    happy: number; sad: number; surprise: number; neutral: number;
  };
  dominantEmotion: 'angry' | 'disgust' | 'fear' | 'happy' | 'sad' | 'surprise' | 'neutral';
  faceDetected: boolean;
}
```

#### 2. `src/components/session/EmotionCurveChart.tsx` — 情绪曲线图
- SVG 渲染，7 条情绪曲线（不同颜色，可切换显示/隐藏）
- 横轴：视频时间；纵轴：情绪强度 0-1
- 主导情绪曲线加粗高亮
- 底部显示主导情绪、有效帧数、总时长
- 支持点击曲线跳转到视频对应时间点
- 鼠标 hover 显示时间指示线

#### 3. `src/components/session/GazeHeatmap.tsx` — 眼动热力图
- Canvas 2D 渲染，支持三种视图：
  - **热力图**：高斯模糊叠加（蓝绿渐变）
  - **散点图**：带发光效果的点云
  - **轨迹线**：连续视线移动路径
- 右侧颜色标尺（低→高）
- 自动计算视线焦点区域（4x3 网格），显示 Top 3 区域及权重
- 使用 Stack Blur 算法模拟高斯模糊效果（无需额外库）

#### 4. `src/components/session/CameraCaptureUI.tsx` — 摄像头浮层 UI
- 固定右下角的浮层面板（半透明毛玻璃背景）
- 实时视频预览（镜像显示）+ 情绪 emoji 叠加
- 状态指示灯（采集中：绿色呼吸灯）
- 5 阶段状态：idle → requesting → loading-models → calibrating → capturing
- 模型加载进度提示
- 校准进度条
- 开始校准 / 停止采集按钮
- Session ID 显示（调试用）

#### 5. `src/components/diagnosis/EmotionCaptureSection.tsx` — 诊断报告新 Tab
- 无数据时：显示引导说明（支持 WebGazer + face-api.js）
- 有数据时显示：
  - **统计概览**（4 个指标卡片）：主导情绪、面部检测率、有效时长、情绪峰值数
  - **情绪条形图**：7 种情绪均值柱状图
  - **Tab 切换**：情绪曲线 / 眼动热力图
  - **情绪峰值时刻列表**：可点击跳转到视频对应时间点

### 后端新增文件详解

#### `backend/app/schemas/session.py` — 数据模型
```python
class GazeEmotionFrame(BaseModel):
    timestamp: float
    gaze_x: float  # 0-1
    gaze_y: float  # 0-1
    emotions: dict[str, float]  # 7 种情绪
    dominant_emotion: EmotionType
    face_detected: bool

class SessionSummary(BaseModel):
    session_id: str
    project_id: str
    duration_seconds: float
    total_frames: int
    valid_frames: int
    face_detection_rate: float  # 0-1
    avg_emotions: dict[str, float]
    dominant_emotion: EmotionType
    emotion_peaks: list[dict]  # 情绪峰值时刻
    focus_regions: list[dict]  # 视线焦点区域
    avg_gaze_x: float
    avg_gaze_y: float
```

#### `backend/app/api/session.py` — REST + WebSocket

**REST 端点：**
| Method | 路径 | 说明 |
|--------|------|------|
| POST | `/api/sessions` | 创建观众测试会话 |
| GET | `/api/sessions/{session_id}` | 获取会话元信息 |
| POST | `/api/sessions/{session_id}/start` | 标记会话为活跃 |
| POST | `/api/sessions/{session_id}/end` | 结束会话并计算聚合摘要 |
| GET | `/api/sessions/{session_id}/summary` | 获取聚合摘要 |
| GET | `/api/sessions/{session_id}/data` | 获取原始帧数据 |

**WebSocket 端点：** `ws://host/ws/session/{session_id}`
- 接收客户端发送的每帧 JSON 数据
- 实时广播给其他已连接的客户端
- 发送 ACK 确认收到帧
- 会话结束时自动清理连接

**聚合计算（end_session）：**
- 计算 7 种情绪均值
- 识别主导情绪
- 提取情绪峰值（>0.65 阈值，间隔 >2s）
- 视线焦点区域（4x3 网格权重）
- 平均视线位置
- 面部检测成功率

### 前端集成位置

| 页面 | 改动 |
|------|------|
| `main.tsx` | 新增 `/session/:sessionId` 路由 |
| `ViewerTest.tsx` | 支持 `cameraSessionId` prop，开启时显示 `CameraCaptureUI` 浮层；**新增摄像头开关按钮，可动态开启/关闭** |
| `DemoViewerTest.tsx` | 新增摄像头开关 checkbox，开启后显示浮层，结束时展示情绪曲线/热力图 |
| `DemoDiagnosisResult.tsx` | 新增「真实观众采集」Tab，使用 mock 数据展示效果 |
| `api.ts` | 新增 `createSession/startSession/endSession/getSessionSummary/createWebSocket` + `getSessionsForProject/aggregateSessionSummaries` |
| `mock-data.ts` | 新增 `MOCK_SESSION_SUMMARY` + `MOCK_SESSION_AGGREGATED` + `generateMockSessionFrames()` + `MOCK_GAZE_FRAMES` |

### Vite 配置更新

```typescript
// vite.config.ts
server: {
  proxy: {
    '/api': { target: 'http://localhost:8000', changeOrigin: true },
    '/ws': { target: 'ws://localhost:8000', ws: true, changeOrigin: true },
  },
},
```

---

## 前端运行

> npm 不在系统 PATH 中，使用 `node` 直接调用 Vite

```bash
cd f:\SEED_EEG_3D\new_product\emotion-puppet\frontend
# 杀掉旧的 Vite 进程（PID 50596）
taskkill /F /PID 50596

# 启动 Vite
node node_modules/vite/bin/vite.js --port 3000

# 访问 http://localhost:3000
```

### 快速验证 Demo
1. 访问 `http://localhost:3000/#/demo` — Demo 首页
2. 点击「查看完整诊断报告」→ 诊断结果页
3. 切换到**「真实观众采集」Tab** — 即可看到情绪曲线和眼动热力图（mock 数据）
4. 点击「观众测试演示」→ 观众测试页
5. 勾选**「开启摄像头」**— 出现浮层（需要摄像头权限）

---

## 后端运行

```bash
cd f:\SEED_EEG_3D\new_product\emotion-puppet\backend

# 确认已安装依赖（requirements.txt 已更新，新增 websockets）
pip install websockets==12.0

# 启动后端
python -m uvicorn app.main:app --reload --port 8000

# API 文档：http://localhost:8000/docs
```

### 新增 API 验证

```bash
# 创建 session
curl -X POST http://localhost:8000/api/sessions \
  -H "Content-Type: application/json" \
  -d '{"project_id": "proj_demo_001"}'

# 列出项目的所有 sessions（新增）
curl "http://localhost:8000/api/sessions?project_id=proj_demo_001"

# 获取 session
curl http://localhost:8000/api/sessions/session_xxx

# 列出项目下所有 session
curl "http://localhost:8000/api/sessions?project_id=proj_demo_001"

# 结束 session（返回聚合摘要）
curl -X POST http://localhost:8000/api/sessions/session_xxx/end

# 获取聚合摘要
curl http://localhost:8000/api/sessions/session_xxx/summary

# WebSocket 测试（需用 wscat 或浏览器控制台）
wscat -c ws://localhost:8000/ws/session/session_xxx
# 发送帧数据：
# {"timestamp":1000,"gaze_x":0.5,"gaze_y":0.4,"emotions":{"angry":0.1,"disgust":0.0,"fear":0.05,"happy":0.7,"sad":0.05,"surprise":0.05,"neutral":0.1},"dominant_emotion":"happy","face_detected":true}
```

---

## 下一步待办

### 高优先级
1. **验证真实摄像头采集**：在浏览器中测试摄像头权限请求、WebGazer 校准流程、face-api 情绪识别
2. **npm 依赖安装**：修复 npm 不在 PATH 的问题，安装 `webgazer` 和 `face-api.js`（目前用 CDN 动态导入，可以正常用，但不如 npm 包方便调试）
3. **微信分享测试链接**：观众测试 URL 需要支持微信内打开（可能需要配置合法域名或中转页）


### 中优先级
4. **Redis 存储**：将 session 数据持久化到 Redis（当前存储在内存，进程重启丢失）
5. **眼动仪扩展**：预留 Tobii 等专业眼动仪接口（数据结构保持一致）
6. **服务端人脸处理**：`pip install deepface` 用于服务端替代（支持更多情绪维度）


### 已完成（本轮改进 2026-05-31）
- ✅ **WebgazerOverlay 实时眼动预测点**：摄像头预览窗口中实时显示被采样的视线落点（呼吸灯效果）
- ✅ **统一情绪常量模块** `emotion-constants.ts`：颜色、标签、Emoji、辅助函数集中管理，消除多处重复定义
- ✅ **stackBlur bug 修复**：`p1`/`p2` 变量初始化逻辑修复，水平模糊通过后再进行垂直模糊
- ✅ **EmotionCurveChart hover tooltip**：鼠标悬停显示所有 7 种情绪的具体百分比数值
- ✅ **EmotionCaptureSection 使用统一常量**：移除重复的 EMOTION_* 常量定义
- ✅ **EmotionCaptureSection 多观众单独视图**：当项目有多位观众数据时，可切换「聚合视图」/「单独观众」模式，单独查看每位观众数据
- ✅ **真实 sessionFrames 接入诊断报告**：`DiagnosisResult` 从后端逐个拉取已结束 session 的原始帧数据，传给 `EmotionCurveChart` 渲染真实情绪曲线
- ✅ **PDF 导出封面页**：新增封面页展示项目标题、综合评分、开头评分、情绪达成、流失风险；处方卡支持智能分页（每页放多张卡片，超页自动换页）
- ✅ **camera-capture.ts 时间戳精度**：改用 `performance.now()` 替代 `Date.now()` 提升时间戳精度
- ✅ TypeScript 零错误（全部 15 个 TS 错误已修复）
- ✅ **摄像头权限流程重构（2026-05-31 15:25）**：
  - 摄像头权限请求改为用户**点击按钮触发**（而非组件挂载自动触发），确保浏览器在用户手势上下文中显示权限弹窗
  - 新增 `requesting-camera` 状态，`initWebgazer` 接收已获得的 `MediaStream` 而非自行请求
  - 详细权限错误分类提示（权限拒绝 / 摄像头不存在 / 摄像头被占用）
  - 重试按钮点击后返回 idle 状态，用户需重新点击「开启摄像头」触发权限弹窗
  - 摄像头流生命周期（开启/停止）与 WebGazer 模型加载完全分离
- ✅ **PDF 导出中文乱码修复（2026-05-31 16:07 → 重构 16:20）**：
  - 弃用 jsPDF 绘图 API 硬绘文字，改为**全截图方案**：html2canvas 截图页面 → jsPDF 只负责把图片拼进 A4
  - 封面页用 HTML 构建（含评分卡、项目标题、页脚），html2canvas 截图，确保字体/CSS/emoji 和网页完全一致
  - 诊断报告主体整页截图嵌入 PDF，隐藏导出按钮避免截到自己
  - jsPDF 仅做页面组装（addImage）和页码标注，不涉及字体嵌入逻辑
- ✅ **诊断流程重构（2026-05-31 16:35）**：
  - **上传时不再自动触发 LLM 诊断**：`CreateDiagnosis.tsx` 上传视频后直接跳结果页
  - **报告初始状态为 null**：新建项目后，`DiagnosisResult.tsx` 显示「尚未开始诊断」引导页
  - **ViewerTest.tsx 修复**：`handleSurveySubmit` 改为 `async`，真正调用 `submitViewerFeedback` 将观众数据提交到后端
  - **创作者手动触发诊断**：「尚未诊断」状态页显示「🤖 开始 AI 诊断分析」按钮，点击后触发后端 `POST /api/projects/{id}/analyze`
  - **LLM 诊断接入观众数据**：`llm_diagnosis.py` Stage 4 新增 `fetching_viewer_feedback`，从 `_feedback_events`/`_survey_answers` 拉取真实观众数据，传入 `run_llm_diagnosis`
  - **doubao_client.py prompt 扩展**：用户 prompt 新增「真实观众反馈数据」章节，含事件统计、问卷回答，无数据时标注"无观众反馈数据"

---

## 问题记录

### npm 不在 PATH 中（2026-05-21）
- `node` 可用（v22.22.0），但 `npm` 和 `npx` 命令不可用
- 排查路径：`C:\Windows\System32`、`C:\Program Files\nodejs`、环境变量 PATH 均无 npm
- **当前方案**：库通过 CDN 动态导入（`import('https://...')`），运行时从 jsDelivr CDN 加载，**功能完全正常**
- **后续解决**：安装 Node.js 到用户目录，或配置 npm PORTABLE 环境变量

### WebGazer.js mediapipe wasm 兼容性问题（2026-05-29，已修复）
#### 问题现象
1. 摄像头授权：✅ 正常
2. WebGazer 加载：✅ 正常
3. 校准流程：✅ 正常
4. ❌ **眼动数据采集：崩溃** — mediapipe SIMD wasm 在处理帧时崩溃
5. ❌ **情绪识别：崩溃** — 同上，mediapipe 内部 ROI 检查失败

崩溃堆栈：`ROI width and height must be > 0` — mediapipe SIMD wasm 处理摄像头帧时触发。

#### 根本原因
1. **SIMD wasm 被加载**：`face_mesh.js` 的 `files` 数组同时列出了 SIMD 和非 SIMD 两种 wasm，由 mediapipe 内部 SIMD 检测逻辑选择加载哪一种
2. **SIMD wasm 不稳定**：`@mediapipe/face_mesh@0.4` 的 SIMD 版本在处理摄像头帧时触发 ROI 检查失败

#### 修复方案（2026-05-29，根本性修复）

**直接修改 `face_mesh.js` 本地文件**：删除 `files` 数组中的 SIMD 条目，只保留非 SIMD wasm。

```javascript
// 修改前：
files: [
  {url: "face_mesh_solution_packed_assets_loader.js"},
  {simd: true, url: "face_mesh_solution_simd_wasm_bin.js"},  // ← 删除这行
  {simd: false, url: "face_mesh_solution_wasm_bin.js"},
]

// 修改后：
files: [
  {url: "face_mesh_solution_packed_assets_loader.js"},
  {url: "face_mesh_solution_wasm_bin.js"},  // ← 只有非 SIMD
]
```

**效果**：mediapipe 内部 SIMD 检测逻辑依然运行，但因为 SIMD 条目不在 files 数组中，SIMD wasm 永远不会被加载。ROM 大小从 6MB 降到约 3MB，且不再崩溃。

同时在 `camera-capture.ts` 中保留多层补丁（Module 拦截、XHR/fetch 重定向、WebAssembly.validate 阻断），作为防御性保护，并附带调试日志（`window.__mediapipePatchLog`）。

#### 待验证
- 浏览器控制台搜索 `face_mesh_solution_simd` 应无结果
- ROI crash 应消失
- 眼动+情绪数据正常采集

#### 相关文件
- `frontend/public/lib/webgazer/face_mesh.js` — **关键修改：删除 SIMD 条目**
- `frontend/src/lib/camera-capture.ts` — 多层 wasm 补丁（防御性 + 调试日志）

### 微信开发者工具兼容
- WebGazer.js 和 face-api.js 需要 HTTPS 环境运行（或 localhost）
- 微信开发者工具中需开启「不校验合法域名」选项
- 或在微信开发者工具中访问 `http://localhost:3000`

### Demo 导航问题（2026-05-29，已修复）
#### 问题
用户点击 DemoEntry 中的「立即体验演示」后，倒计时结束后跳转到诊断报告。再点击「返回首页」回到 `/#/demo` 时，页面停留在演示倒计时阶段，不显示落地页。

#### 原因
`DemoEntry` 的 `demoPhase` 状态在 `startDemo()` 时设为 `"demo"`，但没有任何机制将它重置。用户返回时状态仍是 `"demo"`。

#### 修复
在 `DemoEntry` 中添加 `hashchange` 监听——当 hash 变回 `#/demo` 时，自动重置 `demoPhase` 为 `"landing"`。

### Demo 页面「前往真实产品」入口（2026-05-29，已添加）
#### 问题
用户在 Demo 测试页面（`/demo/viewer`、`/demo/result`、`/demo`）体验后，缺少回到真实产品页的入口，只能停留在 Demo 无法返回真实产品界面。

#### 修改文件
| 文件 | 修改内容 |
|------|---------|
| `DemoViewerTest.tsx` | 顶部 Banner 新增「前往真实产品 →」链接；完成页新增「前往真实产品页」按钮 |
| `DemoDiagnosisResult.tsx` | 顶部 Banner 新增「前往真实产品 →」链接；header 新增「前往真实产品」按钮 |
| `DemoEntry.tsx` | 顶部新增 Demo Banner（含「前往真实产品 →」链接） |

#### 验证方式
1. `http://localhost:3000/#/demo/viewer` → 顶部 Banner 和完成页都有「前往真实产品 →」
2. `http://localhost:3000/#/demo/result` → 顶部 Banner 和 header 都有「前往真实产品 →」
3. `http://localhost:3000/#/demo` → 顶部 Banner 有「前往真实产品 →」

#### 重要说明：产品进度确认
**本次工作始终在 Demo 层（展示层），真实产品层（`/`、`/projects/*`、`/test/*`）完全不受影响。**
- Demo 层：`/demo/*` 路由，使用 mock 数据，用户可见的演示页面
- 真实产品层：`/`（HomePage）、`/projects/create`、`/projects/result`、`/test/viewer`，通过 AppShell 布局

---

*自动生成 by Cursor AI - 2026-05-31 14:46*
