// ============================================================
// Emotion Puppet - Mock 数据（用于 Demo 演示）
// ============================================================

import type {
  Project,
  DiagnosisReport,
  VideoSegment,
  DiagnosisItem,
  ViewerFeedbackEvent,
} from "./types";
import type { EmotionType } from "./emotion-constants";

// ---------- Mock 项目 ----------
// 演示视频路径：直接托管在 Vite public 目录，支持所有浏览器
const DEMO_VIDEO_URL = "/videos/demo.mp4";

export const MOCK_PROJECT: Project = {
  id: "proj_demo_001",
  title: "5分钟学会自律的方法，我用这个方法改变了人生",
  video_url: DEMO_VIDEO_URL,
  cover_url: "",
  platform: "douyin",
  video_type: "knowledge",
  target_audience: "学生观众",
  target_emotion: "好奇",
  status: "done",
  overall_score: 72,
  hook_score: 61,
  emotion_achievement: 68,
  created_at: "2026-05-20T10:00:00Z",
  updated_at: "2026-05-21T14:30:00Z",
};

// ---------- Mock 观众反馈事件 ----------

export const MOCK_VIEWER_EVENTS: ViewerFeedbackEvent[] = [
  {
    id: "evt_001",
    project_id: "proj_demo_001",
    viewer_id: "anon_001",
    timestamp: 3.2,
    event_type: "want_to_continue",
    comment: "开头还不错，想看看后面说什么",
    created_at: "2026-05-20T10:05:00Z",
  },
  {
    id: "evt_002",
    project_id: "proj_demo_001",
    viewer_id: "anon_002",
    timestamp: 8.5,
    event_type: "confused",
    comment: "这里说的「内驱力」是什么意思？",
    created_at: "2026-05-20T10:06:00Z",
  },
  {
    id: "evt_003",
    project_id: "proj_demo_001",
    viewer_id: "anon_003",
    timestamp: 15.0,
    event_type: "bored",
    comment: "铺垫太长了",
    created_at: "2026-05-20T10:07:00Z",
  },
  {
    id: "evt_004",
    project_id: "proj_demo_001",
    viewer_id: "anon_002",
    timestamp: 22.0,
    event_type: "touched",
    comment: "这里很有共鸣",
    created_at: "2026-05-20T10:08:00Z",
  },
  {
    id: "evt_005",
    project_id: "proj_demo_001",
    viewer_id: "anon_001",
    timestamp: 28.0,
    event_type: "want_to_skip",
    comment: "例子太啰嗦了",
    created_at: "2026-05-20T10:09:00Z",
  },
  {
    id: "evt_006",
    project_id: "proj_demo_001",
    viewer_id: "anon_003",
    timestamp: 35.0,
    event_type: "confused",
    comment: "这三个步骤是什么关系？",
    created_at: "2026-05-20T10:10:00Z",
  },
  {
    id: "evt_007",
    project_id: "proj_demo_001",
    viewer_id: "anon_002",
    timestamp: 42.0,
    event_type: "want_to_comment",
    comment: "这个方法真的有效吗？",
    created_at: "2026-05-20T10:11:00Z",
  },
  {
    id: "evt_008",
    project_id: "proj_demo_001",
    viewer_id: "anon_001",
    timestamp: 50.0,
    event_type: "touched",
    comment: "结尾很有力量",
    created_at: "2026-05-20T10:12:00Z",
  },
];

// ---------- Mock 视频分段 ----------

