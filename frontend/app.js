const FACE_API_MODEL_URL = "./face-api-models";

const state = {
  apiBase: "http://127.0.0.1:8000",
  providers: null,
  lastResponse: null,
  lastReportMarkdown: "",
  avatarMode: "eeg_anchor",
  camera: {
    stream: null,
    detecting: false,
    modelReady: false,
    available: typeof navigator !== "undefined" && !!navigator.mediaDevices,
    lastEmotion: null,
    lastConfidence: 0,
    lastExpressions: [],
    loopHandle: null,
    lastTick: 0,
  },
};

const demoTrials = [
  {
    subjectId: 1,
    trialId: 1,
    targetEmotion: "Happy",
    segmentName: "喜剧片段 A-01",
    expectedMoment: "00:42-00:58 包袱揭示",
    creativeGoal: "希望观众在主角反应镜头出现后形成明确的快乐和轻松感。",
    keyAoiHitRate: 0.31,
    referenceAoiHitRate: 0.58,
    offTargetRatio: 0.39,
    cutRecoveryMs: 620,
    text: "你现在想对我说些什么？",
  },
  {
    subjectId: 4,
    trialId: 15,
    targetEmotion: "Surprise",
    segmentName: "反转片段 B-02",
    expectedMoment: "00:19 突然反转",
    creativeGoal: "希望观众在反转镜头出现时立刻被点亮，产生明显惊讶。",
    keyAoiHitRate: 0.47,
    referenceAoiHitRate: 0.55,
    offTargetRatio: 0.18,
    cutRecoveryMs: 280,
    text: "如果你现在被突然点亮了一下，会怎么说？",
  },
  {
    subjectId: 12,
    trialId: 51,
    targetEmotion: "Neutral",
    segmentName: "治愈片段 C-03",
    expectedMoment: "01:10-01:35 安静陪伴",
    creativeGoal: "希望观众慢慢放松，不再紧绷，而是进入平静而稳定的状态。",
    keyAoiHitRate: 0.55,
    referenceAoiHitRate: 0.52,
    offTargetRatio: 0.16,
    cutRecoveryMs: 240,
    text: "如果你只是安静地陪我一会儿，你会怎么说？",
  },
];

