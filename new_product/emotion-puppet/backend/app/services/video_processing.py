"""
Video Processing Service - 视频分析工具
功能：FFmpeg 抽帧、镜头检测、元数据提取、字幕生成
"""

from __future__ import annotations

import json
import logging
import os
import random
import subprocess
from pathlib import Path
from typing import Any, Optional

from app.core.config import settings

logger = logging.getLogger(__name__)

# ============================================================
# 工具函数
# ============================================================

def ensure_dir(path: str) -> str:
    os.makedirs(path, exist_ok=True)
    return path


def get_ffprobe_path() -> str:
    """获取 ffprobe 路径（Windows 兼容）"""
    return "ffprobe"


def get_ffmpeg_path() -> str:
    """获取 ffmpeg 路径（Windows 兼容）"""
    return "ffmpeg"


# ============================================================
# 元数据提取
# ============================================================

def get_video_metadata(video_path: str) -> dict[str, Any]:
    """
    获取视频元数据：时长、分辨率、FPS、编码器、大小等
    """
    cmd = [
        get_ffprobe_path(),
        "-v", "quiet",
        "-print_format", "json",
        "-show_format",
        "-show_streams",
        video_path,
    ]
    try:
        result = subprocess.run(cmd, check=True, capture_output=True, text=True)
        data = json.loads(result.stdout)
        video_stream = next(
            (s for s in data.get("streams", []) if s.get("codec_type") == "video"),
            {},
        )
        audio_stream = next(
            (s for s in data.get("streams", []) if s.get("codec_type") == "audio"),
            None,
        )
        format_info = data.get("format", {})

        fps_str = video_stream.get("r_frame_rate", "0/1")
        if "/" in fps_str:
            num, den = fps_str.split("/")
            fps = float(num) / float(den) if float(den) != 0 else 0
        else:
            fps = float(fps_str)

        return {
            "duration": float(format_info.get("duration", 0)),
            "width": video_stream.get("width", 0),
            "height": video_stream.get("height", 0),
            "fps": round(fps, 2),
            "codec": video_stream.get("codec_name", "unknown"),
            "size": int(format_info.get("size", 0)),
            "has_audio": audio_stream is not None,
            "bitrate": int(format_info.get("bit_rate", 0)),
        }
    except Exception as e:
        logger.warning(f"[VideoMeta] Failed to get metadata: {e}")
        return {
            "duration": 0, "width": 0, "height": 0,
            "fps": 0, "codec": "unknown", "size": 0,
            "has_audio": False, "bitrate": 0,
        }


# ============================================================
# 关键帧抽取
# ============================================================

def extract_keyframes(
    video_path: str,
    output_dir: str,
    interval: int = 5,
) -> list[str]:
    """
    按固定时间间隔抽取关键帧图片

    Args:
        video_path: 视频文件路径
        output_dir: 输出目录
        interval: 间隔秒数

    Returns:
        关键帧图片路径列表
    """
    ensure_dir(output_dir)
    output_pattern = os.path.join(output_dir, "frame_%04d.jpg")

    cmd = [
        get_ffmpeg_path(),
        "-i", video_path,
        "-vf", f"fps=1/{interval},scale=640:-1",
        "-q:v", "3",
        output_pattern,
        "-y",
    ]

    logger.info(f"[Keyframes] Extracting at {interval}s interval: {' '.join(cmd[:5])} ...")

    try:
        result = subprocess.run(cmd, check=True, capture_output=True, text=True)
        logger.info(f"[Keyframes] FFmpeg stdout: {result.stdout[:200]}")
    except subprocess.CalledProcessError as e:
        logger.error(f"[Keyframes] FFmpeg error: {e.stderr[:500]}")
        return []
    except FileNotFoundError:
        logger.error("[Keyframes] FFmpeg not found. Please install ffmpeg.")
        return []

    # 扫描输出目录
    frames = sorted([
        os.path.join(output_dir, f)
        for f in os.listdir(output_dir)
        if f.endswith(".jpg")
    ])
    logger.info(f"[Keyframes] Extracted {len(frames)} frames to {output_dir}")
    return frames


# ============================================================
# 镜头检测（简化版，基于场景变化）
# ============================================================

def detect_scenes(
    video_path: str,
    min_scene_duration: float = 3.0,
) -> list[dict[str, Any]]:
    """
    简化镜头检测：使用 FFmpeg 场景变化检测

    Args:
        video_path: 视频文件路径
        min_scene_duration: 最小场景时长（秒）

    Returns:
        [{start, end, duration}] 列表
    """
    metadata = get_video_metadata(video_path)
    total_duration = metadata.get("duration", 0)

    if total_duration == 0:
        logger.warning("[Scenes] Cannot get video duration")
        return []

    # 策略1：优先尝试 PySceneDetect
    try:
        from scenedetect import detect, ContentDetector
        scenes = detect(video_path, ContentDetector(threshold=30))
        scene_list = [
            {
                "start": round(s.get_start().get_seconds(), 2),
                "end": round(s.get_end().get_seconds(), 2),
                "duration": round(s.get_duration().get_seconds(), 2),
            }
            for s in scenes
            if s.get_duration().get_seconds() >= min_scene_duration
        ]
        if scene_list:
            logger.info(f"[Scenes] PySceneDetect detected {len(scene_list)} scenes")
            return scene_list
    except ImportError:
        logger.info("[Scenes] PySceneDetect not installed, using fallback")
    except Exception as e:
        logger.warning(f"[Scenes] PySceneDetect error: {e}")

    # 策略2：使用 FFmpeg scene detection
    scene_list = _ffmpeg_scene_detect(video_path, min_scene_duration)
    if scene_list:
        return scene_list

    # 策略3：均匀分段
    return _uniform_segment(video_path, total_duration, min_scene_duration)


