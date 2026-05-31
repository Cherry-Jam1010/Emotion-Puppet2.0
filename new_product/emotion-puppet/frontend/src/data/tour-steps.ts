import type { TourStep } from "../components/layout/TourGuide";

export const HOMEPAGE_TOUR_STEPS: TourStep[] = [
  {
    id: "step-1",
    title: "欢迎使用 Emotion Puppet",
    description: "这是一个专为短视频创作者设计的情绪留存诊断工具。上传你的视频，系统会帮你分析观众的观看体验。",
    position: "center",
    icon: "🎭",
  },
  {
    id: "step-2",
    title: "设定目标情绪",
    description: "先选择你想让观众感受到什么情绪。不同的情绪目标会生成不同的诊断标准哦。",
    position: "bottom",
    icon: "🎯",
  },
  {
    id: "step-3",
    title: "上传你的视频",
    description: "点击「开始诊断」，填写视频信息并上传视频。支持 MP4、MOV 等常见格式。",
    position: "center",
    icon: "📤",
  },
  {
    id: "step-4",
    title: "查看诊断结果",
    description: "系统会生成情绪留存地图、剪辑处方卡和虚拟观众反馈，帮助你找到视频中的问题。",
    position: "center",
    icon: "🔍",
  },
  {
    id: "step-5",
    title: "获取观众测试链接",
    description: "生成测试链接发给真实观众，收集他们的实时反馈，让诊断更准确。",
    position: "center",
    icon: "🔗",
  },
];

export const RESULT_TOUR_STEPS: TourStep[] = [
  {
    id: "result-1",
    title: "综合评分卡片",
    description: "这里展示了视频的整体评分。综合评分由钩子强度、情绪达成度等多个维度综合计算得出。",
    targetSelector: ".score-cards-container",
    icon: "📊",
  },
  {
    id: "result-2",
    title: "视频播放器",
    description: "点击时间轴上的任意位置，视频会跳转到对应时间点，方便你查看具体问题段落。",
    targetSelector: ".video-panel",
    icon: "🎬",
  },
  {
    id: "result-3",
    title: "情绪留存地图",
    description: "可视化展示观众在哪些时间点可能流失。颜色越红风险越高，点击可跳转查看。",
    targetSelector: ".timeline-container",
    icon: "🗺️",
  },
  {
    id: "result-4",
    title: "剪辑处方卡",
    description: "每张卡片对应一个需要修改的时间段，按优先级排序。包含问题诊断和具体修改动作。",
    targetSelector: ".prescriptions-intro",
    icon: "📋",
  },
  {
    id: "result-5",
    title: "虚拟观众反馈",
    description: "模拟三类观众的真实感受，帮助你从不同视角理解视频的优缺点。",
    targetSelector: ".virtual-audience-panel",
    icon: "👥",
  },
];

export const TOUR_STORAGE_KEY = "emotion_puppet_tour_dismissed";