const emotionNames = {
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

const faceApiEmotionMap = {
  angry: "Anger",
  disgusted: "Disgust",
  fearful: "Fear",
  happy: "Happy",
  neutral: "Neutral",
  sad: "Sad",
  surprised: "Surprise",
};

const llmProviderLabels = {
  stub: "本地示例回复",
  doubao: "豆包自然回复",
  openai: "OpenAI 兼容接口",
  none: "只做情绪判断",
};

const ttsProviderLabels = {
  pyttsx3: "本地免费语音",
  edge_tts: "Edge 中文语音",
  emotivoice: "EmotiVoice",
  voice_soundboard: "Voice Soundboard",
  stub: "只生成语音计划",
  piper: "本地 Piper 语音",
  openai: "接口语音",
  none: "不生成语音",
};

const animationLabels = {
  calm_idle: "平静待机",
  tense_idle: "紧张待机",
  alert_idle: "警觉待机",
  withdrawn_idle: "收束待机",
  reserved_idle: "克制观察",
  buoyant_idle: "愉快律动",
  slow_idle: "缓慢呼吸",
  reactive_idle: "灵敏反应",
};

const ttsStyleLabels = {
  firm_intense: "克制而有力度",
  cool_distant: "冷静疏离",
  uneasy_breathing: "轻颤谨慎",
  warm_bright: "温暖明亮",
  natural_conversational: "自然交谈",
  soft_gentle: "轻柔安抚",
  animated_reactive: "灵动敏捷",
};

const avatarModeDescriptions = {
  eeg_anchor: "当前由 EEG 结果驱动虚拟人的表情和节奏，更适合看片段是否成功激发目标情绪。",
  audience_mirror: "当前由摄像头识别到的面部情绪驱动虚拟人，更适合做实时情绪镜像与陪伴反馈。",
  creative_director: "当前优先使用诊断结果和实时表情差异，让虚拟人更像创作搭档和虚拟导演。",
};

const dom = {
  form: document.getElementById("orchestrateForm"),
  apiBaseInput: document.getElementById("apiBaseInput"),
  subjectIdInput: document.getElementById("subjectIdInput"),
  trialIdInput: document.getElementById("trialIdInput"),
  strideInput: document.getElementById("strideInput"),
  targetEmotionSelect: document.getElementById("targetEmotionSelect"),
  segmentNameInput: document.getElementById("segmentNameInput"),
  expectedMomentInput: document.getElementById("expectedMomentInput"),
  creativeGoalInput: document.getElementById("creativeGoalInput"),
  keyAoiHitRateInput: document.getElementById("keyAoiHitRateInput"),
  referenceAoiHitRateInput: document.getElementById("referenceAoiHitRateInput"),
  offTargetRatioInput: document.getElementById("offTargetRatioInput"),
  cutRecoveryMsInput: document.getElementById("cutRecoveryMsInput"),
  llmProviderSelect: document.getElementById("llmProviderSelect"),
  ttsProviderSelect: document.getElementById("ttsProviderSelect"),
  userTextInput: document.getElementById("userTextInput"),
  refreshProvidersBtn: document.getElementById("refreshProvidersBtn"),
  runButton: document.getElementById("runButton"),
  analyzeButton: document.getElementById("analyzeButton"),
  demoButton: document.getElementById("demoButton"),
  copyReportBtn: document.getElementById("copyReportBtn"),
  startCameraBtn: document.getElementById("startCameraBtn"),
  stopCameraBtn: document.getElementById("stopCameraBtn"),
  scenarioHappy: document.getElementById("scenarioHappy"),
  scenarioSurprise: document.getElementById("scenarioSurprise"),
  scenarioCalm: document.getElementById("scenarioCalm"),
  modeButtons: Array.from(document.querySelectorAll("[data-avatar-mode]")),
  modeEegAnchorBtn: document.getElementById("modeEegAnchorBtn"),
  modeMirrorBtn: document.getElementById("modeMirrorBtn"),
  modeDirectorBtn: document.getElementById("modeDirectorBtn"),
  cameraVideo: document.getElementById("cameraVideo"),
  cameraStatusText: document.getElementById("cameraStatusText"),
  cameraEmotionText: document.getElementById("cameraEmotionText"),
  cameraConfidenceText: document.getElementById("cameraConfidenceText"),
  cameraAlignmentText: document.getElementById("cameraAlignmentText"),
  cameraProbabilityList: document.getElementById("cameraProbabilityList"),
  avatarModeStatusText: document.getElementById("avatarModeStatusText"),
  openGuideBtn: document.getElementById("openGuideBtn"),
  guideBtn: document.getElementById("guideBtn"),
  closeGuideBtn: document.getElementById("closeGuideBtn"),
  jumpControlBtn: document.getElementById("jumpControlBtn"),
  guideDialog: document.getElementById("guideDialog"),
  providerSummary: document.getElementById("providerSummary"),
  dominantEmotion: document.getElementById("dominantEmotion"),
  animationState: document.getElementById("animationState"),
  valenceValue: document.getElementById("valenceValue"),
  arousalValue: document.getElementById("arousalValue"),
  confidenceValue: document.getElementById("confidenceValue"),
  intensityValue: document.getElementById("intensityValue"),
  stabilityValue: document.getElementById("stabilityValue"),
  breathingValue: document.getElementById("breathingValue"),
  frontendText: document.getElementById("frontendText"),
  systemMoodText: document.getElementById("systemMoodText"),
  responseStyleText: document.getElementById("responseStyleText"),
  promptHintText: document.getElementById("promptHintText"),
  ttsStyleText: document.getElementById("ttsStyleText"),
  probabilityList: document.getElementById("probabilityList"),
  avatarStage: document.getElementById("avatarStage"),
  audioPlayer: document.getElementById("audioPlayer"),
  targetEmotionValue: document.getElementById("targetEmotionValue"),
  targetMatchValue: document.getElementById("targetMatchValue"),
  elicitationGapValue: document.getElementById("elicitationGapValue"),
  diagnosisStatusText: document.getElementById("diagnosisStatusText"),
  primaryIssueText: document.getElementById("primaryIssueText"),
  diagnosisEvidenceList: document.getElementById("diagnosisEvidenceList"),
  diagnosisRecommendationsList: document.getElementById("diagnosisRecommendationsList"),
  failureWindowsList: document.getElementById("failureWindowsList"),
  followupActionsList: document.getElementById("followupActionsList"),
  reportMarkdown: document.getElementById("reportMarkdown"),
  doubaoStatus: document.getElementById("doubaoStatus"),
  openaiStatus: document.getElementById("openaiStatus"),
  emotivoiceStatus: document.getElementById("emotivoiceStatus"),
  voiceSoundboardStatus: document.getElementById("voiceSoundboardStatus"),
  pyttsx3Status: document.getElementById("pyttsx3Status"),
  edgeTtsStatus: document.getElementById("edgeTtsStatus"),
  piperStatus: document.getElementById("piperStatus"),
};

function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "-";
  }
  return Number(value).toFixed(2);
}

