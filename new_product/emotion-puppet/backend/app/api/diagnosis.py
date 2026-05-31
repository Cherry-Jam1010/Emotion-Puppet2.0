"""
Diagnosis API - 获取诊断结果（支持真实分析和 Mock fallback）
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException
from app.schemas.diagnosis import DiagnosisReport
from app.services.llm_diagnosis import get_task, AnalysisTask

router = APIRouter()

# Mock 诊断报告（仅在无真实数据时使用）
MOCK_DIAGNOSIS_REPORT = {
    "overall_summary": "视频整体结构完整，目标情绪达成度 68%，主要问题集中在开头钩子不足和中间节奏偏慢。",
    "overall_score": 72,
    "hook_score": 61,
    "emotion_achievement": 68,
    "dropoff_risk": "medium",
    "expectation_match": "medium",
    "title_promise": "反转/冲突",
    "cover_promise": "惊讶/情绪冲击",
    "opening_delivery": "背景解释为主，冲突尚未出现",
    "top_issues": [
        {"time_range": "0:00-0:10", "problem_type": "weak_hook", "diagnosis": "开头没有兑现承诺", "edit_action": "将挫折经历前置", "priority": "high"},
        {"time_range": "0:45-1:10", "problem_type": "slow_pacing", "diagnosis": "铺垫段落节奏过慢", "edit_action": "删除重复解释", "priority": "high"},
        {"time_range": "1:10-1:35", "problem_type": "information_overload", "diagnosis": "三个概念一次性抛出", "edit_action": "拆分为三段配案例", "priority": "medium"},
    ],
    "prescription_cards": [
        {"id": "rx_001", "project_id": "proj_demo_001", "start": 0, "end": 10, "problem_type": "weak_hook", "evidence": ["开头承诺了改变人生，但没有立即给出理由", "观众反馈显示想继续看集中在3s之后"], "diagnosis": "开头没有及时兑现标题承诺", "edit_action": "将挫折经历前置到0:03", "priority": "high", "confidence": 0.82},
        {"id": "rx_002", "project_id": "proj_demo_001", "start": 45, "end": 70, "problem_type": "slow_pacing", "evidence": ["注意力风险达到0.55", "有观众反馈铺垫太长"], "diagnosis": "过渡节奏过慢", "edit_action": "删除重复解释，将核心概念前置", "priority": "high", "confidence": 0.79},
        {"id": "rx_003", "project_id": "proj_demo_001", "start": 70, "end": 95, "problem_type": "information_overload", "evidence": ["3分钟讲完三个概念", "观众反馈三个步骤关系不清"], "diagnosis": "概念一次性抛出，观众来不及消化", "edit_action": "拆分为三段，每段配一个生活案例", "priority": "medium", "confidence": 0.74},
        {"id": "rx_004", "project_id": "proj_demo_001", "start": 150, "end": 180, "problem_type": "missing_cta", "evidence": ["结尾没有明确行动号召", "评论区出现方法是否有效的质疑"], "diagnosis": "结尾停留在祝福式表达", "edit_action": "增加明确行动号召", "priority": "medium", "confidence": 0.68},
    ],
    "virtual_audience_comment": "作为路人观众，我被标题吸引进来，但开头让我有点失望。前半段节奏有点慢，结尾不知道该做什么。",
    "segments": [
        {"id": "seg_001", "project_id": "proj_demo_001", "start": 0, "end": 10, "pace_score": 0.75, "attention_risk": 0.2, "emotion_score": 78},
        {"id": "seg_002", "project_id": "proj_demo_001", "start": 10, "end": 25, "pace_score": 0.5, "attention_risk": 0.4, "emotion_score": 62, "problem_type": "weak_hook"},
        {"id": "seg_003", "project_id": "proj_demo_001", "start": 25, "end": 45, "pace_score": 0.65, "attention_risk": 0.15, "emotion_score": 71},
        {"id": "seg_004", "project_id": "proj_demo_001", "start": 45, "end": 70, "pace_score": 0.45, "attention_risk": 0.55, "emotion_score": 58, "problem_type": "slow_pacing"},
        {"id": "seg_005", "project_id": "proj_demo_001", "start": 70, "end": 95, "pace_score": 0.7, "attention_risk": 0.25, "emotion_score": 73},
        {"id": "seg_006", "project_id": "proj_demo_001", "start": 95, "end": 120, "pace_score": 0.6, "attention_risk": 0.3, "emotion_score": 69},
        {"id": "seg_007", "project_id": "proj_demo_001", "start": 120, "end": 150, "pace_score": 0.72, "attention_risk": 0.1, "emotion_score": 82},
        {"id": "seg_008", "project_id": "proj_demo_001", "start": 150, "end": 180, "pace_score": 0.78, "attention_risk": 0.05, "emotion_score": 85},
    ],
}


@router.get("/projects/{project_id}/diagnosis", response_model=DiagnosisReport)
async def get_diagnosis(project_id: str, task_id: str = None):
    """
    获取诊断结果。

    优先级：
    1. 如果传入了 task_id，返回该任务的分析结果
    2. 否则遍历所有任务，查找该项目的最新完成任务
    3. 都找不到则返回 Mock 数据
    """
    # 策略1：按 task_id 查找
    if task_id:
        task = get_task(task_id)
        if task and task.project_id == project_id:
            if task.status == AnalysisTask.DONE and task.result:
                return task.result
            elif task.status == AnalysisTask.PROCESSING or task.status == AnalysisTask.PENDING:
                raise HTTPException(status_code=202, detail="Analysis in progress")
            elif task.status == AnalysisTask.FAILED:
                raise HTTPException(status_code=500, detail=f"Analysis failed: {task.error}")

    # 策略2：查找该项目的最新完成任务
    # （内存中扫描，找到 project_id 匹配且 done 的任务）
    from app.services.llm_diagnosis import _tasks
    for t in sorted(_tasks.values(), key=lambda x: x.task_id, reverse=True):
        if t.project_id == project_id and t.status == AnalysisTask.DONE and t.result:
            return t.result

    # 兜底：返回 Mock 数据
    return MOCK_DIAGNOSIS_REPORT