export const MOCK_SEGMENTS: VideoSegment[] = [
  {
    id: "seg_001",
    project_id: "proj_demo_001",
    start: 0,
    end: 10,
    transcript: "大家一定要看到最后，这个方法改变了我的人生...",
    visual_summary: "人物面对镜头，情绪饱满，背景简洁",
    audio_summary: "语速较快，有背景音乐铺垫",
    pace_score: 0.75,
    attention_risk: 0.2,
    emotion_score: 78,
  },
  {
    id: "seg_002",
    project_id: "proj_demo_001",
    start: 10,
    end: 25,
    transcript: "先说一个前提，很多人觉得自律就是强迫自己...",
    visual_summary: "近景讲解，配合字幕",
    audio_summary: "语速中等，信息密度适中",
    pace_score: 0.5,
    attention_risk: 0.4,
    emotion_score: 62,
    problem_type: "weak_hook",
  },
  {
    id: "seg_003",
    project_id: "proj_demo_001",
    start: 25,
    end: 45,
    transcript: "我用过很多方法，早起、列计划、打卡...全部失败",
    visual_summary: "快速切换多个场景，展示失败经历",
    audio_summary: "语速加快，情绪略显急躁",
    pace_score: 0.65,
    attention_risk: 0.15,
    emotion_score: 71,
  },
  {
    id: "seg_004",
    project_id: "proj_demo_001",
    start: 45,
    end: 70,
    transcript: "后来我发现，真正驱动一个人持续行动的，不是意志力，而是内驱力...",
    visual_summary: "中性表情，专注讲解",
    audio_summary: "语速变慢，强调关键词",
    pace_score: 0.45,
    attention_risk: 0.55,
    emotion_score: 58,
    problem_type: "slow_pacing",
  },
  {
    id: "seg_005",
    project_id: "proj_demo_001",
    start: 70,
    end: 95,
    transcript: "内驱力有三个来源：自主感、胜任感、归属感...",
    visual_summary: "图表展示三要素，配合手部动作",
    audio_summary: "逻辑清晰，节奏适中",
    pace_score: 0.7,
    attention_risk: 0.25,
    emotion_score: 73,
  },
  {
    id: "seg_006",
    project_id: "proj_demo_001",
    start: 95,
    end: 120,
    transcript: "自主感就是你可以选择做什么，而不是被迫做什么...",
    visual_summary: "具体案例演示",
    audio_summary: "语速慢，配合案例",
    pace_score: 0.6,
    attention_risk: 0.3,
    emotion_score: 69,
  },
  {
    id: "seg_007",
    project_id: "proj_demo_001",
    start: 120,
    end: 150,
    transcript: "所以我的方法总结成三步：第一步找到你的内在动机；第二步设计最小行动...",
    visual_summary: "总结画面，配合字幕高亮",
    audio_summary: "语速加快，情绪积极",
    pace_score: 0.72,
    attention_risk: 0.1,
    emotion_score: 82,
  },
  {
    id: "seg_008",
    project_id: "proj_demo_001",
    start: 150,
    end: 180,
    transcript: "希望今天的方法对你有帮助，如果觉得有用，评论区告诉我你的想法，我们下期见！",
    visual_summary: "收尾呼吁，关注按钮高亮",
    audio_summary: "温暖结尾，有音乐过渡",
    pace_score: 0.78,
    attention_risk: 0.05,
    emotion_score: 85,
  },
];

// ---------- Mock 剪辑处方卡 ----------

export const MOCK_PRESCRIPTION_CARDS: DiagnosisItem[] = [
  {
    id: "rx_001",
    project_id: "proj_demo_001",
    start: 0,
    end: 10,
    problem_type: "weak_hook",
    evidence: [
      "开头承诺了「改变人生」，但没有立即给出理由",
      "观众反馈显示「想继续看」集中在 3s 之后",
      "前 3 秒信息密度低于平台平均值",
    ],
    diagnosis: "开头没有及时兑现标题中的反转承诺，观众在前 3 秒没有得到足够的期待锚点",
    edit_action: "将第 45 秒的「失败经历」画面前置到 0:03-0:05，用快速剪辑展示挫折感，增强「为什么需要这个方法」的紧迫性",
    priority: "high",
    confidence: 0.82,
  },
  {
    id: "rx_002",
    project_id: "proj_demo_001",
    start: 45,
    end: 70,
    problem_type: "slow_pacing",
    evidence: [
      "此处注意力风险达到 0.55（高风险）",
      "有观众反馈「铺垫太长了」",
      "字幕信息密度低，镜头变化少",
    ],
    diagnosis: "从「失败经历」到「内驱力概念」之间的过渡节奏过慢，观众在等待核心内容时流失",
    edit_action: "删除 0:52-1:05 的重复解释，将「内驱力三要素」的预览镜头前移到 0:48",
    priority: "high",
    confidence: 0.79,
  },
  {
    id: "rx_003",
    project_id: "proj_demo_001",
    start: 70,
    end: 95,
    problem_type: "information_overload",
    evidence: [
      "3 分钟内讲完「自主感、胜任感、归属感」三个概念",
      "有观众反馈「这三个步骤是什么关系」",
      "平均每 8 秒一个新概念，超过目标观众的接受节奏",
    ],
    diagnosis: "三个概念一次性抛出，观众来不及消化，也没有感受到它们之间的逻辑关系",
    edit_action: "将三要素拆分为三段，每段用 1 个生活案例代替抽象定义，总时长不变但节奏更友好",
    priority: "medium",
    confidence: 0.74,
  },
  {
    id: "rx_004",
    project_id: "proj_demo_001",
    start: 150,
    end: 180,
    problem_type: "missing_cta",
    evidence: [
      "结尾没有明确告诉观众应该做什么",
      "评论区出现「这个方法真的有效吗」的质疑",
      "目标情绪是「好奇」，但结尾没有引导下一步行动",
    ],
    diagnosis: "结尾停留在「希望有帮助」的祝福式表达，没有将观众的共鸣转化为具体行动",
    edit_action: "在结尾增加一句明确的行动号召：「现在想一件你最想自律的事，在评论区写下来，下期我们具体讲」",
    priority: "medium",
    confidence: 0.68,
  },
];

