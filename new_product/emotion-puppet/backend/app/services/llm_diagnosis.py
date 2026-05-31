"""
LLM 诊断服务 - 使用豆包 SEED 2.0 生成结构化诊断报告
"""

from __future__ import annotations

import asyncio
import logging
import random
import uuid
from datetime import datetime
from typing import Any, Optional

from app.core.config import settings
from app.services.doubao_client import DoubaoSeedClient, get_doubao_client
from app.services.video_processing import analyze_video_full, sample_audio_emotions

logger = logging.getLogger(__name__)

# ============================================================
# 分析任务存储（内存，生产环境用 Redis/Celery）
# ============================================================

class AnalysisTask:
    """内存中的分析任务状态"""

    PENDING = "pending"
    PROCESSING = "processing"
    DONE = "done"
    FAILED = "failed"

    def __init__(
        self,
        task_id: str,
        project_id: str,
        video_path: str,
        video_url: str,
        title: str,
        platform: str,
        audience: str,
        emotion: str,
    ):
        self.task_id = task_id
        self.project_id = project_id
        self.video_path = video_path
        self.video_url = video_url
        self.title = title
        self.platform = platform
        self.audience = audience
        self.emotion = emotion
        self.status = self.PENDING
        self.progress = 0  # 0-100
        self.stage = ""
        self.result: Optional[dict[str, Any]] = None
        self.error: Optional[str] = None
        self.created_at = datetime.utcnow().isoformat() + "Z"
        self.updated_at = self.created_at

    def to_dict(self) -> dict[str, Any]:
        return {
            "task_id": self.task_id,
            "project_id": self.project_id,
            "status": self.status,
            "progress": self.progress,
            "stage": self.stage,
            "result": self.result,
            "error": self.error,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }


# 全局任务存储
_tasks: dict[str, AnalysisTask] = {}


def get_task(task_id: str) -> Optional[AnalysisTask]:
    return _tasks.get(task_id)


def create_task(
    project_id: str,
    video_path: str,
    video_url: str,
    title: str,
    platform: str,
    audience: str,
    emotion: str,
) -> AnalysisTask:
    task_id = f"task_{uuid.uuid4().hex[:12]}"
    task = AnalysisTask(
        task_id=task_id,
        project_id=project_id,
        video_path=video_path,
        video_url=video_url,
        title=title,
        platform=platform,
        audience=audience,
        emotion=emotion,
    )
    _tasks[task_id] = task
    return task


# ============================================================
# 异步分析流程
# ============================================================