function apiUrl(path) {
  return `${state.apiBase.replace(/\/$/, "")}${path}`;
}

function translateEmotion(name) {
  return emotionNames[name] || name || "未知";
}

function translateAnimation(name) {
  return animationLabels[name] || name || "等待中";
}

function translateTtsStyle(name) {
  return ttsStyleLabels[name] || name || "待生成";
}

function toAvatarExpression(emotion) {
  const map = {
    Anger: "angry",
    Disgust: "disgust",
    Fear: "fear",
    Happy: "smile",
    Neutral: "neutral",
    Sad: "sad",
    Surprise: "surprised",
  };
  return map[emotion] || "neutral";
}

function updateProviderSummary() {
  const llmLabel = llmProviderLabels[dom.llmProviderSelect.value] || dom.llmProviderSelect.value;
  const ttsLabel = ttsProviderLabels[dom.ttsProviderSelect.value] || dom.ttsProviderSelect.value;
  const targetLabel = dom.targetEmotionSelect.value ? translateEmotion(dom.targetEmotionSelect.value) : "未设置";
  dom.providerSummary.textContent = `文本模式：${llmLabel} / 语音模式：${ttsLabel} / 目标情绪：${targetLabel}`;
}

function renderProbabilities(items = [], container = dom.probabilityList) {
  container.innerHTML = "";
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

function renderList(container, items, emptyText) {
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

function renderFailureWindows(items = []) {
  const rows = (items || []).map((item) => {
    const label = translateEmotion(item.dominant_emotion);
    return `窗口 ${item.window_index} (${item.start_index}-${item.end_index}) / 主导情绪：${label} / 目标概率：${formatNumber(item.target_probability)} / ${item.note}`;
  });
  renderList(dom.failureWindowsList, rows, "深度诊断完成后，这里会列出最值得回看的失败时间窗。");
}

function renderDiagnosis(targetEvaluation, diagnosis) {
  dom.targetEmotionValue.textContent = translateEmotion(targetEvaluation?.target_emotion);
  dom.targetMatchValue.textContent = formatNumber(targetEvaluation?.target_match_score);
  dom.elicitationGapValue.textContent = formatNumber(targetEvaluation?.elicitation_gap);
  dom.diagnosisStatusText.textContent = targetEvaluation?.summary || "当前请求没有设置目标情绪。";
  dom.primaryIssueText.textContent = diagnosis?.primary_issue || "暂无失败归因。";
  renderList(dom.diagnosisEvidenceList, diagnosis?.evidence || [], "设置目标情绪后，这里会显示证据链。");
  renderList(dom.diagnosisRecommendationsList, diagnosis?.recommendations || [], "当前还没有生成优化建议。");
  renderList(dom.followupActionsList, diagnosis?.followup_actions || [], "系统会在这里提示下一步应该补什么证据。");
  renderFailureWindows(diagnosis?.failure_windows || []);
}

function renderReportMarkdown(markdown) {
  state.lastReportMarkdown = markdown || "";
  dom.reportMarkdown.textContent = markdown || "深度诊断完成后，这里会生成可直接用于汇报或复盘的 markdown 报告。";
}

function normalizeExpression(expression) {
  if (expression === "surprise") {
    return "surprised";
  }
  return expression || "neutral";
}

function resolveAudioSrc(tts) {
  if (!tts) {
    return "";
  }
  if (tts.audio_base64 && tts.mime_type) {
    return `data:${tts.mime_type};base64,${tts.audio_base64}`;
  }
  if (tts.audio_url) {
    return apiUrl(tts.audio_url);
  }
  return "";
}

function showMessage(text) {
  dom.frontendText.textContent = text;
}

function parseOptionalNumber(input) {
  const raw = input.value.trim();
  if (!raw) {
    return null;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function buildBasePayload() {
  return {
    subject_id: Number(dom.subjectIdInput.value),
    trial_id: Number(dom.trialIdInput.value),
    stride: Number(dom.strideInput.value),
    target_emotion: dom.targetEmotionSelect.value || null,
  };
}

function buildGazeSummary() {
  const payload = {
    key_aoi_hit_rate: parseOptionalNumber(dom.keyAoiHitRateInput),
    reference_aoi_hit_rate: parseOptionalNumber(dom.referenceAoiHitRateInput),
    off_target_ratio: parseOptionalNumber(dom.offTargetRatioInput),
    cut_recovery_ms: parseOptionalNumber(dom.cutRecoveryMsInput),
  };
  const compact = Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== null)
  );
  return Object.keys(compact).length ? compact : null;
}

function buildSegmentPayload() {
  return {
    ...buildBasePayload(),
    target_emotion: dom.targetEmotionSelect.value,
    segment_name: dom.segmentNameInput.value.trim() || null,
    expected_moment: dom.expectedMomentInput.value.trim() || null,
    creative_goal: dom.creativeGoalInput.value.trim() || null,
    gaze_summary: buildGazeSummary(),
  };
}

function summarizeCameraAlignment() {
  const targetEmotion = dom.targetEmotionSelect.value;
  const cameraEmotion = state.camera.lastEmotion;
  if (!cameraEmotion) {
    dom.cameraAlignmentText.textContent = "-";
    return;
  }
  if (targetEmotion) {
    dom.cameraAlignmentText.textContent =
      cameraEmotion === targetEmotion ? "与目标一致" : `偏向 ${translateEmotion(cameraEmotion)}`;
    return;
  }
  if (state.lastResponse?.emotion?.dominant_emotion) {
    dom.cameraAlignmentText.textContent =
      state.lastResponse.emotion.dominant_emotion === cameraEmotion
        ? "与 EEG 一致"
        : `与 EEG 存在偏差`;
    return;
  }
  dom.cameraAlignmentText.textContent = "已检测";
}

function applyAvatarMode() {
  const description = avatarModeDescriptions[state.avatarMode] || avatarModeDescriptions.eeg_anchor;
  dom.avatarModeStatusText.textContent = description;
  dom.modeButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.avatarMode === state.avatarMode);
  });

  const cameraEmotion = state.camera.lastEmotion;
  const eegEmotion = state.lastResponse?.emotion?.dominant_emotion;
  let chosenEmotion = eegEmotion || "Neutral";

  if (state.avatarMode === "audience_mirror" && cameraEmotion) {
    chosenEmotion = cameraEmotion;
  } else if (state.avatarMode === "creative_director") {
    const mismatch = state.lastResponse?.target_evaluation?.success === false;
    chosenEmotion = mismatch && cameraEmotion ? cameraEmotion : (eegEmotion || cameraEmotion || "Neutral");
  }

  const expression = toAvatarExpression(chosenEmotion);
  dom.avatarStage.dataset.expression = normalizeExpression(expression);
  if (typeof window.applyLive2DExpression === "function") {
    window.applyLive2DExpression(expression);
  }
}