// ---------- Mock 完整诊断报告 ----------

export const MOCK_DIAGNOSIS_REPORT: DiagnosisReport = {
  overall_summary:
    "视频整体结构完整，目标情绪达成度 68%，主要问题集中在开头钩子不足和中间节奏偏慢。建议重点优化前 10 秒的内容呈现，并加强结尾的行动号召。",
  overall_score: 72,
  hook_score: 61,
  emotion_achievement: 68,
  dropoff_risk: "medium",
  expectation_match: "medium",
  title_promise: "反转 / 冲突（「改变人生」的强承诺）",
  cover_promise: "惊讶 / 情绪冲击（表情夸张，文字冲突感强）",
  opening_delivery: "背景解释为主，冲突尚未出现",
  top_issues: [
    {
      time_range: "0:00-0:10",
      problem_type: "weak_hook",
      diagnosis: "开头没有兑现「改变人生」的承诺，观众期待的前 3 秒信息密度不足",
      edit_action: "将挫折经历前置，用快速剪辑增强紧迫感",
      priority: "high",
    },
    {
      time_range: "0:45-1:10",
      problem_type: "slow_pacing",
      diagnosis: "铺垫段落节奏过慢，观众注意力在此时出现明显下滑",
      edit_action: "删除重复解释，将核心概念预览前置",
      priority: "high",
    },
    {
      time_range: "1:10-1:35",
      problem_type: "information_overload",
      diagnosis: "三个内驱力概念一次性抛出，观众来不及消化",
      edit_action: "拆分为三段，每段配一个生活案例",
      priority: "medium",
    },
  ],
  prescription_cards: MOCK_PRESCRIPTION_CARDS,
  virtual_audience_comment:
    "作为一个路人观众，我被标题吸引进来，但开头让我有点失望——我以为会直接看到「改变」的部分。前半段节奏有点慢，中间的三要素解释很清楚，但最后结尾我有点懵，不知道该做什么。如果你让我重新剪辑，我会：1）开头放一个真实的「失败」场景；2）中间用更多生活化的例子；3）结尾给一个具体的行动。",
  segments: MOCK_SEGMENTS,
};

// ---------- 辅助工具函数 ----------

export function generateMockSegments(totalSeconds: number, count: number): VideoSegment[] {
  const segments: VideoSegment[] = [];
  const step = totalSeconds / count;
  for (let i = 0; i < count; i++) {
    segments.push({
      id: `seg_gen_${i}`,
      project_id: "proj_demo_001",
      start: i * step,
      end: (i + 1) * step,
      pace_score: Math.random() * 0.5 + 0.3,
      attention_risk: Math.random(),
      emotion_score: Math.floor(Math.random() * 40 + 50),
    });
  }
  return segments;
}

// ---------- Mock Session (gaze + emotion) data ----------

