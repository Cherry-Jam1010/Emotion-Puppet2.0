const PRACTICE_FACE_API_MODEL_URL = "./face-api-models";

const SAMPLE_VIDEO_LINK = "https://www.pexels.com/video/people-smiling-and-laughing-9305950/";
const FLOATING_CAMERA_STORAGE_KEY = "seed_eeg_floating_camera_layout_v1";
const EMOTION_COLORS = {
  Anger: "#ff6b6b",
  Disgust: "#94a3b8",
  Fear: "#f97316",
  Happy: "#facc15",
  Neutral: "#7ddfc7",
  Sad: "#60a5fa",
  Surprise: "#fb7185",
};

const practiceState = {
  apiBase: "http://127.0.0.1:8000",
  lastReportMarkdown: "",
  lastResponse: null,
  videoTracking: {
    active: false,
    samples: [],
    lastRecordedSecond: null,
  },
  selection: {
    start: 0,
    end: 0,
    ready: false,
  },
  selectionPlayback: {
    active: false,
    finishing: false,
    endTime: 0,
    emotion: null,
    monitorHandle: null,
  },
  floatingCamera: {
    minimized: false,
    dragging: false,
    pointerOffsetX: 0,
    pointerOffsetY: 0,
  },
  camera: {
    stream: null,
    detecting: false,
    modelReady: false,
    lastEmotion: null,
    lastConfidence: 0,
    lastExpressions: [],
    loopHandle: null,
    lastTick: 0,
  },
};

const practiceEmotionNames = {
  Anger: "愤怒",
  Disgust: "厌恶",
  Fear: "恐惧",
  Happy: "快乐",
  Neutral: "平静",
  Sad: "悲伤",
  Surprise: "惊讶",
  angry: "愤怒",
  disgusted: "厌恶",
  fearful: "恐惧",
  happy: "快乐",
  neutral: "平静",
  sad: "悲伤",
  surprised: "惊讶",
};

const practiceFaceMap = {
  angry: "Anger",
  disgusted: "Disgust",
  fearful: "Fear",
  happy: "Happy",
  neutral: "Neutral",
  sad: "Sad",
  surprised: "Surprise",
};

const presetConfigs = {
  happy: {
    targetEmotion: "Happy",
    segmentName: "喜剧片段 A-01",
    expectedMoment: "00:42-00:58 包袱揭示",
    creativeGoal: "希望观众在主角做出夸张反应后，明显进入快乐和放松状态。",
    keyAoiHitRate: "0.32",
    cutRecoveryMs: "620",
    nextAction: "先看主角反应镜头是否被观众及时看见，再判断快乐是否被成功激发。",
  },
  surprise: {
    targetEmotion: "Surprise",
    segmentName: "反转片段 B-02",
    expectedMoment: "00:19 突然反转",
    creativeGoal: "希望观众在反转揭示瞬间被点亮，产生明显的惊讶反应。",
    keyAoiHitRate: "0.46",
    cutRecoveryMs: "280",
    nextAction: "重点看反转前后的剪辑节奏是否太快，导致观众还没来得及捕捉关键线索。",
  },
  calm: {
    targetEmotion: "Neutral",
    segmentName: "治愈片段 C-03",
    expectedMoment: "01:10-01:35 安静陪伴",
    creativeGoal: "希望观众逐渐放松下来，进入平静而稳定的观看状态。",
    keyAoiHitRate: "0.55",
    cutRecoveryMs: "240",
    nextAction: "先观察镜头切换是否打断了陪伴感，再看观众是否真的进入平静状态。",
  },
};

const dom = {
  apiBaseInput: document.getElementById("apiBaseInput"),
  subjectIdInput: document.getElementById("subjectIdInput"),
  trialIdInput: document.getElementById("trialIdInput"),
  strideInput: document.getElementById("strideInput"),
  targetEmotionSelect: document.getElementById("targetEmotionSelect"),
  segmentNameInput: document.getElementById("segmentNameInput"),
  expectedMomentInput: document.getElementById("expectedMomentInput"),
  creativeGoalInput: document.getElementById("creativeGoalInput"),
  keyAoiHitRateInput: document.getElementById("keyAoiHitRateInput"),
  cutRecoveryMsInput: document.getElementById("cutRecoveryMsInput"),
  practiceForm: document.getElementById("practiceForm"),
  practiceRunBtn: document.getElementById("practiceRunBtn"),
  practiceAnalyzeBtn: document.getElementById("practiceAnalyzeBtn"),
  refreshProvidersBtn: document.getElementById("refreshProvidersBtn"),
  practiceVideoInput: document.getElementById("practiceVideoInput"),
  practiceVideoPlayer: document.getElementById("practiceVideoPlayer"),
  practiceVideoEmpty: document.getElementById("practiceVideoEmpty"),
  practiceVideoNote: document.getElementById("practiceVideoNote"),
  videoTrackingHint: document.getElementById("videoTrackingHint"),
  emotionTimeline: document.getElementById("emotionTimeline"),
  emotionSelectionBox: document.getElementById("emotionSelectionBox"),
  emotionTimelineStatusText: document.getElementById("emotionTimelineStatusText"),
  timelineStartLabel: document.getElementById("timelineStartLabel"),
  timelineEndLabel: document.getElementById("timelineEndLabel"),
  timelineSelectionLabel: document.getElementById("timelineSelectionLabel"),
  selectionStartRange: document.getElementById("selectionStartRange"),
  selectionEndRange: document.getElementById("selectionEndRange"),
  playSelectionBtn: document.getElementById("playSelectionBtn"),
  selectionPlaybackStatusText: document.getElementById("selectionPlaybackStatusText"),
  rangeSelectionHint: document.getElementById("rangeSelectionHint"),
  clearVideoBtn: document.getElementById("clearVideoBtn"),
  sampleVideoLink: document.getElementById("sampleVideoLink"),
  presetHappyBtn: document.getElementById("presetHappyBtn"),
  presetSurpriseBtn: document.getElementById("presetSurpriseBtn"),
  presetCalmBtn: document.getElementById("presetCalmBtn"),
  practiceActionHint: document.getElementById("practiceActionHint"),
  dominantEmotion: document.getElementById("dominantEmotion"),
  targetMatchValue: document.getElementById("targetMatchValue"),
  cameraEmotionText: document.getElementById("cameraEmotionText"),
  cameraEmotionFloatingText: document.getElementById("cameraEmotionFloatingText"),
  cameraConfidenceText: document.getElementById("cameraConfidenceText"),
  cameraAlignmentText: document.getElementById("cameraAlignmentText"),
  cameraProbabilityList: document.getElementById("cameraProbabilityList"),
  diagnosisStatusText: document.getElementById("diagnosisStatusText"),
  primaryIssueText: document.getElementById("primaryIssueText"),
  nextActionText: document.getElementById("nextActionText"),
  eegRoleText: document.getElementById("eegRoleText"),
  cameraRoleText: document.getElementById("cameraRoleText"),
  integratedConclusionText: document.getElementById("integratedConclusionText"),
  cameraTrackingStatusText: document.getElementById("cameraTrackingStatusText"),
  cameraTimelineList: document.getElementById("cameraTimelineList"),
  emotionReplaySummaryText: document.getElementById("emotionReplaySummaryText"),
  emotionReplayList: document.getElementById("emotionReplayList"),
  selectedRangeSuggestionText: document.getElementById("selectedRangeSuggestionText"),
  editSuggestionList: document.getElementById("editSuggestionList"),
  comprehensiveSuggestionText: document.getElementById("comprehensiveSuggestionText"),
  reportMarkdown: document.getElementById("reportMarkdown"),
  copyReportBtn: document.getElementById("copyReportBtn"),
  practiceDirectorText: document.getElementById("practiceDirectorText"),
  practiceAvatarModeText: document.getElementById("practiceAvatarModeText"),
  avatarEmotionChip: document.getElementById("avatarEmotionChip"),
  audienceSimulationText: document.getElementById("audienceSimulationText"),
  selectedWindowText: document.getElementById("selectedWindowText"),
  floatingCamera: document.getElementById("floatingCamera"),
  floatingCameraHead: document.getElementById("floatingCameraHead"),
  toggleCameraFloatBtn: document.getElementById("toggleCameraFloatBtn"),
  cameraVideo: document.getElementById("cameraVideo"),
  cameraStatusText: document.getElementById("cameraStatusText"),
  startCameraBtn: document.getElementById("startCameraBtn"),
  stopCameraBtn: document.getElementById("stopCameraBtn"),
  avatarStage: document.getElementById("avatarStage"),
};