function renderEmotionAndAvatar(response) {
  dom.dominantEmotion.textContent = translateEmotion(response.emotion?.dominant_emotion);
  dom.animationState.textContent = translateAnimation(response.avatar?.animation_state || "calm_idle");
  dom.valenceValue.textContent = formatNumber(response.emotion?.valence);
  dom.arousalValue.textContent = formatNumber(response.emotion?.arousal);
  dom.confidenceValue.textContent = formatNumber(response.emotion?.confidence);
  dom.intensityValue.textContent = formatNumber(response.emotion?.intensity);
  dom.stabilityValue.textContent = formatNumber(response.emotion?.stability);
  dom.breathingValue.textContent = formatNumber(response.avatar?.breathing_rate);
  renderProbabilities(response.emotion?.probabilities || [], dom.probabilityList);

  dom.avatarStage.dataset.expression = normalizeExpression(response.avatar?.expression || toAvatarExpression(response.emotion?.dominant_emotion));
  dom.avatarStage.dataset.motionScale = String(response.avatar?.motion_scale ?? 1.0);

  if (typeof window.applyLive2DAnimationState === "function" && response.avatar?.animation_state) {
    window.applyLive2DAnimationState(response.avatar.animation_state);
  }

  applyAvatarMode();
  summarizeCameraAlignment();
}

