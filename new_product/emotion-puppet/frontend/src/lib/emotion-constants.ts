/**
 * Emotion Puppet - 统一情绪常量
 * 情绪类型、颜色、标签、Emoji 在全应用唯一定义
 */

export type EmotionType = 'angry' | 'disgust' | 'fear' | 'happy' | 'sad' | 'surprise' | 'neutral';

export const EMOTION_COLORS: Record<EmotionType, string> = {
  angry: '#F25C54',
  disgust: '#8B5CF6',
  fear: '#F59E0B',
  happy: '#10B981',
  sad: '#3B82F6',
  surprise: '#EC4899',
  neutral: '#94A3B8',
};

export const EMOTION_LABELS: Record<EmotionType, string> = {
  angry: '愤怒',
  disgust: '厌恶',
  fear: '恐惧',
  happy: '开心',
  sad: '悲伤',
  surprise: '惊讶',
  neutral: '中性',
};

export const EMOTION_ICONS: Record<EmotionType, string> = {
  angry: '😠',
  disgust: '🤢',
  fear: '😨',
  happy: '😊',
  sad: '😢',
  surprise: '😲',
  neutral: '😐',
};

export const EMOTION_KEYS: EmotionType[] = ['angry', 'disgust', 'fear', 'happy', 'sad', 'surprise', 'neutral'];

/** 按强度排序（用于柱状图展示） */
export function sortEmotionsByValue(
  emotions: Record<string, number>
): Array<{ key: EmotionType; value: number }> {
  return EMOTION_KEYS.map((k) => ({ key: k, value: emotions[k] ?? 0 }))
    .sort((a, b) => b.value - a.value);
}

/** 获取主导情绪 */
export function getDominantEmotion(emotions: Record<string, number>): EmotionType {
  let best: EmotionType = 'neutral';
  let maxVal = -1;
  for (const [k, v] of Object.entries(emotions)) {
    if (v > maxVal) {
      maxVal = v;
      best = k as EmotionType;
    }
  }
  return best;
}

/** 获取某情绪的十六进制颜色（带默认值） */
export function emotionColor(key: string): string {
  return EMOTION_COLORS[key as EmotionType] ?? '#94A3B8';
}

/** 获取某情绪的中文标签（带默认值） */
export function emotionLabel(key: string): string {
  return EMOTION_LABELS[key as EmotionType] ?? key;
}

/** 获取某情绪的 Emoji（带默认值） */
export function emotionIcon(key: string): string {
  return EMOTION_ICONS[key as EmotionType] ?? '😐';
}