function translateEmotion(name) {
  return practiceEmotionNames[name] || name || "未知";
}

function apiUrl(path) {
  return `${practiceState.apiBase.replace(/\/$/, "")}${path}`;
}

function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "-";
  }
  return Number(value).toFixed(2);
}

function renderProbabilities(items = [], container = dom.cameraProbabilityList) {
  if (!container) {
    return;
  }
  container.innerHTML = "";
  if (!items.length) {
    const row = document.createElement("div");
    row.className = "probability-item";
    row.innerHTML = `
      <strong>等待中</strong>
      <div class="probability-track">
        <div class="probability-fill" style="width:8%"></div>
      </div>
      <span>0%</span>
    `;
    container.appendChild(row);
    return;
  }

  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "probability-item";
    row.innerHTML = `
      <strong>${translateEmotion(item.emotion)}</strong>
      <div class="probability-track">
        <div class="probability-fill" style="width:${Math.max(2, item.probability * 100)}%"></div>
      </div>
      <span>${Math.round(item.probability * 100)}%</span>
    `;
    container.appendChild(row);
  });
}

function showDirectorText(text) {
  dom.practiceDirectorText.textContent = text;
}

function setNextAction(text) {
  dom.nextActionText.textContent = text;
}

function renderList(container, items, emptyText) {
  if (!container) {
    return;
  }
  container.innerHTML = "";
  if (!items || items.length === 0) {
    const li = document.createElement("li");
    li.textContent = emptyText;
    container.appendChild(li);
    return;
  }
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    container.appendChild(li);
  });
}