function renderLinkage(response) {
  dom.systemMoodText.textContent = response.llm?.system_mood || "暂无";
  dom.responseStyleText.textContent = response.llm?.response_style || "暂无";
  dom.promptHintText.textContent = response.llm?.prompt_hint || "暂无";
  dom.ttsStyleText.textContent = translateTtsStyle(response.tts?.voice_style);

  const audioSrc = resolveAudioSrc(response.tts);
  if (audioSrc) {
    dom.audioPlayer.src = audioSrc;
    dom.audioPlayer.load();
    if (response.frontend?.should_play_audio) {
      dom.audioPlayer.play().catch(() => {});
    }
  } else {
    dom.audioPlayer.removeAttribute("src");
    dom.audioPlayer.load();
  }
}

function renderOrchestrateResponse(response) {
  state.lastResponse = response;
  renderEmotionAndAvatar(response);
  renderDiagnosis(response.target_evaluation, response.diagnosis);
  renderReportMarkdown("");
  renderLinkage(response);

  if (state.avatarMode === "creative_director" && response.diagnosis?.primary_issue) {
    showMessage(`虚拟导演观察到：${response.diagnosis.primary_issue}`);
  } else {
    showMessage(response.frontend?.text || response.target_evaluation?.summary || "本次没有生成额外文本。");
  }
}

function renderSegmentAnalysisResponse(response) {
  state.lastResponse = response;
  renderEmotionAndAvatar({
    emotion: response.emotion,
    avatar: {
      expression: toAvatarExpression(response.emotion?.dominant_emotion),
      animation_state: "calm_idle",
      motion_scale: 0.8,
      breathing_rate: response.emotion?.arousal,
    },
  });
  renderDiagnosis(response.target_evaluation, response.diagnosis);
  renderReportMarkdown(response.report_markdown);
  showMessage(
    state.avatarMode === "creative_director" && response.diagnosis?.primary_issue
      ? `虚拟导演建议优先回看：${response.diagnosis.primary_issue}`
      : response.target_evaluation?.summary || "深度诊断已完成。"
  );
}

function setProviderStatuses(data) {
  state.providers = data;
  dom.doubaoStatus.textContent = data.doubao_ready ? "已就绪" : "未就绪";
  dom.openaiStatus.textContent = data.openai_api_key_present ? "已配置" : "未配置";
  dom.emotivoiceStatus.textContent = data.emotivoice_ready ? "已就绪" : "未就绪";
  dom.voiceSoundboardStatus.textContent = data.voice_soundboard_ready ? "已就绪" : "未就绪";
  dom.pyttsx3Status.textContent = data.local_tts?.pyttsx3_available ? "可用" : "未安装";
  dom.edgeTtsStatus.textContent = data.local_tts?.edge_tts_available
    ? `可用：${data.local_tts.edge_tts_voice || "zh-CN-XiaoxiaoNeural"}`
    : "未安装";
  dom.piperStatus.textContent = data.local_tts?.piper_executable ? "可用" : "未配置";

  if (!data.emotivoice_ready && data.emotivoice_error) {
    showMessage(`EmotiVoice 未就绪：${data.emotivoice_error}`);
  }
}