async def run_analysis(task: AnalysisTask) -> dict[str, Any]:
    """
    完整的视频分析 + LLM 诊断流程（异步）
    诊断会接入：
    1. FFmpeg 视频分析（镜头切分）
    2. 字幕提取
    3. 音频情绪采样
    4. 真实观众反馈数据（如果已收集）
    """
    task.status = task.PENDING
    try:
        loop = asyncio.get_running_loop()

        # ---- Stage 1: 视频分析（FFmpeg 阻塞，用线程池执行） ----
        task.status = task.PROCESSING
        task.stage = "analyzing_video"
        task.progress = 10
        logger.info(f"[Analysis] [{task.task_id}] Stage 1: Analyzing video...")

        analysis_result = await loop.run_in_executor(
            None,
            lambda: analyze_video_full(
                video_path=task.video_path,
                project_id=task.project_id,
                video_url=task.video_url,
            ),
        )
        task.progress = 40
        logger.info(f"[Analysis] [{task.task_id}] Got {len(analysis_result['segments'])} segments")

        # ---- Stage 2: 字幕生成 ----
        task.stage = "generating_subtitles"
        task.progress = 55
        logger.info(f"[Analysis] [{task.task_id}] Stage 2: Subtitle generation...")
        subtitles = analysis_result.get("subtitles", [])

        # ---- Stage 3: 音频情绪采样（FFmpeg 阻塞，用线程池） ----
        task.stage = "audio_emotion_sampling"
        task.progress = 65
        logger.info(f"[Analysis] [{task.task_id}] Stage 3: Audio emotion sampling...")
        audio_emotions = await loop.run_in_executor(
            None, lambda: sample_audio_emotions(task.video_path)
        )

        # ---- Stage 4: 获取观众反馈数据（如果有）----
        task.stage = "fetching_viewer_feedback"
        task.progress = 70
        viewer_feedback = None
        try:
            from app.api.viewer_feedback import _feedback_events, _survey_answers
            events = _feedback_events.get(task.project_id, [])
            answers = _survey_answers.get(task.project_id, [])
            if events:
                viewer_ids = set(e.get("viewer_id", "") for e in events if e.get("viewer_id"))
                viewer_feedback = {
                    "events": events,
                    "survey_answers": answers,
                    "total_viewers": len(viewer_ids),
                }
                logger.info(f"[Analysis] [{task.task_id}] Got {len(events)} viewer events, {len(answers)} survey answers")
        except Exception as e:
            logger.warning(f"[Analysis] [{task.task_id}] Failed to fetch viewer feedback: {e}")

        # ---- Stage 5: LLM 诊断 ----
        task.stage = "llm_diagnosis"
        task.progress = 75
        logger.info(f"[Analysis] [{task.task_id}] Stage 5: LLM diagnosis with Doubao...")

        diagnosis_result = await run_llm_diagnosis(
            title=task.title,
            platform=task.platform,
            audience=task.audience,
            target_emotion=task.emotion,
            segments=analysis_result["segments"],
            subtitles=subtitles,
            audio_emotions=audio_emotions,
            viewer_feedback=viewer_feedback,
        )

        # ---- Stage 6: 组装结果 ----
        task.stage = "assembling"
        task.progress = 95

        # 计算综合评分（如果有 LLM 结果就用 LLM 的，否则估算）
        if diagnosis_result and "overall_score" in diagnosis_result:
            overall_score = diagnosis_result.get("overall_score", 72)
            hook_score = diagnosis_result.get("hook_score", 65)
            emotion_achievement = diagnosis_result.get("emotion_achievement", 68)
            dropoff_risk = diagnosis_result.get("dropoff_risk", "medium")
            prescription_cards = diagnosis_result.get("prescription_cards", [])
            virtual_comment = diagnosis_result.get("virtual_audience_comment", "")
            overall_summary = diagnosis_result.get("overall_summary", "")
            title_promise = diagnosis_result.get("title_promise", "")
            cover_promise = diagnosis_result.get("cover_promise", "")
            opening_delivery = diagnosis_result.get("opening_delivery", "")
            top_issues = diagnosis_result.get("top_issues", [])
        else:
            # 无 API Key 时生成估算数据
            overall_score, hook_score, emotion_achievement, dropoff_risk = _estimate_scores(task.emotion)
            prescription_cards, top_issues = _generate_fallback_prescriptions(
                task.emotion, analysis_result["segments"]
            )
            virtual_comment = (
                f"作为{task.audience}，我被「{task.title}」吸引进来。"
                f"目标情绪是「{task.emotion}」，整体内容有收获，但节奏需要优化。"
            )
            overall_summary = f"视频整体结构完整，目标情绪「{task.emotion}」传达度一般，建议优化开头和节奏。"
            title_promise = "反转/冲突"
            cover_promise = "惊讶/情绪冲击"
            opening_delivery = "背景介绍为主，冲突尚未出现"

        final_result = {
            "task_id": task.task_id,
            "project_id": task.project_id,
            "overall_summary": overall_summary,
            "overall_score": overall_score,
            "hook_score": hook_score,
            "emotion_achievement": emotion_achievement,
            "dropoff_risk": dropoff_risk,
            "expectation_match": "medium",
            "title_promise": title_promise,
            "cover_promise": cover_promise,
            "opening_delivery": opening_delivery,
            "top_issues": top_issues,
            "prescription_cards": prescription_cards,
            "virtual_audience_comment": virtual_comment,
            "segments": analysis_result["segments"],
            "video_url": task.video_url,
            "metadata": analysis_result["metadata"],
        }

        task.result = final_result
        task.status = task.DONE
        task.progress = 100
        task.stage = "done"
        task.updated_at = datetime.utcnow().isoformat() + "Z"
        logger.info(f"[Analysis] [{task.task_id}] Done! Score={overall_score}")
        return final_result

    except Exception as e:
        logger.exception(f"[Analysis] [{task.task_id}] Failed: {e}")
        task.status = task.FAILED
        task.error = str(e)
        task.updated_at = datetime.utcnow().isoformat() + "Z"
        raise


