// ============================================================
// Emotion Puppet - 统一类型定义
// ============================================================

// ---------- 枚举类型 ----------

export type Platform = "douyin" | "xiaohongshu" | "bilibili" | "youtube" | "tiktok";

export type VideoType = "knowledge" | "vlog" | "product" | "story" | "funny" | "emotion" | "ad";

export type TargetAudience = "路人观众" | "粉丝观众" | "目标观众" | "学生观众" | "消费者观众" | "专业观众";

export type TargetEmotion =
  | "好奇"
  | "惊讶"
  | "共鸣"
  | "治愈"
  | "紧张"
  | "信任"
  | "购买欲"
  | "评论欲";

export type ProblemType =
  | "weak_hook"
  | "expectation_mismatch"
  | "slow_pacing"
  | "information_overload"
  | "confusing_context"
  | "emotion_flattening"
  | "late_conflict"
  | "weak_transition"
  | "weak_ending"
  | "missing_cta"
  | "comment_risk";

export type EditActionType =
  | "move_clip_forward"
  | "cut_redundant_explanation"
  | "add_subtitle"
  | "rewrite_opening_line"
  | "change_music"
  | "increase_cut_frequency"
  | "add_context"
  | "strengthen_conflict"
  | "rewrite_title"
  | "change_cover"
  | "add_comment_prompt";

export type ViewerEventType =
  | "want_to_continue"
  | "want_to_skip"
  | "bored"
  | "confused"
  | "touched"
  | "want_to_comment"
  | "want_to_save"
  | "want_to_share";

export type Priority = "high" | "medium" | "low";

export type DropoffRisk = "low" | "medium" | "high";

export type ProjectStatus = "created" | "uploaded" | "analyzing" | "done" | "error";

export type AudiencePersona = "路人观众" | "粉丝观众" | "目标观众";

// ---------- 接口定义 ----------

export interface Project {
  id: string;
  title: string;
  video_url?: string;
  cover_url?: string;
  platform: Platform;
  video_type: VideoType;
  target_audience: TargetAudience;
  target_emotion: TargetEmotion;
  status: ProjectStatus;
  overall_score?: number;
  hook_score?: number;
  emotion_achievement?: number;
  created_at: string;
  updated_at: string;
}

export interface VideoSegment {
  id: string;
  project_id: string;
  start: number;       // 秒
  end: number;         // 秒
  keyframe_url?: string;
  transcript?: string;
  visual_summary?: string;
  audio_summary?: string;
  pace_score?: number;
  attention_risk?: number;  // 0-1，0=安全，1=高风险
  emotion_score?: number;   // 0-100
  problem_type?: ProblemType;
  viewer_events?: ViewerFeedbackEvent[];
}

export interface ViewerFeedbackEvent {
  id: string;
  project_id: string;
  viewer_id: string;
  timestamp: number;        // 秒
  event_type: ViewerEventType;
  comment?: string;
  created_at: string;
}

export interface DiagnosisItem {
  id: string;
  project_id: string;
  start: number;            // 秒
  end: number;               // 秒
  problem_type: ProblemType;
  evidence: string[];
  diagnosis: string;
  edit_action: string;
  priority: Priority;
  confidence: number;        // 0-1
}

export interface DiagnosisReport {
  overall_summary: string;
  overall_score: number;         // 0-100
  hook_score: number;            // 0-100
  emotion_achievement: number;   // 0-100
  dropoff_risk: DropoffRisk;
  expectation_match: "high" | "medium" | "low";
  title_promise: string;
  cover_promise: string;
  opening_delivery: string;
  top_issues: TopIssue[];
  prescription_cards: DiagnosisItem[];
  virtual_audience_comment: string;
  segments: VideoSegment[];
}

export interface TopIssue {
  time_range: string;       // "0:08-0:15"
  problem_type: string;
  diagnosis: string;
  edit_action: string;
  priority: Priority;
}

export interface ViewerTestSession {
  project_id: string;
  test_token: string;
  test_url: string;
  created_at: string;
  feedback_count: number;
}

export interface EndSurveyAnswer {
  question_id: string;
  question: string;
  answer: string;
}

export interface ViewerTestSubmission {
  project_id: string;
  viewer_id: string;
  events: ViewerFeedbackEvent[];
  survey_answers: EndSurveyAnswer[];
  submitted_at: string;
}

// ---------- 工具函数 ----------

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function getProblemTypeLabel(type: ProblemType): string {
  const labels: Record<ProblemType, string> = {
    weak_hook: "开头钩子弱",
    expectation_mismatch: "期待不一致",
    slow_pacing: "节奏过慢",
    information_overload: "信息过载",
    confusing_context: "语境困惑",
    emotion_flattening: "情绪平淡",
    late_conflict: "冲突出现太晚",
    weak_transition: "过渡不自然",
    weak_ending: "结尾弱",
    missing_cta: "缺少行动号召",
    comment_risk: "评论风险",
  };
  return labels[type] || type;
}

export function getPriorityColor(priority: Priority): string {
  const colors: Record<Priority, string> = {
    high: "#F25C54",
    medium: "#F0A040",
    low: "#5BC8C8",
  };
  return colors[priority] || "#94a3b8";
}

export function getDropoffRiskLabel(risk: DropoffRisk): string {
  const labels: Record<DropoffRisk, string> = {
    low: "低风险",
    medium: "中等风险",
    high: "高风险",
  };
  return labels[risk] || risk;
}