async function fetchProviders() {
  state.apiBase = dom.apiBaseInput.value.trim();
  updateProviderSummary();

  const response = await fetch(apiUrl("/providers"));
  if (!response.ok) {
    throw new Error("无法读取连接状态");
  }

  const data = await response.json();
  setProviderStatuses(data);
  if (data.doubao_ready) {
    showMessage("后端已连接，文本服务已就绪，可以开始基础联调或深度诊断。");
  } else {
    showMessage("后端已连接，可以开始体验；如果要使用在线文本能力，请先检查环境变量。");
  }
}

async function loadFaceApiModels() {
  if (state.camera.modelReady) {
    return true;
  }
  if (typeof window.faceapi === "undefined") {
    dom.cameraStatusText.textContent = "面部模型脚本未加载";
    return false;
  }

  dom.cameraStatusText.textContent = "正在加载面部情绪模型...";
  try {
    await Promise.all([
      window.faceapi.nets.tinyFaceDetector.loadFromUri(FACE_API_MODEL_URL),
      window.faceapi.nets.faceExpressionNet.loadFromUri(FACE_API_MODEL_URL),
    ]);
    state.camera.modelReady = true;
    dom.cameraStatusText.textContent = "面部情绪模型已就绪";
    return true;
  } catch (error) {
    dom.cameraStatusText.textContent = "面部情绪模型加载失败";
    showMessage(`摄像头情绪识别模型加载失败：${error.message}`);
    return false;
  }
}

function normalizeFaceApiExpressions(expressions) {
  return Object.entries(expressions || {})
    .map(([emotion, probability]) => ({
      emotion: faceApiEmotionMap[emotion] || emotion,
      probability: Number(probability),
    }))
    .sort((a, b) => b.probability - a.probability);
}

function renderCameraEmotion() {
  if (!state.camera.lastEmotion) {
    dom.cameraEmotionText.textContent = "未检测";
    dom.cameraConfidenceText.textContent = "-";
    renderProbabilities([], dom.cameraProbabilityList);
    summarizeCameraAlignment();
    return;
  }
  dom.cameraEmotionText.textContent = translateEmotion(state.camera.lastEmotion);
  dom.cameraConfidenceText.textContent = formatNumber(state.camera.lastConfidence);
  renderProbabilities(state.camera.lastExpressions.slice(0, 4), dom.cameraProbabilityList);
  summarizeCameraAlignment();
}

async function detectCameraEmotion(timestamp) {
  if (!state.camera.detecting) {
    return;
  }
  state.camera.loopHandle = requestAnimationFrame(detectCameraEmotion);
  if (!dom.cameraVideo.srcObject || dom.cameraVideo.readyState < 2) {
    return;
  }
  if (timestamp - state.camera.lastTick < 280) {
    return;
  }
  state.camera.lastTick = timestamp;

  try {
    const detection = await window.faceapi
      .detectSingleFace(
        dom.cameraVideo,
        new window.faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.45 })
      )
      .withFaceExpressions();

    if (!detection || !detection.expressions) {
      dom.cameraStatusText.textContent = "未检测到清晰面部";
      state.camera.lastEmotion = null;
      state.camera.lastConfidence = 0;
      state.camera.lastExpressions = [];
      renderCameraEmotion();
      return;
    }

    const ranked = normalizeFaceApiExpressions(detection.expressions);
    state.camera.lastEmotion = ranked[0]?.emotion || null;
    state.camera.lastConfidence = ranked[0]?.probability || 0;
    state.camera.lastExpressions = ranked;
    dom.cameraStatusText.textContent = "正在实时识别面部情绪";
    renderCameraEmotion();
    applyAvatarMode();
  } catch (error) {
    dom.cameraStatusText.textContent = "摄像头情绪识别中断";
  }
}