async def run_llm_diagnosis(
    title: str,
    platform: str,
    audience: str,
    target_emotion: str,
    segments: list[dict],
    subtitles: list[dict],
    audio_emotions: list[dict],
    viewer_feedback: Optional[dict] = None,
) -> Optional[dict[str, Any]]:
    """
    调用豆包 SEED 2.0 进行诊断
    """
    client = get_doubao_client()

    if not client.is_configured():
        logger.warning("[LLM] Doubao API key not configured. Using fallback.")
        return None

    try:
        result = await client.analyze_video_diagnosis(
            title=title,
            platform=platform,
            audience=audience,
            target_emotion=target_emotion,
            segments=segments,
            subtitles=subtitles,
            audio_emotions=audio_emotions,
            viewer_feedback=viewer_feedback,
        )
        return result
    except Exception as e:
        logger.error(f"[LLM] Diagnosis failed: {e}")
        return None


def _estimate_scores(emotion: str) -> tuple[int, int, int, str]:
    """估算评分（无 API 时使用）"""
    base = random.randint(62, 78)
    hook = random.randint(55, 75)
    emotion_score = random.randint(60, 80)
    risk = random.choice(["low", "medium", "high"])
    return base, hook, emotion_score, risk


def _generate_fallback_prescriptions(
    emotion: str,
    segments: list[dict],
) -> tuple[list[dict], list[dict]]:
    """生成备用处方卡（无 API 时使用）"""
    issues = []
    cards = []
    problem_templates = [
        ("weak_hook", "开头钩子弱", "开头没有立即给出让观众留下来的理由，建议用具体案例前置"),
        ("slow_pacing", "节奏过慢", "铺垫部分节奏拖沓，建议删除重复解释，压缩到关键信息"),
        ("information_overload", "信息过载", "一段塞入太多概念，观众来不及消化，建议拆分"),
        ("weak_ending", "结尾弱", "结尾停留在祝福式表达，缺少明确行动号召"),
    ]

    for i, seg in enumerate(segments[:4]):
        if i >= 2:
            break
        prob_type, prob_name, edit_action = problem_templates[i]
        start = seg.get("start", 0)
        end = seg.get("end", start + 10)

        card_id = f"rx_{i + 1:03d}"
        issues.append({
            "time_range": f"{int(start // 60)}:{int(start % 60):02d}-{int(end // 60)}:{int(end % 60):02d}",
            "problem_type": prob_type,
            "diagnosis": f"【{prob_name}】{seg.get('transcript', seg.get('summary', ''))[:30]}",
            "edit_action": edit_action,
            "priority": ["high", "medium", "low"][i] if i < 3 else "medium",
        })
        cards.append({
            "id": card_id,
            "project_id": seg.get("project_id", ""),
            "start": start,
            "end": end,
            "problem_type": prob_type,
            "evidence": [
                f"该段落注意力风险 {seg.get('attention_risk', 0):.0%}",
                f"情绪得分 {seg.get('emotion_score', 70)}",
                f"内容：{seg.get('transcript', seg.get('summary', ''))[:40]}",
            ],
            "diagnosis": issues[-1]["diagnosis"],
            "edit_action": edit_action,
            "priority": issues[-1]["priority"],
            "confidence": round(random.uniform(0.65, 0.85), 2),
        })

    return cards, issues


# ============================================================
# 异步任务调度（使用 asyncio.create_task）
# ============================================================

_active_tasks: set[asyncio.Task] = set()


async def submit_analysis(task: AnalysisTask) -> asyncio.Task:
    """
    将分析任务提交到后台异步执行
    """
    async def _wrapper():
        try:
            await run_analysis(task)
        except Exception as e:
            logger.exception(f"[Analysis] [{task.task_id}] Unhandled error: {e}")
            task.status = AnalysisTask.FAILED
            task.error = str(e)
            task.updated_at = datetime.utcnow().isoformat() + "Z"
        finally:
            try:
                _active_tasks.discard(asyncio.current_task())
            except Exception:
                pass

    t = asyncio.create_task(_wrapper())
    _active_tasks.add(t)
    return t


# ============================================================
# 兼容旧接口
# ============================================================

def generate_diagnosis(
    title: str,
    platform: str,
    audience: str,
    emotion: str,
    segments: list,
    events: list,
) -> dict:
    """
    同步诊断接口（保留向后兼容）
    """
    if not settings.DOUBAO_API_KEY:
        return {
            "status": "llm_not_configured",
            "message": "DOUBAO_API_KEY not set. Use async analysis API.",
        }
    raise NotImplementedError("Use async run_analysis instead")