export const MOCK_SESSION_SUMMARY = {
  session_id: "session_mock_001",
  project_id: "proj_demo_001",
  duration_seconds: 180,
  total_frames: 180,
  valid_frames: 162,
  face_detection_rate: 0.9,
  avg_emotions: {
    angry: 0.02,
    disgust: 0.01,
    fear: 0.03,
    happy: 0.71,
    sad: 0.05,
    surprise: 0.08,
    neutral: 0.10,
  },
  dominant_emotion: "happy",
  emotion_peaks: [
    { emotion: "happy", timestamp: 45000, value: 0.89 },
    { emotion: "surprise", timestamp: 120000, value: 0.72 },
    { emotion: "happy", timestamp: 150000, value: 0.81 },
  ],
  focus_regions: [
    { x: 0.5, y: 0.4, weight: 0.72 },
    { x: 0.25, y: 0.3, weight: 0.18 },
    { x: 0.75, y: 0.6, weight: 0.10 },
  ],
  avg_gaze_x: 0.48,
  avg_gaze_y: 0.38,
};

// Aggregated mock for demo — wraps MOCK_SESSION_SUMMARY in the new shape
export const MOCK_SESSION_AGGREGATED = {
  session_count: 2,
  total_frames: 360,
  valid_frames: 320,
  face_detection_rate: 0.89,
  duration_seconds: 180,
  avg_emotions: {
    angry: 0.02,
    disgust: 0.01,
    fear: 0.03,
    happy: 0.72,
    sad: 0.05,
    surprise: 0.09,
    neutral: 0.08,
  },
  dominant_emotion: "happy",
  emotion_peaks: [
    { emotion: "happy", timestamp: 45000, value: 0.89 },
    { emotion: "surprise", timestamp: 120000, value: 0.72 },
    { emotion: "happy", timestamp: 150000, value: 0.81 },
  ],
  focus_regions: [
    { x: 0.5, y: 0.4, weight: 0.72 },
    { x: 0.25, y: 0.3, weight: 0.18 },
    { x: 0.75, y: 0.6, weight: 0.10 },
  ],
  avg_gaze_x: 0.48,
  avg_gaze_y: 0.38,
  sessions: [MOCK_SESSION_SUMMARY],
};

// Generate realistic mock gaze+emotion frames for the demo
export function generateMockSessionFrames(durationMs: number = 180000): Array<{
  timestamp: number;
  gazeX: number;
  gazeY: number;
  emotions: Record<string, number>;
  dominantEmotion: EmotionType;
  faceDetected: boolean;
}> {
  const frames: Array<{
    timestamp: number;
    gazeX: number;
    gazeY: number;
    emotions: Record<string, number>;
    dominantEmotion: EmotionType;
    faceDetected: boolean;
  }> = [];

  const emotions = ["angry", "disgust", "fear", "happy", "sad", "surprise", "neutral"];

  for (let t = 0; t < durationMs; t += 1000) {
    const phase = t / durationMs;
    let happy = 0, neutral = 0;
    if (phase < 0.1) {
      happy = 0.3 + Math.random() * 0.2;
      neutral = 0.5 - phase * 2;
    } else if (phase < 0.4) {
      happy = 0.4 + Math.random() * 0.3;
      neutral = 0.3;
    } else if (phase < 0.7) {
      happy = 0.6 + Math.random() * 0.25;
      neutral = 0.15;
    } else {
      happy = 0.7 + Math.random() * 0.2;
      neutral = 0.1;
    }

    const other = (1 - happy - neutral) / 5;
    const emo = {
      angry: other * (0.5 + Math.random()),
      disgust: other * (0.3 + Math.random() * 0.5),
      fear: other * (0.2 + Math.random() * 0.3),
      happy,
      sad: other * (0.5 + Math.random()),
      surprise: other * (0.4 + Math.random()),
      neutral: Math.max(0, neutral),
    };

    const dominant = emotions.reduce((a, b) => ((emo as Record<string, number>)[a] > (emo as Record<string, number>)[b] ? a : b));

    frames.push({
      timestamp: t,
      gazeX: 0.4 + Math.sin(phase * Math.PI * 3) * 0.15 + Math.random() * 0.1,
      gazeY: 0.35 + Math.cos(phase * Math.PI * 2) * 0.1 + Math.random() * 0.08,
      emotions: emo,
      dominantEmotion: dominant as EmotionType,
      faceDetected: Math.random() > 0.05,
    });
  }

  return frames;
}

export const MOCK_GAZE_FRAMES = generateMockSessionFrames();