async function startCamera() {
  if (window.location.protocol === "file:") {
    showMessage("请通过 http://127.0.0.1:8000 打开页面后再使用摄像头。");
    return;
  }
  if (!state.camera.available) {
    showMessage("当前浏览器环境不支持摄像头访问。");
    return;
  }
  const ready = await loadFaceApiModels();
  if (!ready) {
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    state.camera.stream = stream;
    dom.cameraVideo.srcObject = stream;
    await dom.cameraVideo.play();
    state.camera.detecting = true;
    dom.cameraStatusText.textContent = "摄像头已开启";
    if (state.camera.loopHandle) {
      cancelAnimationFrame(state.camera.loopHandle);
    }
    state.camera.loopHandle = requestAnimationFrame(detectCameraEmotion);
    applyAvatarMode();
  } catch (error) {
    dom.cameraStatusText.textContent = "摄像头权限被拒绝";
    showMessage(`摄像头开启失败：${error.message}`);
  }
}

function stopCamera() {
  state.camera.detecting = false;
  if (state.camera.loopHandle) {
    cancelAnimationFrame(state.camera.loopHandle);
    state.camera.loopHandle = null;
  }
  if (state.camera.stream) {
    state.camera.stream.getTracks().forEach((track) => track.stop());
    state.camera.stream = null;
  }
  dom.cameraVideo.srcObject = null;
  state.camera.lastEmotion = null;
  state.camera.lastConfidence = 0;
  state.camera.lastExpressions = [];
  dom.cameraStatusText.textContent = "摄像头未开启";
  renderCameraEmotion();
  applyAvatarMode();
}

async function runOrchestrate(event) {
  event.preventDefault();
  state.apiBase = dom.apiBaseInput.value.trim();
  updateProviderSummary();

  const payload = {
    ...buildBasePayload(),
    user_text: dom.userTextInput.value.trim(),
    llm_provider: dom.llmProviderSelect.value,
    tts_provider: dom.ttsProviderSelect.value,
    save_audio_to_file: true,
    include_audio_base64: false,
  };

  dom.runButton.disabled = true;
  dom.runButton.textContent = "基础联调中...";
  showMessage("正在读取 EEG 特征并计算目标情绪匹配结果，请稍等。");

  try {
    const response = await fetch(apiUrl("/orchestrate"), {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "请求失败");
    }
    renderOrchestrateResponse(data);
  } catch (error) {
    showMessage(`基础联调失败：${error.message}`);
  } finally {
    dom.runButton.disabled = false;
    dom.runButton.textContent = "基础联调";
  }
}

async function runSegmentAnalysis() {
  state.apiBase = dom.apiBaseInput.value.trim();
  updateProviderSummary();

  if (!dom.targetEmotionSelect.value) {
    showMessage("深度诊断前请先设置目标情绪。");
    return;
  }

  const payload = buildSegmentPayload();
  dom.analyzeButton.disabled = true;
  dom.analyzeButton.textContent = "深度诊断中...";
  showMessage("正在生成失败时间窗和创作诊断报告，请稍等。");

  try {
    const response = await fetch(apiUrl("/analyze_video_segment"), {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "请求失败");
    }
    renderSegmentAnalysisResponse(data);
  } catch (error) {
    showMessage(`深度诊断失败：${error.message}`);
  } finally {
    dom.analyzeButton.disabled = false;
    dom.analyzeButton.textContent = "深度诊断";
  }
}

function applyDemoTrial(picked) {
  dom.subjectIdInput.value = picked.subjectId;
  dom.trialIdInput.value = picked.trialId;
  dom.targetEmotionSelect.value = picked.targetEmotion;
  dom.segmentNameInput.value = picked.segmentName;
  dom.expectedMomentInput.value = picked.expectedMoment;
  dom.creativeGoalInput.value = picked.creativeGoal;
  dom.keyAoiHitRateInput.value = picked.keyAoiHitRate;
  dom.referenceAoiHitRateInput.value = picked.referenceAoiHitRate;
  dom.offTargetRatioInput.value = picked.offTargetRatio;
  dom.cutRecoveryMsInput.value = picked.cutRecoveryMs;
  dom.userTextInput.value = picked.text;
  updateProviderSummary();
}

function applyRandomDemoTrial() {
  const picked = demoTrials[Math.floor(Math.random() * demoTrials.length)];
  applyDemoTrial(picked);
  showMessage("已经替换成一组示例输入，可以先跑基础联调，也可以直接做深度诊断。");
}