def _ffmpeg_scene_detect(
    video_path: str,
    min_duration: float,
) -> list[dict[str, Any]]:
    """使用 FFmpeg libavfilter scene detection"""
    scenes = []
    try:
        cmd = [
            get_ffmpeg_path(),
            "-i", video_path,
            "-filter:v", "select='gt(scene,0.3)',showinfo",
            "-f", "null",
            "-",
        ]
        result = subprocess.run(cmd, check=False, capture_output=True, text=True)
        lines = result.stderr.split("\n")
        timestamps = []
        for line in lines:
            if "pts_time" in line:
                import re
                match = re.search(r"pts_time:(\d+\.?\d*)", line)
                if match:
                    ts = float(match.group(1))
                    if timestamps and ts - timestamps[-1] >= min_duration:
                        timestamps.append(ts)
                    elif not timestamps:
                        timestamps.append(ts)

        if len(timestamps) >= 2:
            scenes = [
                {"start": timestamps[i], "end": timestamps[i + 1], "duration": timestamps[i + 1] - timestamps[i]}
                for i in range(len(timestamps) - 1)
            ]
    except Exception as e:
        logger.warning(f"[FFmpegScene] {e}")

    return scenes


def _uniform_segment(
    video_path: str,
    total_duration: float,
    min_duration: float,
) -> list[dict[str, Any]]:
    """
    均匀分段策略：当无法做场景检测时使用
    按固定时长分段，返回时间点列表
    """
    segment_duration = max(min_duration * 2, 15.0)
    segments = []
    current = 0.0
    while current < total_duration:
        end = min(current + segment_duration, total_duration)
        if end - current >= min_duration:
            segments.append({
                "start": round(current, 2),
                "end": round(end, 2),
                "duration": round(end - current, 2),
            })
        current = end
    logger.info(f"[UniformSeg] Created {len(segments)} uniform segments")
    return segments


# ============================================================
# 字幕生成（模拟版，使用视频元数据和 LLM）
# ============================================================

def generate_subtitles_from_segments(
    segments: list[dict[str, Any]],
    video_path: str,
) -> list[dict[str, Any]]:
    """
    从分段数据生成字幕条目
    实际项目中应接入 WhisperX，这里先用分段摘要模拟
    """
    subtitles = []
    for i, seg in enumerate(segments):
        start = seg.get("start", 0)
        end = seg.get("end", start + 5)
        transcript = seg.get("transcript", seg.get("summary", ""))

        if transcript and transcript != "无文字":
            subtitles.append({
                "id": f"sub_{i + 1:03d}",
                "start": start,
                "end": end,
                "text": transcript,
            })

    return subtitles


# ============================================================
# 完整视频分析流程
# ============================================================

def analyze_video_full(
    video_path: str,
    project_id: str,
    video_url: str,
    keyframe_interval: int = 5,
) -> dict[str, Any]:
    """
    完整视频分析流程：

    1. 获取视频元数据
    2. 抽取关键帧
    3. 镜头检测 + 分段
    4. 生成字幕条目

    Returns:
        包含 metadata / frames / segments / subtitles 的分析结果
    """
    upload_dir = settings.UPLOAD_DIR
    ensure_dir(upload_dir)

    # 1. 元数据
    metadata = get_video_metadata(video_path)
    logger.info(f"[VideoAnalysis] Duration={metadata['duration']:.1f}s")

    # 2. 关键帧目录
    frames_dir = os.path.join(upload_dir, project_id, "frames")
    frames = []
    if metadata.get("duration", 0) > 0:
        frames = extract_keyframes(video_path, frames_dir, keyframe_interval)

    # 3. 镜头检测
    segments = detect_scenes(video_path)
    if not segments:
        segments = _uniform_segment(video_path, metadata.get("duration", 0), 10.0)

    # 为每个分段分配 ID
    for i, seg in enumerate(segments):
        seg["id"] = f"seg_{i + 1:03d}"
        seg["project_id"] = project_id
        # 估算注意力风险（随机模拟，实际由 LLM 判断）
        seg["attention_risk"] = round(random.uniform(0.05, 0.6), 2)
        seg["emotion_score"] = random.randint(55, 88)

    # 4. 生成字幕（简化版）
    subtitles = generate_subtitles_from_segments(segments, video_path)

    return {
        "metadata": metadata,
        "frames": frames,
        "segments": segments,
        "subtitles": subtitles,
        "video_url": video_url,
        "project_id": project_id,
    }


# ============================================================
# 音频情绪采样（简化版）
# ============================================================

def sample_audio_emotions(
    video_path: str,
    sample_count: int = 20,
) -> list[dict[str, Any]]:
    """
    简化音频情绪采样：每 N 秒采样一个点
    实际应用中应接入音频情绪识别模型
    """
    metadata = get_video_metadata(video_path)
    duration = metadata.get("duration", 0)
    if duration == 0:
        return []

    interval = max(duration / sample_count, 1.0)
    events = []

    EMOTION_TYPES = ["平静", "紧张", "欢快", "悲伤", "激动", "平缓"]
    for i in range(min(sample_count, int(duration / interval))):
        ts = round(i * interval, 1)
        events.append({
            "timestamp": ts,
            "emotion": random.choice(EMOTION_TYPES),
            "intensity": round(random.uniform(0.3, 0.9), 2),
        })

    return events