function setVideoPlaceholder(visible) {
  dom.practiceVideoEmpty.style.display = visible ? "grid" : "none";
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function saveFloatingCameraLayout() {
  if (!dom.floatingCamera || typeof window.localStorage === "undefined") {
    return;
  }
  const layout = {
    left: dom.floatingCamera.style.left || "",
    top: dom.floatingCamera.style.top || "",
    right: dom.floatingCamera.style.right || "",
    bottom: dom.floatingCamera.style.bottom || "",
    minimized: practiceState.floatingCamera.minimized,
  };
  window.localStorage.setItem(FLOATING_CAMERA_STORAGE_KEY, JSON.stringify(layout));
}

function applyFloatingCameraMinimized(minimized) {
  practiceState.floatingCamera.minimized = minimized;
  dom.floatingCamera.classList.toggle("is-minimized", minimized);
  dom.toggleCameraFloatBtn.textContent = minimized ? "展开" : "缩小";
  saveFloatingCameraLayout();
}

function restoreFloatingCameraLayout() {
  if (!dom.floatingCamera || typeof window.localStorage === "undefined") {
    return;
  }
  const raw = window.localStorage.getItem(FLOATING_CAMERA_STORAGE_KEY);
  if (!raw) {
    return;
  }
  try {
    const layout = JSON.parse(raw);
    dom.floatingCamera.style.left = layout.left || "";
    dom.floatingCamera.style.top = layout.top || "";
    dom.floatingCamera.style.right = layout.right || "";
    dom.floatingCamera.style.bottom = layout.bottom || "";
    applyFloatingCameraMinimized(Boolean(layout.minimized));
  } catch (error) {
    window.localStorage.removeItem(FLOATING_CAMERA_STORAGE_KEY);
  }
}

function beginFloatingCameraDrag(event) {
  if (!dom.floatingCamera || event.target.closest("button")) {
    return;
  }
  const rect = dom.floatingCamera.getBoundingClientRect();
  practiceState.floatingCamera.dragging = true;
  practiceState.floatingCamera.pointerOffsetX = event.clientX - rect.left;
  practiceState.floatingCamera.pointerOffsetY = event.clientY - rect.top;
  dom.floatingCamera.classList.add("is-dragging");
}

function updateFloatingCameraDrag(event) {
  if (!practiceState.floatingCamera.dragging || !dom.floatingCamera) {
    return;
  }
  const width = dom.floatingCamera.offsetWidth;
  const height = dom.floatingCamera.offsetHeight;
  const nextLeft = clamp(
    event.clientX - practiceState.floatingCamera.pointerOffsetX,
    8,
    window.innerWidth - width - 8
  );
  const nextTop = clamp(
    event.clientY - practiceState.floatingCamera.pointerOffsetY,
    8,
    window.innerHeight - height - 8
  );
  dom.floatingCamera.style.left = `${nextLeft}px`;
  dom.floatingCamera.style.top = `${nextTop}px`;
  dom.floatingCamera.style.right = "auto";
  dom.floatingCamera.style.bottom = "auto";
}

function endFloatingCameraDrag() {
  if (!practiceState.floatingCamera.dragging || !dom.floatingCamera) {
    return;
  }
  practiceState.floatingCamera.dragging = false;
  dom.floatingCamera.classList.remove("is-dragging");
  saveFloatingCameraLayout();
}

function updateAvatarExpression(emotion, options = {}) {
  if ((practiceState.selectionPlayback.active || practiceState.selectionPlayback.finishing) && !options.force) {
    return;
  }
  const map = {
    Anger: "angry",
    Disgust: "disgust",
    Fear: "fear",
    Happy: "smile",
    Neutral: "neutral",
    Sad: "sad",
    Surprise: "surprised",
  };
  const expression = map[emotion] || "neutral";
  if (dom.avatarEmotionChip) {
    dom.avatarEmotionChip.textContent = emotion ? translateEmotion(emotion) : "待分析";
  }
  dom.avatarStage.dataset.expression = expression;
  if (typeof window.applyLive2DExpression === "function") {
    window.applyLive2DExpression(expression);
  }
}

function parseOptionalNumber(input) {
  const raw = input.value.trim();
  if (!raw) {
    return null;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds || 0));
  const minutes = Math.floor(seconds / 60);
  const remain = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remain).padStart(2, "0")}`;
}

function getVideoDuration() {
  const duration = Number(dom.practiceVideoPlayer?.duration || 0);
  return Number.isFinite(duration) && duration > 0 ? duration : 0;
}

function initializeSelection(start = 0, end = 0) {
  const duration = getVideoDuration();
  if (!duration) {
    practiceState.selection.start = 0;
    practiceState.selection.end = 0;
    practiceState.selection.ready = false;
    return;
  }

  const safeStart = clamp(start, 0, duration);
  const safeEnd = clamp(end || duration, safeStart + 0.1, duration);
  practiceState.selection.start = safeStart;
  practiceState.selection.end = safeEnd;
  practiceState.selection.ready = true;
}

function syncSelectionInputs() {
  const duration = getVideoDuration();
  const maxValue = duration ? duration.toFixed(1) : "0";
  dom.selectionStartRange.max = maxValue;
  dom.selectionEndRange.max = maxValue;
  dom.selectionStartRange.value = practiceState.selection.start.toFixed(1);
  dom.selectionEndRange.value = practiceState.selection.end.toFixed(1);
  dom.timelineStartLabel.textContent = "00:00";
  dom.timelineEndLabel.textContent = duration ? formatClock(duration) : "00:00";
}

function getSelectedRangeSamples() {
  if (!practiceState.selection.ready) {
    return [];
  }
  return practiceState.videoTracking.samples.filter((sample) => (
    sample.time >= practiceState.selection.start && sample.time <= practiceState.selection.end
  ));
}

function summarizeSelectedRange() {
  const samples = getSelectedRangeSamples();
  if (!samples.length) {
    return {
      hasData: false,
      start: practiceState.selection.start,
      end: practiceState.selection.end,
    };
  }

  const counts = new Map();
  let totalConfidence = 0;
  let changes = 0;
  let previousEmotion = null;

  samples.forEach((sample) => {
    counts.set(sample.emotion, (counts.get(sample.emotion) || 0) + 1);
    totalConfidence += Number(sample.confidence || 0);
    if (previousEmotion && previousEmotion !== sample.emotion) {
      changes += 1;
    }
    previousEmotion = sample.emotion;
  });

  const dominantEntry = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0] || [];
  return {
    hasData: true,
    start: practiceState.selection.start,
    end: practiceState.selection.end,
    duration: practiceState.selection.end - practiceState.selection.start,
    dominantEmotion: dominantEntry[0] || null,
    averageConfidence: totalConfidence / samples.length,
    volatility: changes,
    sampleCount: samples.length,
  };
}

function getSelectedRangeSimulation() {
  const summary = summarizeSelectedRange();
  const simulation = simulateAudienceEmotion(summary);
  return { summary, simulation };
}

function refreshSelectionPlaybackUi() {
  if (!dom.playSelectionBtn || !dom.selectionPlaybackStatusText) {
    return;
  }

  const hasVideo = Boolean(dom.practiceVideoPlayer?.src);
  const canPlayWindow = hasVideo && practiceState.selection.ready && getVideoDuration() > 0;

  if (practiceState.selectionPlayback.active || practiceState.selectionPlayback.finishing) {
    dom.playSelectionBtn.disabled = true;
    dom.playSelectionBtn.textContent = "正在回放时间窗";
    return;
  }

  dom.playSelectionBtn.disabled = !canPlayWindow;
  dom.playSelectionBtn.textContent = "播放当前时间窗";
}

function renderEmotionTimeline() {
  const timeline = dom.emotionTimeline;
  if (!timeline) {
    return;
  }

  const existingBars = Array.from(timeline.querySelectorAll(".emotion-timeline-bar, .emotion-timeline-placeholder"));
  existingBars.forEach((node) => node.remove());

  const samples = practiceState.videoTracking.samples;
  const duration = getVideoDuration();

  if (!duration || !samples.length) {
    const placeholder = document.createElement("div");
    placeholder.className = "emotion-timeline-placeholder";
    placeholder.textContent = "播放视频后，这里会实时长出一条以时间为轴的情绪变化图。";
    timeline.appendChild(placeholder);
    renderSelectionOverlay();
    return;
  }

  samples.forEach((sample) => {
    const bar = document.createElement("div");
    const width = Math.max((1 / duration) * 100, 0.8);
    const left = (sample.time / duration) * 100;
    const height = 28 + Math.round((Number(sample.confidence || 0.4)) * 68);
    bar.className = "emotion-timeline-bar";
    bar.style.left = `${Math.min(left, 99.2)}%`;
    bar.style.width = `${width}%`;
    bar.style.height = `${height}px`;
    bar.style.background = EMOTION_COLORS[sample.emotion] || "#7ddfc7";
    bar.title = `${formatClock(sample.time)} ${translateEmotion(sample.emotion)}`;
    timeline.appendChild(bar);
  });

  renderSelectionOverlay();
}

function renderSelectionOverlay() {
  const duration = getVideoDuration();
  if (!duration || !practiceState.selection.ready) {
    dom.emotionSelectionBox.style.left = "0";
    dom.emotionSelectionBox.style.width = "0";
    dom.timelineSelectionLabel.textContent = "当前时间框：--";
    dom.selectedWindowText.textContent = "当前时间框：--";
    return;
  }

  const left = (practiceState.selection.start / duration) * 100;
  const width = ((practiceState.selection.end - practiceState.selection.start) / duration) * 100;
  dom.emotionSelectionBox.style.left = `${left}%`;
  dom.emotionSelectionBox.style.width = `${Math.max(width, 1)}%`;
  const label = `${formatClock(practiceState.selection.start)} - ${formatClock(practiceState.selection.end)}`;
  dom.timelineSelectionLabel.textContent = `当前时间框：${label}`;
  dom.selectedWindowText.textContent = `当前时间框：${label}`;
}

function chooseDefaultSelection(segments) {
  const duration = getVideoDuration();
  if (!duration) {
    return { start: 0, end: 0 };
  }

  const target = dom.targetEmotionSelect.value;
  const mismatch = segments.find((segment) => segment.emotion !== target);
  if (mismatch) {
    return {
      start: Math.max(0, mismatch.start - 0.5),
      end: Math.min(duration, mismatch.end + 0.5),
    };
  }

  const longest = [...segments].sort((a, b) => (b.end - b.start) - (a.end - a.start))[0];
  if (longest) {
    return { start: longest.start, end: longest.end };
  }

  return { start: 0, end: Math.min(duration, 5) };
}

function resetVideoTracking() {
  if (dom.avatarEmotionChip) {
    dom.avatarEmotionChip.textContent = "待分析";
  }
  stopSelectionPlayback({
    reasonText: "等待你选定时间窗后再回放，虚拟人会在回放时进入融合模拟状态。",
  });
  practiceState.videoTracking.active = false;
  practiceState.videoTracking.samples = [];
  practiceState.videoTracking.lastRecordedSecond = null;
  practiceState.selection.ready = false;
  practiceState.selection.start = 0;
  practiceState.selection.end = 0;
  dom.cameraTrackingStatusText.textContent = "等待开始播放视频";
  dom.emotionReplaySummaryText.textContent = "播放结束后自动生成";
  dom.emotionTimelineStatusText.textContent = "等待播放视频";
  dom.rangeSelectionHint.textContent = "播放结束后，你可以直接调整这个时间框的长度，只针对框内视频生成建议。";
  dom.selectedRangeSuggestionText.textContent = "播放结束后，先拉出一个时间框，这里会只针对框内视频给建议。";
  dom.comprehensiveSuggestionText.textContent = "这里会把 EEG 的整体判断、你当前时间框内的情绪变化和虚拟人的局部观众模拟合并成一段完整建议。";
  renderList(dom.cameraTimelineList, [], "播放视频后，这里会按时间列出你观看过程中的主要情绪变化。");
  renderReplaySegments([]);
  renderList(dom.editSuggestionList, [], "等待播放结束后生成建议。");
  initializeSelection(0, 0);
  syncSelectionInputs();
  renderEmotionTimeline();
  renderSelectionOverlay();
  updateSelectedRangeOutputs();
  refreshSelectionPlaybackUi();
}

function summarizeVideoTracking() {
  const samples = practiceState.videoTracking.samples;
  if (!samples.length) {
    return {
      targetRatio: null,
      dominantEmotion: null,
      summaryText: "还没有摄像头时间证据。",
      timeline: [],
    };
  }

  const counts = new Map();
  let targetHits = 0;
  const timeline = [];
  let previousEmotion = null;

  samples.forEach((sample) => {
    counts.set(sample.emotion, (counts.get(sample.emotion) || 0) + 1);
    if (sample.emotion === dom.targetEmotionSelect.value) {
      targetHits += 1;
    }
    if (sample.emotion !== previousEmotion) {
      timeline.push(`${formatClock(sample.time)} 观众更偏向 ${translateEmotion(sample.emotion)}`);
      previousEmotion = sample.emotion;
    }
  });

  const dominantEntry = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0] || [];
  const dominantEmotion = dominantEntry[0] || null;
  const targetRatio = targetHits / samples.length;
  const summaryText = targetRatio >= 0.5
    ? "观看过程中，面部反馈大部分时间与目标情绪一致。"
    : `观看过程中，面部反馈更多偏向 ${translateEmotion(dominantEmotion)}，没有稳定停留在目标情绪。`;

  return {
    targetRatio,
    dominantEmotion,
    summaryText,
    timeline: timeline.slice(0, 6),
  };
}

function buildEmotionReplaySegments() {
  const samples = practiceState.videoTracking.samples;
  if (!samples.length) {
    return [];
  }

  const segments = [];
  let current = {
    emotion: samples[0].emotion,
    start: Math.max(0, samples[0].time),
    end: Math.max(0, samples[0].time + 1),
    samples: 1,
  };

  for (let index = 1; index < samples.length; index += 1) {
    const sample = samples[index];
    if (sample.emotion === current.emotion) {
      current.end = Math.max(current.end, sample.time + 1);
      current.samples += 1;
      continue;
    }

    segments.push(current);
    current = {
      emotion: sample.emotion,
      start: Math.max(0, sample.time),
      end: Math.max(0, sample.time + 1),
      samples: 1,
    };
  }

  segments.push(current);
  return segments;
}

function buildEditSuggestions(segments) {
  if (!segments.length) {
    return [];
  }

  const totalDuration = segments[segments.length - 1].end - segments[0].start;
  const suggestions = [];

  if (segments.length >= 4) {
    suggestions.push("情绪切换比较频繁，建议优先检查这些切换点附近的剪辑节奏和信息量。");
  }

  const shortestSegments = segments
    .filter((segment) => segment.end - segment.start <= 2.5)
    .slice(0, 3);
  shortestSegments.forEach((segment) => {
    suggestions.push(
      `优先回看 ${formatClock(segment.start)}-${formatClock(segment.end)}，这里的情绪停留很短，可能说明镜头信息没有被稳定接住。`
    );
  });

  const neutralSegment = segments.find(
    (segment) => segment.emotion === "Neutral" && totalDuration > 0 && (segment.end - segment.start) / totalDuration >= 0.35
  );
  if (neutralSegment) {
    suggestions.push(
      `在 ${formatClock(neutralSegment.start)}-${formatClock(neutralSegment.end)} 观众反应偏平，建议检查关键情节是否没有被看懂，或者刺激强度不够。`
    );
  }

  if (!suggestions.length) {
    suggestions.push("情绪变化相对平稳。优先回看情绪第一次明显变化的片段，确认它是不是你真正想保留的变化。");
  }

  return suggestions.slice(0, 5);
}

function buildSelectedRangeSuggestion(summary) {
  if (!summary.hasData) {
    return "这个时间框里还没有采到足够的情绪数据。你可以把时间框拉长一点，或者重新播放一次。";
  }

  const response = practiceState.lastResponse;
  const eegEmotion = response?.emotion?.dominant_emotion || null;
  const targetEmotion = dom.targetEmotionSelect.value;
  const sameAsTarget = summary.dominantEmotion === targetEmotion;
  const sameAsEeg = eegEmotion && summary.dominantEmotion === eegEmotion;

  if (summary.volatility >= 3) {
    return "这个时间框里的情绪切换很频繁，更像是观众注意力被打断了。优先检查这段的剪辑密度、镜头切换和信息拥挤度。";
  }

  if (!sameAsTarget && summary.dominantEmotion === "Neutral") {
    return "这个时间框里观众反应偏平，说明关键刺激没有真正立起来。优先检查笑点、反转点或情节提示是否太弱。";
  }

  if (!sameAsTarget) {
    return `这个时间框里观众更偏向 ${translateEmotion(summary.dominantEmotion)}，没有走到你预期的 ${translateEmotion(targetEmotion)}。建议回看这段的叙事引导和镜头指向。`;
  }

  if (sameAsTarget && sameAsEeg) {
    return "这个时间框里的局部观众情绪和整体 EEG 判断一致，说明这段大概率是有效片段，可以作为保留参考。";
  }

  return "这个时间框里的局部情绪是对的，但它还没有把整段 EEG 整体拉过去。建议检查这段前后铺垫是否不足，导致效果没有持续。";
}

function buildSelectedRangeAdviceList(summary) {
  if (!summary.hasData) {
    return ["把时间框稍微拉长一点，确保这段里至少包含几个有效情绪采样点。"];
  }

  const advice = [];
  if (summary.volatility >= 3) {
    advice.push("优先检查这个时间框内的切镜频率，情绪变化太碎通常说明镜头节奏在打断理解。");
  }
  if (summary.duration <= 2.5) {
    advice.push("这个时间框比较短，建议回看时连同前后 1 到 2 秒一起看，确认情绪变化是不是被铺垫出来的。");
  }
  if (summary.dominantEmotion === "Neutral") {
    advice.push("如果这段本来应该是强刺激点，但观众却偏平，优先检查信息是否没被看懂。");
  } else {
    advice.push(`重点检查为什么这段会把观众带到 ${translateEmotion(summary.dominantEmotion)}，看看是剧情、表演还是剪辑节奏在起作用。`);
  }
  return advice.slice(0, 3);
}

function simulateAudienceEmotion(summary) {
  const response = practiceState.lastResponse;
  const eegEmotion = response?.emotion?.dominant_emotion || null;

  if (!summary.hasData) {
    return {
      emotion: eegEmotion || "Neutral",
      text: "当前时间框里还没有足够的面部时间证据，虚拟人先按整体 EEG 状态做保守模拟。",
    };
  }

  if (!eegEmotion) {
    return {
      emotion: summary.dominantEmotion || "Neutral",
      text: `只看这个时间框，观众更像是 ${translateEmotion(summary.dominantEmotion)}。`,
    };
  }

  if (summary.dominantEmotion === eegEmotion) {
    return {
      emotion: summary.dominantEmotion,
      text: `这个时间框内的局部情绪和整体 EEG 一致，虚拟人现在模拟的是更稳定的 ${translateEmotion(summary.dominantEmotion)} 观众状态。`,
    };
  }

  return {
    emotion: summary.dominantEmotion,
    text: `这个时间框内观众局部更像是 ${translateEmotion(summary.dominantEmotion)}，但整段 EEG 更偏向 ${translateEmotion(eegEmotion)}。虚拟人现在优先模拟这个局部时段的即时感受。`,
  };
}

function buildComprehensiveSuggestion(summary, simulation) {
  const response = practiceState.lastResponse;
  const targetEmotion = translateEmotion(dom.targetEmotionSelect.value);
  const eegEmotion = response?.emotion?.dominant_emotion || null;
  const eegSuccess = Boolean(response?.target_evaluation?.success);
  const eegText = response
    ? `从 EEG 看，整段片段${eegSuccess ? "已经基本激发出" : "还没有稳定激发出"}目标情绪“${targetEmotion}”`
    : `当前还没有 EEG 整体判断，因此这条建议主要基于你选中的时间框和摄像头轨迹`;

  if (!summary.hasData) {
    return `${eegText}。但你当前时间框里还没有足够的局部面部证据，建议先把时间框稍微拉长，或者重新播放一次后再看这一段。`;
  }

  const localEmotion = translateEmotion(summary.dominantEmotion);
  const windowText = `${formatClock(summary.start)}-${formatClock(summary.end)}`;
  const volatilityText = summary.volatility >= 3 ? "情绪切换比较频繁" : "情绪相对集中";
  const eegAlignText = eegEmotion
    ? `整体 EEG 更偏向 ${translateEmotion(eegEmotion)}`
    : "目前没有 EEG 整体情绪标签";

  if (summary.dominantEmotion === "Neutral") {
    return `${eegText}。但在你框选的 ${windowText} 这段里，观众局部反应更偏平静，说明关键刺激没有在这一段真正立起来。结合摄像头轨迹看，这段 ${volatilityText}，更像是信息没有被及时理解，建议优先检查这段的剪辑节奏、镜头停留和叙事提示。`;
  }

  if (response && !eegSuccess && summary.dominantEmotion !== dom.targetEmotionSelect.value) {
    return `${eegText}，而且在你框选的 ${windowText} 这段里，观众局部更像是 ${localEmotion}，不是目标里的 ${targetEmotion}。这说明问题不只是整段效果偏弱，而是这段局部真的把观众带偏了。当前虚拟人模拟的是这个局部时段的 ${localEmotion} 观众状态，建议直接围绕这段重看表演重点、镜头指向和切镜位置。`;
  }

  if (response && eegSuccess && summary.dominantEmotion === dom.targetEmotionSelect.value) {
    return `${eegText}，并且在你框选的 ${windowText} 这段里，观众局部也稳定停留在 ${localEmotion}。这说明这段很可能是有效片段，可以优先保留，把它当作整支片子的情绪锚点。`;
  }

  return `${eegText}。在你框选的 ${windowText} 这段里，观众局部更像是 ${localEmotion}，而且 ${volatilityText}；${eegAlignText}。虚拟人当前按这个局部观众状态来模拟，便于你从“此时观众到底感到了什么”这个角度去改片子。建议优先回看这段前后 1 到 2 秒，确认局部情绪是怎么被带出来的。`;
}

function updateSelectedRangeOutputs() {
  const { summary, simulation } = getSelectedRangeSimulation();
  const suggestion = buildSelectedRangeSuggestion(summary);
  const adviceList = buildSelectedRangeAdviceList(summary);
  const comprehensive = buildComprehensiveSuggestion(summary, simulation);

  dom.selectedRangeSuggestionText.textContent = suggestion;
  dom.audienceSimulationText.textContent = simulation.text;
  dom.comprehensiveSuggestionText.textContent = comprehensive;
  renderList(dom.editSuggestionList, adviceList, "等待播放结束后生成建议。");
  updateAvatarExpression(simulation.emotion);

  if (summary.hasData) {
    showDirectorText(`当前时间框内，观众更像是 ${translateEmotion(simulation.emotion)}。你可以围绕这段做更局部的修改。`);
  } else {
    showDirectorText("先让这段时间框里积累足够的观看情绪数据，虚拟人才会更像这个局部时段里的真实观众。");
  }
}

function stopSelectionPlayback(options = {}) {
  const { reasonText = "", resetMode = true } = options;
  if (practiceState.selectionPlayback.monitorHandle) {
    cancelAnimationFrame(practiceState.selectionPlayback.monitorHandle);
    practiceState.selectionPlayback.monitorHandle = null;
  }
  practiceState.selectionPlayback.active = false;
  practiceState.selectionPlayback.finishing = false;
  practiceState.selectionPlayback.endTime = 0;
  practiceState.selectionPlayback.emotion = null;

  if (resetMode) {
    dom.practiceAvatarModeText.textContent = "虚拟导演模式";
  }
  if (reasonText) {
    dom.selectionPlaybackStatusText.textContent = reasonText;
  }
  refreshSelectionPlaybackUi();
}

function monitorSelectionPlayback() {
  const player = dom.practiceVideoPlayer;
  if (!practiceState.selectionPlayback.active || !player) {
    return;
  }

  if (practiceState.selectionPlayback.emotion) {
    updateAvatarExpression(practiceState.selectionPlayback.emotion, { force: true });
  }

  if (player.currentTime >= practiceState.selectionPlayback.endTime - 0.05) {
    practiceState.selectionPlayback.finishing = true;
    practiceState.selectionPlayback.active = false;
    player.pause();
    player.currentTime = Math.min(practiceState.selectionPlayback.endTime, getVideoDuration() || practiceState.selectionPlayback.endTime);
    return;
  }

  practiceState.selectionPlayback.monitorHandle = requestAnimationFrame(monitorSelectionPlayback);
}

async function playSelectedWindow() {
  const player = dom.practiceVideoPlayer;
  const duration = getVideoDuration();
  if (!player || !player.src || !duration || !practiceState.selection.ready) {
    dom.selectionPlaybackStatusText.textContent = "请先导入视频，并生成一个可用的时间窗。";
    refreshSelectionPlaybackUi();
    return;
  }

  const { summary, simulation } = getSelectedRangeSimulation();
  stopSelectionPlayback({ resetMode: false });

  practiceState.selectionPlayback.active = true;
  practiceState.selectionPlayback.finishing = false;
  practiceState.selectionPlayback.endTime = practiceState.selection.end;
  practiceState.selectionPlayback.emotion = simulation.emotion || "Neutral";

  dom.practiceAvatarModeText.textContent = "时间窗观众模拟";
  dom.selectionPlaybackStatusText.textContent = `正在回放 ${formatClock(practiceState.selection.start)}-${formatClock(practiceState.selection.end)}，虚拟人会按 EEG + 该时间窗情绪模拟观众状态。`;
  showDirectorText(
    summary.hasData
      ? `现在回放的是 ${formatClock(summary.start)}-${formatClock(summary.end)}。虚拟人会锁定为 ${translateEmotion(simulation.emotion)} 观众状态，方便你盯着这一段改片子。`
      : "当前时间窗内还没有足够的面部轨迹，虚拟人会先按现有 EEG 和时间窗情绪信息做保守模拟。"
  );
  updateAvatarExpression(practiceState.selectionPlayback.emotion, { force: true });
  refreshSelectionPlaybackUi();

  try {
    player.currentTime = practiceState.selection.start;
    await player.play();
    practiceState.selectionPlayback.monitorHandle = requestAnimationFrame(monitorSelectionPlayback);
  } catch (error) {
    stopSelectionPlayback({
      reasonText: `时间窗回放失败：${error.message}`,
    });
  }
}

function jumpToVideoTime(time) {
  if (!dom.practiceVideoPlayer || Number.isNaN(Number(time))) {
    return;
  }
  if (practiceState.selectionPlayback.active || practiceState.selectionPlayback.finishing) {
    stopSelectionPlayback({
      reasonText: "已退出时间窗回放，回到手动查看模式。",
    });
  }
  dom.practiceVideoPlayer.currentTime = Math.max(0, Number(time));
  dom.practiceVideoPlayer.pause();
}

function renderReplaySegments(segments) {
  if (!dom.emotionReplayList) {
    return;
  }
  dom.emotionReplayList.innerHTML = "";

  if (!segments.length) {
    const empty = document.createElement("p");
    empty.className = "practice-inline-note";
    empty.textContent = "视频播放结束后，这里会直接框出值得回看的情绪变化区间。";
    dom.emotionReplayList.appendChild(empty);
    return;
  }

  segments.forEach((segment) => {
    const item = document.createElement("div");
    item.className = "practice-replay-item";

    const info = document.createElement("div");
    info.innerHTML = `
      <strong>${formatClock(segment.start)} - ${formatClock(segment.end)} / ${translateEmotion(segment.emotion)}</strong>
      <p>这一段里观众更偏向 ${translateEmotion(segment.emotion)}，可以直接跳回去复看。</p>
    `;

    const button = document.createElement("button");
    button.className = "ghost-button small-button";
    button.type = "button";
    button.textContent = "跳转回看";
    button.addEventListener("click", () => jumpToVideoTime(segment.start));

    item.appendChild(info);
    item.appendChild(button);
    dom.emotionReplayList.appendChild(item);
  });
}

function finalizeVideoTrackingReview() {
  const segments = buildEmotionReplaySegments();

  if (!segments.length) {
    dom.emotionReplaySummaryText.textContent = "本次没有采集到有效情绪片段";
    renderReplaySegments([]);
    renderList(dom.editSuggestionList, [], "等待播放结束后生成建议。");
    dom.emotionTimelineStatusText.textContent = "本次没有生成有效时间轴";
    return;
  }

  const defaultSelection = chooseDefaultSelection(segments);
  initializeSelection(defaultSelection.start, defaultSelection.end);
  syncSelectionInputs();
  renderEmotionTimeline();
  renderSelectionOverlay();
  updateSelectedRangeOutputs();
  dom.emotionReplaySummaryText.textContent = `已生成 ${segments.length} 段情绪变化片段`;
  dom.emotionTimelineStatusText.textContent = "已完成记录，现在可以拖动时间框长度";
  dom.rangeSelectionHint.textContent = "拖动上面的两个滑块，改变时间框长度。系统会只针对这个框里的视频给建议，并让虚拟人模拟这段里的观众情感。";
  dom.selectionPlaybackStatusText.textContent = `你现在可以直接回放 ${formatClock(practiceState.selection.start)}-${formatClock(practiceState.selection.end)}，让虚拟人按这一段的融合情绪进入观众模拟。`;
  renderReplaySegments(segments);
  refreshSelectionPlaybackUi();
}

function updateIntegratedConclusion() {
  const response = practiceState.lastResponse;
  const tracking = summarizeVideoTracking();

  dom.eegRoleText.textContent = response
    ? `EEG 负责做整段判断。当前结果显示：${dom.diagnosisStatusText.textContent}`
    : "EEG 负责判断这个片段整体有没有把目标情绪真正激发起来。";

  dom.cameraRoleText.textContent = tracking.targetRatio === null
    ? "摄像头负责记录你看片过程中的情绪变化轨迹。目前还没有开始积累这条时间证据。"
    : `摄像头负责补充时间证据。当前观看轨迹显示：${tracking.summaryText}`;

  renderList(
    dom.cameraTimelineList,
    tracking.timeline,
    "播放视频后，这里会按时间列出你观看过程中的主要情绪变化。"
  );

  if (!response) {
    if (tracking.targetRatio !== null) {
      dom.integratedConclusionText.textContent = "当前这条结论主要来自观看后的摄像头轨迹。你可以直接根据下方情绪变化片段回看视频，不一定非要先跑 EEG。";
    } else {
      dom.integratedConclusionText.textContent = "先播放一次视频。播完后，系统会先给你摄像头情绪变化片段；如果你还想做整体判断，再补 EEG。";
    }
    return;
  }

  const success = Boolean(response.target_evaluation?.success);
  if (success && tracking.targetRatio !== null && tracking.targetRatio >= 0.5) {
    dom.integratedConclusionText.textContent = "这段片段整体上成功激发了目标情绪，摄像头时间轨迹也支持这个结论，可以优先保留。";
    return;
  }

  if (!success && tracking.targetRatio === null) {
    dom.integratedConclusionText.textContent = "EEG 已经提示目标情绪没有被稳定激发起来，但当前缺少观看过程中的摄像头时间证据，建议边播放边记录再复盘。";
    return;
  }

  if (!success && tracking.targetRatio !== null && tracking.targetRatio < 0.5) {
    dom.integratedConclusionText.textContent = `EEG 判断整段没有成功激发目标情绪，摄像头也显示观看过程中更多偏向 ${translateEmotion(tracking.dominantEmotion)}。这更像是片段理解、剪辑节奏或镜头引导出现了问题。`;
    return;
  }

  dom.integratedConclusionText.textContent = "EEG 和摄像头给出的证据目前还不完全一致，建议重点回看片段关键时刻，检查镜头信息是否被观众及时捕捉。";
}

function recordVideoEmotionSample() {
  const player = dom.practiceVideoPlayer;
  if (!practiceState.videoTracking.active || !player || player.paused || player.ended) {
    return;
  }
  const emotion = practiceState.camera.lastEmotion;
  if (!emotion) {
    return;
  }
  const currentSecond = Math.floor(player.currentTime || 0);
  if (practiceState.videoTracking.lastRecordedSecond === currentSecond) {
    return;
  }
  practiceState.videoTracking.lastRecordedSecond = currentSecond;
  practiceState.videoTracking.samples.push({
    time: player.currentTime || 0,
    emotion,
    confidence: practiceState.camera.lastConfidence || 0,
  });
  dom.cameraTrackingStatusText.textContent = `正在记录观看轨迹，已采样 ${practiceState.videoTracking.samples.length} 个时间点`;
  dom.emotionTimelineStatusText.textContent = `时间轴记录中，已采样 ${practiceState.videoTracking.samples.length} 个点`;
  renderEmotionTimeline();
  updateIntegratedConclusion();
}

async function handleVideoPlaybackStart() {
  if (practiceState.selectionPlayback.active) {
    dom.cameraTrackingStatusText.textContent = "正在回放当前时间窗，原始观看轨迹不会被重复覆盖";
    dom.emotionTimelineStatusText.textContent = "时间窗回放中，虚拟人正锁定到这一段的融合观众状态";
    refreshSelectionPlaybackUi();
    return;
  }
  if (dom.practiceVideoPlayer.currentTime <= 0.2) {
    resetVideoTracking();
    initializeSelection(0, getVideoDuration() || 0);
    syncSelectionInputs();
    refreshSelectionPlaybackUi();
  }
  practiceState.videoTracking.active = true;
  dom.cameraTrackingStatusText.textContent = "视频播放中，正在准备记录观看情绪轨迹";
  dom.videoTrackingHint.textContent = "当前视频已经开始播放。系统会尽量把摄像头情绪按时间记录下来，用来和 EEG 的整体判断对应。";
  dom.emotionTimelineStatusText.textContent = "视频播放中，情绪时间轴正在实时更新";
  if (!practiceState.camera.stream) {
    await startCamera();
  }
}

function handleVideoPlaybackStop() {
  if (practiceState.selectionPlayback.finishing) {
    stopSelectionPlayback({
      reasonText: `已完成 ${formatClock(practiceState.selection.start)}-${formatClock(practiceState.selection.end)} 的时间窗回放，你现在可以继续调时间框或直接改这段片子。`,
    });
    updateSelectedRangeOutputs();
    return;
  }

  if (practiceState.selectionPlayback.active) {
    stopSelectionPlayback({
      reasonText: "时间窗回放已暂停，虚拟人已回到当前分析视图。",
    });
    updateSelectedRangeOutputs();
    return;
  }

  practiceState.videoTracking.active = false;
  if (practiceState.videoTracking.samples.length) {
    dom.cameraTrackingStatusText.textContent = `本次观看已记录 ${practiceState.videoTracking.samples.length} 个时间点`;
  } else {
    dom.cameraTrackingStatusText.textContent = "本次播放没有采集到可用摄像头轨迹";
  }
  if (dom.practiceVideoPlayer.ended) {
    finalizeVideoTrackingReview();
  }
  updateIntegratedConclusion();
}

function updateSelectionFromInputs(changed) {
  const duration = getVideoDuration();
  if (!duration) {
    return;
  }

  let start = Number(dom.selectionStartRange.value || 0);
  let end = Number(dom.selectionEndRange.value || 0);

  if (changed === "start" && start >= end) {
    start = Math.max(0, end - 0.5);
    dom.selectionStartRange.value = start.toFixed(1);
  }
  if (changed === "end" && end <= start) {
    end = Math.min(duration, start + 0.5);
    dom.selectionEndRange.value = end.toFixed(1);
  }

  initializeSelection(start, end);
  renderSelectionOverlay();
  updateSelectedRangeOutputs();
  dom.selectionPlaybackStatusText.textContent = `当前时间窗已更新为 ${formatClock(practiceState.selection.start)}-${formatClock(practiceState.selection.end)}，可以直接回放这一段。`;
  refreshSelectionPlaybackUi();
}

function handleVideoMetadataLoaded() {
  const duration = getVideoDuration();
  initializeSelection(0, duration);
  syncSelectionInputs();
  renderEmotionTimeline();
  dom.emotionTimelineStatusText.textContent = "视频已就绪，播放后开始实时记录";
  dom.selectionPlaybackStatusText.textContent = "视频已就绪。先播放一次生成情绪时间轴，之后就可以直接回放你选中的时间窗。";
  refreshSelectionPlaybackUi();
}

function buildBasePayload() {
  return {
    subject_id: Number(dom.subjectIdInput.value),
    trial_id: Number(dom.trialIdInput.value),
    stride: Number(dom.strideInput.value),
    target_emotion: dom.targetEmotionSelect.value,
  };
}

function buildSegmentPayload() {
  const gazeSummary = {};
  const keyAoi = parseOptionalNumber(dom.keyAoiHitRateInput);
  const cutRecovery = parseOptionalNumber(dom.cutRecoveryMsInput);
  if (keyAoi !== null) {
    gazeSummary.key_aoi_hit_rate = keyAoi;
  }
  if (cutRecovery !== null) {
    gazeSummary.cut_recovery_ms = cutRecovery;
  }

  return {
    ...buildBasePayload(),
    segment_name: dom.segmentNameInput.value.trim() || null,
    expected_moment: dom.expectedMomentInput.value.trim() || null,
    creative_goal: dom.creativeGoalInput.value.trim() || null,
    gaze_summary: Object.keys(gazeSummary).length ? gazeSummary : null,
  };
}

function summarizeCameraAlignment() {
  const target = dom.targetEmotionSelect.value;
  const current = practiceState.camera.lastEmotion;
  if (!current) {
    dom.cameraAlignmentText.textContent = "-";
    return;
  }
  dom.cameraAlignmentText.textContent = current === target ? "与目标一致" : `偏向 ${translateEmotion(current)}`;
}

function renderCameraEmotion() {
  const emotion = practiceState.camera.lastEmotion;
  if (!emotion) {
    dom.cameraEmotionText.textContent = "未检测";
    dom.cameraEmotionFloatingText.textContent = "未检测";
    dom.cameraConfidenceText.textContent = "-";
    renderProbabilities([]);
    summarizeCameraAlignment();
    return;
  }
  dom.cameraEmotionText.textContent = translateEmotion(emotion);
  dom.cameraEmotionFloatingText.textContent = translateEmotion(emotion);
  dom.cameraConfidenceText.textContent = formatNumber(practiceState.camera.lastConfidence);
  renderProbabilities(practiceState.camera.lastExpressions.slice(0, 4));
  summarizeCameraAlignment();
  recordVideoEmotionSample();
}

async function loadFaceApiModels() {
  if (practiceState.camera.modelReady) {
    return true;
  }
  if (typeof window.faceapi === "undefined") {
    dom.cameraStatusText.textContent = "面部模型脚本未加载";
    return false;
  }

  dom.cameraStatusText.textContent = "正在加载面部情绪模型...";
  try {
    await Promise.all([
      window.faceapi.nets.tinyFaceDetector.loadFromUri(PRACTICE_FACE_API_MODEL_URL),
      window.faceapi.nets.faceExpressionNet.loadFromUri(PRACTICE_FACE_API_MODEL_URL),
    ]);
    practiceState.camera.modelReady = true;
    dom.cameraStatusText.textContent = "面部情绪模型已就绪";
    return true;
  } catch (error) {
    dom.cameraStatusText.textContent = "面部情绪模型加载失败";
    return false;
  }
}

async function detectCameraEmotion(timestamp) {
  if (!practiceState.camera.detecting) {
    return;
  }
  practiceState.camera.loopHandle = requestAnimationFrame(detectCameraEmotion);
  if (!dom.cameraVideo.srcObject || dom.cameraVideo.readyState < 2) {
    return;
  }
  if (timestamp - practiceState.camera.lastTick < 280) {
    return;
  }
  practiceState.camera.lastTick = timestamp;

  try {
    const detection = await window.faceapi
      .detectSingleFace(
        dom.cameraVideo,
        new window.faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.45 })
      )
      .withFaceExpressions();

    if (!detection?.expressions) {
      practiceState.camera.lastEmotion = null;
      practiceState.camera.lastConfidence = 0;
      practiceState.camera.lastExpressions = [];
      dom.cameraStatusText.textContent = "未检测到清晰面部";
      renderCameraEmotion();
      return;
    }

    const ranked = Object.entries(detection.expressions)
      .map(([key, probability]) => ({
        emotion: practiceFaceMap[key] || key,
        probability: Number(probability),
      }))
      .sort((a, b) => b.probability - a.probability);

    practiceState.camera.lastEmotion = ranked[0]?.emotion || null;
    practiceState.camera.lastConfidence = ranked[0]?.probability || 0;
    practiceState.camera.lastExpressions = ranked;
    dom.cameraStatusText.textContent = "正在实时识别面部情绪";
    renderCameraEmotion();

    if (practiceState.camera.lastEmotion && !practiceState.selectionPlayback.active && !practiceState.selectionPlayback.finishing) {
      updateAvatarExpression(practiceState.camera.lastEmotion);
    }
  } catch (error) {
    dom.cameraStatusText.textContent = "摄像头识别中断";
  }
}

async function startCamera() {
  if (window.location.protocol === "file:") {
    return;
  }
  const ok = await loadFaceApiModels();
  if (!ok) {
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 400 } },
      audio: false,
    });
    practiceState.camera.stream = stream;
    dom.cameraVideo.srcObject = stream;
    await dom.cameraVideo.play();
    practiceState.camera.detecting = true;
    dom.cameraStatusText.textContent = "摄像头已开启";
    practiceState.camera.loopHandle = requestAnimationFrame(detectCameraEmotion);
  } catch (error) {
    dom.cameraStatusText.textContent = "摄像头开启失败";
  }
}

function stopCamera() {
  practiceState.camera.detecting = false;
  if (practiceState.camera.loopHandle) {
    cancelAnimationFrame(practiceState.camera.loopHandle);
    practiceState.camera.loopHandle = null;
  }
  if (practiceState.camera.stream) {
    practiceState.camera.stream.getTracks().forEach((track) => track.stop());
    practiceState.camera.stream = null;
  }
  dom.cameraVideo.srcObject = null;
  practiceState.camera.lastEmotion = null;
  practiceState.camera.lastConfidence = 0;
  practiceState.camera.lastExpressions = [];
  dom.cameraStatusText.textContent = "摄像头未开启";
  renderCameraEmotion();
}

function fillPreset(name) {
  const preset = presetConfigs[name];
  if (!preset) {
    return;
  }
  dom.targetEmotionSelect.value = preset.targetEmotion;
  dom.segmentNameInput.value = preset.segmentName;
  dom.expectedMomentInput.value = preset.expectedMoment;
  dom.creativeGoalInput.value = preset.creativeGoal;
  dom.keyAoiHitRateInput.value = preset.keyAoiHitRate;
  dom.cutRecoveryMsInput.value = preset.cutRecoveryMs;
  dom.practiceActionHint.textContent = `当前已载入“${preset.segmentName}”预设。建议先运行快速判断，再看是否需要深度诊断。`;
  setNextAction(preset.nextAction);
  showDirectorText(`我已经帮你填好一套 ${translateEmotion(preset.targetEmotion)} 目标的示例设置，你现在可以直接运行。`);
}

function updateUsageHint() {
  const target = translateEmotion(dom.targetEmotionSelect.value);
  dom.practiceActionHint.textContent = `当前目标情绪是“${target}”。建议先点“快速判断”，如果没有激发成功，再点“生成深度诊断”。`;
}

async function refreshProviders() {
  practiceState.apiBase = dom.apiBaseInput.value.trim();
  try {
    await fetch(apiUrl("/providers"));
    showDirectorText("后端已连接。你可以先快速判断，也可以直接生成深度诊断。");
    setNextAction("连接正常。现在最合适的下一步是运行一次快速判断。");
  } catch (error) {
    showDirectorText("当前还没有连上后端，请先启动本地服务。");
    setNextAction("先启动后端服务，再回来运行快速判断。");
  }
}

function applyQuickResult(response) {
  practiceState.lastResponse = response;
  dom.dominantEmotion.textContent = translateEmotion(response.emotion?.dominant_emotion);
  dom.targetMatchValue.textContent = formatNumber(response.target_evaluation?.target_match_score);
  dom.diagnosisStatusText.textContent = response.target_evaluation?.summary || "暂无";
  dom.primaryIssueText.textContent = response.diagnosis?.primary_issue || "当前没有明显异常";
  updateAvatarExpression(response.emotion?.dominant_emotion);

  if (response.target_evaluation?.success) {
    setNextAction("当前片段已经基本激发出目标情绪。下一步可以换片段，或补充眼动信息做更细复盘。");
    showDirectorText("这段内容基本达到预期，可以优先保留，再考虑是否需要做更细的镜头优化。");
  } else {
    setNextAction("目标情绪没有完全激发起来。建议马上点“生成深度诊断”，继续看失败原因。");
    showDirectorText(
      response.diagnosis?.primary_issue
        ? `我观察到当前最需要关注的是：${response.diagnosis.primary_issue}`
        : "目标情绪还没有稳定激发起来，建议继续做深度诊断。"
    );
  }
  updateIntegratedConclusion();
  if (practiceState.selection.ready) {
    updateSelectedRangeOutputs();
  }
}

async function runQuickCheck(event) {
  event.preventDefault();
  practiceState.apiBase = dom.apiBaseInput.value.trim();
  dom.practiceRunBtn.disabled = true;
  dom.practiceRunBtn.textContent = "判断中...";

  try {
    const response = await fetch(apiUrl("/orchestrate"), {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        ...buildBasePayload(),
        user_text: "请保持一句简短反馈。",
        llm_provider: "none",
        tts_provider: "none",
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "请求失败");
    }
    applyQuickResult(data);
  } catch (error) {
    showDirectorText(`快速判断失败：${error.message}`);
    setNextAction("先确认后端服务正常，再重新运行。");
  } finally {
    dom.practiceRunBtn.disabled = false;
    dom.practiceRunBtn.textContent = "快速判断";
  }
}

async function runPracticeDiagnosis() {
  practiceState.apiBase = dom.apiBaseInput.value.trim();
  dom.practiceAnalyzeBtn.disabled = true;
  dom.practiceAnalyzeBtn.textContent = "诊断中...";

  try {
    const response = await fetch(apiUrl("/analyze_video_segment"), {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(buildSegmentPayload()),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "请求失败");
    }

    dom.dominantEmotion.textContent = translateEmotion(data.emotion?.dominant_emotion);
    dom.targetMatchValue.textContent = formatNumber(data.target_evaluation?.target_match_score);
    dom.diagnosisStatusText.textContent = data.target_evaluation?.summary || "暂无";
    dom.primaryIssueText.textContent = data.diagnosis?.primary_issue || "暂无";
    dom.reportMarkdown.textContent = data.report_markdown || "暂无报告";
    practiceState.lastReportMarkdown = data.report_markdown || "";
    updateAvatarExpression(data.emotion?.dominant_emotion);

    setNextAction("现在可以结合报告回看片段关键时刻，重点检查剪辑、镜头停留和观众注意力是否偏离。");
    showDirectorText(
      data.diagnosis?.primary_issue
        ? `深度诊断完成。最值得优先回看的问题是：${data.diagnosis.primary_issue}`
        : "深度诊断完成。当前没有发现特别突出的失败归因。"
    );
    updateIntegratedConclusion();
    if (practiceState.selection.ready) {
      updateSelectedRangeOutputs();
    }
  } catch (error) {
    showDirectorText(`深度诊断失败：${error.message}`);
    setNextAction("先确认接口地址和后端是否正常，再重新运行深度诊断。");
  } finally {
    dom.practiceAnalyzeBtn.disabled = false;
    dom.practiceAnalyzeBtn.textContent = "生成深度诊断";
  }
}

function handleVideoPicked(event) {
  const file = event.target.files?.[0];
  if (!file) {
    return;
  }
  const url = URL.createObjectURL(file);
  dom.practiceVideoPlayer.src = url;
  dom.practiceVideoPlayer.style.display = "block";
  setVideoPlaceholder(false);
  resetVideoTracking();
  dom.practiceVideoNote.textContent = `已载入视频：${file.name}`;
  setNextAction("视频已经放好。现在请先设置目标情绪，然后点击“快速判断”。");
}

function clearVideo() {
  stopSelectionPlayback({
    reasonText: "当前没有视频，时间窗回放已清空。",
  });
  dom.practiceVideoPlayer.pause();
  dom.practiceVideoPlayer.removeAttribute("src");
  dom.practiceVideoPlayer.load();
  dom.practiceVideoPlayer.style.display = "none";
  setVideoPlaceholder(true);
  resetVideoTracking();
  dom.practiceVideoNote.textContent = "当前还没有载入视频。你也可以先不放视频，直接用 EEG 试次跑通流程。";
  dom.practiceVideoInput.value = "";
  refreshSelectionPlaybackUi();
}

async function copyReport() {
  if (!practiceState.lastReportMarkdown) {
    showDirectorText("当前还没有可复制的诊断报告。");
    return;
  }
  try {
    await navigator.clipboard.writeText(practiceState.lastReportMarkdown);
    showDirectorText("诊断报告已复制到剪贴板。");
  } catch (error) {
    showDirectorText(`复制失败：${error.message}`);
  }
}

function init() {
  setVideoPlaceholder(true);
  clearVideo();
  dom.practiceAvatarModeText.textContent = "虚拟导演模式";
  dom.sampleVideoLink.href = SAMPLE_VIDEO_LINK;
  updateUsageHint();
  resetVideoTracking();
  setNextAction("先载入一段视频，或者先套用一个预设，再运行快速判断。");
  showDirectorText("这里更偏向创作者真实使用。建议先用预设跑通，再替换成你自己的片段。");
  updateIntegratedConclusion();
  refreshSelectionPlaybackUi();

  dom.practiceForm.addEventListener("submit", runQuickCheck);
  dom.practiceAnalyzeBtn.addEventListener("click", runPracticeDiagnosis);
  dom.refreshProvidersBtn.addEventListener("click", refreshProviders);
  dom.practiceVideoInput.addEventListener("change", handleVideoPicked);
  dom.clearVideoBtn.addEventListener("click", clearVideo);
  dom.playSelectionBtn.addEventListener("click", playSelectedWindow);
  dom.startCameraBtn.addEventListener("click", startCamera);
  dom.stopCameraBtn.addEventListener("click", stopCamera);
  dom.copyReportBtn.addEventListener("click", copyReport);
  dom.targetEmotionSelect.addEventListener("change", updateUsageHint);
  dom.targetEmotionSelect.addEventListener("change", updateIntegratedConclusion);
  dom.targetEmotionSelect.addEventListener("change", () => {
    if (practiceState.selection.ready) {
      updateSelectedRangeOutputs();
    }
  });
  dom.presetHappyBtn.addEventListener("click", () => fillPreset("happy"));
  dom.presetSurpriseBtn.addEventListener("click", () => fillPreset("surprise"));
  dom.presetCalmBtn.addEventListener("click", () => fillPreset("calm"));
  dom.practiceVideoPlayer.addEventListener("play", handleVideoPlaybackStart);
  dom.practiceVideoPlayer.addEventListener("pause", handleVideoPlaybackStop);
  dom.practiceVideoPlayer.addEventListener("ended", handleVideoPlaybackStop);
  dom.practiceVideoPlayer.addEventListener("loadedmetadata", handleVideoMetadataLoaded);
  dom.practiceVideoPlayer.addEventListener("seeked", () => {
    practiceState.videoTracking.lastRecordedSecond = null;
  });
  dom.selectionStartRange.addEventListener("input", () => updateSelectionFromInputs("start"));
  dom.selectionEndRange.addEventListener("input", () => updateSelectionFromInputs("end"));
  dom.toggleCameraFloatBtn.addEventListener("click", () => {
    applyFloatingCameraMinimized(!practiceState.floatingCamera.minimized);
  });
  dom.floatingCameraHead.addEventListener("mousedown", beginFloatingCameraDrag);
  window.addEventListener("mousemove", updateFloatingCameraDrag);
  window.addEventListener("mouseup", endFloatingCameraDrag);
  restoreFloatingCameraLayout();
}

window.addEventListener("beforeunload", stopCamera);
init();