function applyScenario(kind) {
  const presets = {
    happy: demoTrials[0],
    surprise: demoTrials[1],
    calm: demoTrials[2],
  };
  applyDemoTrial(presets[kind]);
  showMessage("已根据场景填充推荐参数。你可以直接体验，也可以继续微调。");
}

async function copyReport() {
  if (!state.lastReportMarkdown) {
    showMessage("当前还没有可复制的深度诊断报告。");
    return;
  }
  try {
    await navigator.clipboard.writeText(state.lastReportMarkdown);
    showMessage("诊断报告已复制到剪贴板。");
  } catch (error) {
    showMessage(`复制失败：${error.message}`);
  }
}

function openGuide() {
  dom.guideDialog.showModal();
}

function closeGuide() {
  dom.guideDialog.close();
}

function maybeOpenGuideOnFirstVisit() {
  const seenKey = "emotion-puppet-guide-seen";
  if (!window.localStorage.getItem(seenKey)) {
    openGuide();
    window.localStorage.setItem(seenKey, "yes");
  }
}

function switchAvatarMode(mode) {
  state.avatarMode = mode;
  applyAvatarMode();

  if (mode === "audience_mirror" && !state.camera.stream) {
    showMessage("已切到面部镜像模式。建议同时开启摄像头，让虚拟人跟随你的表情变化。");
  } else if (mode === "creative_director") {
    showMessage("已切到虚拟导演模式。基础联调和深度诊断的结论会优先变成虚拟人的点评。");
  }
}

function bindEvents() {
  dom.form.addEventListener("submit", runOrchestrate);
  dom.refreshProvidersBtn.addEventListener("click", () => {
    fetchProviders().catch((error) => {
      showMessage(`能力检测失败：${error.message}`);
    });
  });
  dom.startCameraBtn.addEventListener("click", startCamera);
  dom.stopCameraBtn.addEventListener("click", stopCamera);
  dom.analyzeButton.addEventListener("click", runSegmentAnalysis);
  dom.demoButton.addEventListener("click", applyRandomDemoTrial);
  dom.copyReportBtn.addEventListener("click", copyReport);
  dom.scenarioHappy.addEventListener("click", () => applyScenario("happy"));
  dom.scenarioSurprise.addEventListener("click", () => applyScenario("surprise"));
  dom.scenarioCalm.addEventListener("click", () => applyScenario("calm"));
  dom.modeButtons.forEach((button) => {
    button.addEventListener("click", () => switchAvatarMode(button.dataset.avatarMode));
  });
  dom.targetEmotionSelect.addEventListener("change", () => {
    updateProviderSummary();
    summarizeCameraAlignment();
  });
  dom.llmProviderSelect.addEventListener("change", updateProviderSummary);
  dom.ttsProviderSelect.addEventListener("change", updateProviderSummary);
  dom.openGuideBtn.addEventListener("click", openGuide);
  dom.guideBtn.addEventListener("click", openGuide);
  dom.closeGuideBtn.addEventListener("click", closeGuide);
  dom.jumpControlBtn.addEventListener("click", () => {
    document.getElementById("controlSection").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  dom.guideDialog.addEventListener("click", (event) => {
    const rect = dom.guideDialog.getBoundingClientRect();
    const clickedInDialog =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!clickedInDialog) {
      closeGuide();
    }
  });
}

async function init() {
  bindEvents();
  updateProviderSummary();
  renderProbabilities([
    { emotion: "Happy", probability: 0.34 },
    { emotion: "Surprise", probability: 0.23 },
    { emotion: "Neutral", probability: 0.18 },
    { emotion: "Sad", probability: 0.11 },
  ]);
  renderProbabilities([], dom.cameraProbabilityList);
  renderDiagnosis(null, null);
  renderReportMarkdown("");
  applyAvatarMode();
  maybeOpenGuideOnFirstVisit();

  if (window.location.protocol === "file:") {
    showMessage("当前页面是通过 file:// 打开的。Live2D、摄像头模型和后端接口都会受限，请先启动本地服务，再访问 http://127.0.0.1:8000 。");
    return;
  }

  try {
    await fetchProviders();
  } catch (error) {
    showMessage(`还没有连上后端：${error.message}`);
  }
}

window.addEventListener("beforeunload", stopCamera);

init();
