from __future__ import annotations

from typing import Dict, List, Optional


EMOTION_ALIASES = {
    "anger": "Anger",
    "angry": "Anger",
    "愤怒": "Anger",
    "disgust": "Disgust",
    "厌恶": "Disgust",
    "fear": "Fear",
    "scared": "Fear",
    "恐惧": "Fear",
    "happy": "Happy",
    "joy": "Happy",
    "快乐": "Happy",
    "neutral": "Neutral",
    "平静": "Neutral",
    "中性": "Neutral",
    "sad": "Sad",
    "sadness": "Sad",
    "悲伤": "Sad",
    "surprise": "Surprise",
    "surprised": "Surprise",
    "惊讶": "Surprise",
}

EMOTION_DISPLAY = {
    "Anger": "愤怒",
    "Disgust": "厌恶",
    "Fear": "恐惧",
    "Happy": "快乐",
    "Neutral": "平静",
    "Sad": "悲伤",
    "Surprise": "惊讶",
}


def normalize_target_emotion(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if cleaned in EMOTION_DISPLAY:
        return cleaned
    return EMOTION_ALIASES.get(cleaned.lower())


def display_emotion(emotion: Optional[str]) -> str:
    if not emotion:
        return "未设置"
    return EMOTION_DISPLAY.get(emotion, emotion)


def probability_map(probabilities: List[Dict[str, float]]) -> Dict[str, float]:
    return {
        str(item["emotion"]): float(item["probability"])
        for item in probabilities
    }


def rank_of_emotion(probabilities: List[Dict[str, float]], target_emotion: str) -> int:
    for idx, item in enumerate(probabilities, start=1):
        if item["emotion"] == target_emotion:
            return idx
    return len(probabilities) + 1


def build_window_diagnostics(
    window_summaries: List[Dict[str, object]],
    target_emotion: Optional[str],
) -> List[Dict[str, object]]:
    diagnostics: List[Dict[str, object]] = []
    if not target_emotion:
        return diagnostics

    for summary in window_summaries:
        ranked_probs = summary.get("probabilities", [])
        if not isinstance(ranked_probs, list):
            continue
        prob_map = probability_map(ranked_probs)
        target_probability = float(prob_map.get(target_emotion, 0.0))
        confidence = float(summary.get("confidence", 0.0))
        dominant_emotion = str(summary.get("dominant_emotion", "Unknown"))
        match_gap = max(0.0, confidence - target_probability)
        if dominant_emotion == target_emotion and target_probability >= 0.40:
            status = "pass"
            note = "这一时间窗已经稳定落在目标情绪上。"
        elif target_probability >= 0.28:
            status = "borderline"
            note = "这一时间窗接近目标情绪，但峰值还不够稳定。"
        else:
            status = "fail"
            note = "这一时间窗没有形成足够清晰的目标情绪。"

        diagnostics.append(
            {
                "window_index": int(summary.get("window_index", 0)),
                "start_index": int(summary.get("start_index", 0)),
                "end_index": int(summary.get("end_index", 0)),
                "dominant_emotion": dominant_emotion,
                "confidence": confidence,
                "target_probability": target_probability,
                "match_gap": match_gap,
                "status": status,
                "note": note,
            }
        )

    return diagnostics


def build_target_evaluation(
    dominant_emotion: str,
    probabilities: List[Dict[str, float]],
    stability: float,
    window_summaries: List[Dict[str, object]],
    target_emotion: Optional[str],
) -> Dict[str, object]:
    if not target_emotion:
        return {
            "target_emotion": None,
            "target_match_score": None,
            "target_rank": None,
            "elicitation_gap": None,
            "success": None,
            "status": "not_requested",
            "summary": "当前请求没有设置目标情绪，系统仅返回实际识别结果。",
            "needs_gaze_followup": False,
            "failed_window_count": 0,
            "window_diagnostics": [],
        }

    probs = probability_map(probabilities)
    target_match_score = float(probs.get(target_emotion, 0.0))
    dominant_score = float(probabilities[0]["probability"]) if probabilities else 0.0
    target_rank = rank_of_emotion(probabilities, target_emotion)
    elicitation_gap = max(0.0, dominant_score - target_match_score)
    success = (
        dominant_emotion == target_emotion
        and target_match_score >= 0.40
        and stability >= 0.08
    ) or (
        target_match_score >= 0.48
        and elicitation_gap <= 0.05
    )

    window_diagnostics = build_window_diagnostics(window_summaries, target_emotion)
    failed_window_count = sum(1 for item in window_diagnostics if item["status"] == "fail")

    if success:
        status = "matched"
        summary = (
            f"目标情绪“{display_emotion(target_emotion)}”已经被较稳定地激发出来，"
            f"当前主导情绪与创作目标一致。"
        )
    elif target_rank == 1:
        status = "weak_match"
        summary = (
            f"目标情绪“{display_emotion(target_emotion)}”虽然排在第一位，"
            "但强度或稳定性不足，还没有形成足够明确的情绪峰值。"
        )
    else:
        status = "mismatch"
        summary = (
            f"目标情绪“{display_emotion(target_emotion)}”没有成为主导情绪，"
            f"当前结果更偏向“{display_emotion(dominant_emotion)}”。"
        )

    return {
        "target_emotion": target_emotion,
        "target_match_score": target_match_score,
        "target_rank": target_rank,
        "elicitation_gap": elicitation_gap,
        "success": success,
        "status": status,
        "summary": summary,
        "needs_gaze_followup": not success,
        "failed_window_count": failed_window_count,
        "window_diagnostics": window_diagnostics,
    }


def _base_issue_from_emotions(
    target_emotion: str,
    dominant_emotion: str,
    target_match_score: float,
    stability: float,
    valence: float,
    arousal: float,
    target_affect: Dict[str, float],
    probs: Dict[str, float],
) -> str:
    if dominant_emotion != target_emotion and probs.get("Neutral", 0.0) >= 0.24:
        return "整体偏中性观看，目标情绪没有被有效点燃。"
    if target_affect["arousal"] >= 0.65 and arousal <= target_affect["arousal"] - 0.20:
        return "目标情绪需要更高唤醒度，但当前片段的节奏和刺激强度偏弱。"
    if dominant_emotion != target_emotion and target_match_score <= 0.22:
        return f"目标情绪被“{display_emotion(dominant_emotion)}”方向明显抢占。"
    if stability < 0.08:
        return "情绪线索不够稳定，片段内部可能存在相互抵消的镜头或节奏。"
    if target_affect["valence"] > 0 and valence < target_affect["valence"] - 0.35:
        return "正向情绪建立不足，观众更像是在理解信息而不是进入情绪峰值。"
    if target_affect["valence"] < 0 and valence > target_affect["valence"] + 0.35:
        return "负向情绪没有真正压下来，情绪方向偏得过于温和。"
    return "目标情绪有被触发，但峰值不够高，关键时刻还缺少更明确的引导。"


def _issue_from_gaze(gaze_summary: Dict[str, float]) -> Optional[str]:
    key_aoi_hit_rate = float(gaze_summary.get("key_aoi_hit_rate", -1.0))
    reference_aoi_hit_rate = float(gaze_summary.get("reference_aoi_hit_rate", -1.0))
    cut_recovery_ms = float(gaze_summary.get("cut_recovery_ms", -1.0))
    off_target_ratio = float(gaze_summary.get("off_target_ratio", -1.0))

    if key_aoi_hit_rate >= 0.0 and key_aoi_hit_rate < 0.45:
        return "眼动显示关键主体命中率偏低，观众可能没有在笑点或关键反应上聚焦。"
    if (
        key_aoi_hit_rate >= 0.0
        and reference_aoi_hit_rate >= 0.0
        and key_aoi_hit_rate + 0.12 < reference_aoi_hit_rate
    ):
        return "眼动显示当前版本对关键主体的吸引力弱于参考片段，镜头组织可能需要调整。"
    if cut_recovery_ms >= 0.0 and cut_recovery_ms > 500:
        return "切镜后的注视恢复较慢，说明剪辑切换可能打断了观众的理解链。"
    if off_target_ratio >= 0.36:
        return "观众注意力较多落在非目标区域，背景干扰或构图竞争可能过强。"
    return None


def build_diagnosis(
    emotion_info: Dict[str, object],
    target_evaluation: Dict[str, object],
    emotion_affect: Dict[str, Dict[str, float]],
    gaze_summary: Optional[Dict[str, float]] = None,
) -> Dict[str, object]:
    if not target_evaluation["target_emotion"]:
        return {
            "stage": "eeg_only",
            "primary_issue": "当前只做情绪识别，尚未进入目标情绪诊断模式。",
            "secondary_issue": None,
            "evidence": ["设置目标情绪后，系统才能判断是否成功激发预期情绪。"],
            "recommendations": ["下一步先为每个片段标注目标情绪，再比较识别结果与目标是否一致。"],
            "followup_actions": ["为视频片段补充目标情绪标签。"],
            "failure_windows": [],
        }

    target_emotion = str(target_evaluation["target_emotion"])
    dominant_emotion = str(emotion_info["dominant_emotion"])
    probabilities = emotion_info["probabilities"]
    probs = probability_map(probabilities)
    target_affect = emotion_affect[target_emotion]
    primary_issue = _base_issue_from_emotions(
        target_emotion=target_emotion,
        dominant_emotion=dominant_emotion,
        target_match_score=float(target_evaluation["target_match_score"] or 0.0),
        stability=float(emotion_info["stability"]),
        valence=float(emotion_info["valence"]),
        arousal=float(emotion_info["arousal"]),
        target_affect=target_affect,
        probs=probs,
    )
    gaze_issue = _issue_from_gaze(gaze_summary or {}) if gaze_summary else None
    if gaze_issue:
        primary_issue = gaze_issue

    failure_windows = sorted(
        target_evaluation["window_diagnostics"],
        key=lambda item: (item["status"] != "fail", item["target_probability"]),
    )[:5]
    failed_window_count = int(target_evaluation["failed_window_count"])

    if failed_window_count >= max(2, len(target_evaluation["window_diagnostics"]) // 2):
        secondary_issue = "问题不是只出在一个瞬间，更像是整段铺垫到释放的链路都偏弱。"
    elif failed_window_count > 0:
        secondary_issue = "问题集中在少数关键时间窗，优先回看镜头切换点和包袱揭示点。"
    else:
        secondary_issue = "整体接近成功，但临门一脚的情绪峰值还不够高。"

    evidence = [
        f"EEG 主导情绪为“{display_emotion(dominant_emotion)}”，目标情绪为“{display_emotion(target_emotion)}”。",
        f"目标情绪匹配分数为 {float(target_evaluation['target_match_score'] or 0.0):.2f}，排名第 {int(target_evaluation['target_rank'] or 0)}。",
        f"当前情绪强度为 {float(emotion_info['intensity']):.2f}，稳定性为 {float(emotion_info['stability']):.2f}。",
    ]
    if failure_windows:
        worst = failure_windows[0]
        evidence.append(
            "最差时间窗出现在窗口 "
            f"{int(worst['window_index'])}，目标概率仅 {float(worst['target_probability']):.2f}。"
        )
    if probs.get("Neutral", 0.0) >= 0.24:
        evidence.append("中性成分偏高，说明观众更像在接收信息，而不是进入明确情绪。")
    if gaze_summary:
        if "key_aoi_hit_rate" in gaze_summary:
            evidence.append(
                f"关键 AOI 命中率为 {float(gaze_summary['key_aoi_hit_rate']):.2f}。"
            )
        if "cut_recovery_ms" in gaze_summary:
            evidence.append(
                f"切镜后的注视恢复时间约为 {float(gaze_summary['cut_recovery_ms']):.0f} ms。"
            )

    recommendations: List[str] = []
    if "命中率偏低" in primary_issue or "吸引力弱" in primary_issue:
        recommendations.extend(
            [
                "把关键人物表情、动作或包袱揭示物放到更清晰的构图中心。",
                "减少背景中的高对比度干扰元素，避免注意力被非目标区域吸走。",
            ]
        )
    elif "切镜" in primary_issue:
        recommendations.extend(
            [
                "延长关键镜头停留时间，让观众在切镜后有足够时间重新锁定主体。",
                "把铺垫镜头和反应镜头的连接做得更顺，减少突兀的视线重置。",
            ]
        )
    elif "中性观看" in primary_issue or "正向情绪建立不足" in primary_issue:
        recommendations.extend(
            [
                "增强情绪峰值前的铺垫，让关键点到来前已有明确预期。",
                "在目标情绪出现瞬间增加更直接的表情、动作或节奏强化。",
            ]
        )
    elif "唤醒度" in primary_issue:
        recommendations.extend(
            [
                "缩短铺垫与释放之间的间隔，提升节奏推动感。",
                "增加声音、动作或镜头运动上的瞬时强化，让情绪峰值更明显。",
            ]
        )
    elif "抢占" in primary_issue:
        recommendations.extend(
            [
                f"检查片段中是否混入了会把情绪推向“{display_emotion(dominant_emotion)}”的视觉线索。",
                "如果目标是快乐或轻松，尽量弱化会制造紧张、厌恶或困惑的辅助元素。",
            ]
        )
    else:
        recommendations.extend(
            [
                "保留当前基本情绪方向，但要把关键时刻做得更聚焦、更明确。",
                "优先回看目标情绪对应的关键镜头是否给得足够长、足够清楚。",
            ]
        )

    followup_actions = []
    if target_evaluation["needs_gaze_followup"] and not gaze_summary:
        followup_actions.extend(
            [
                "补采眼动数据，优先检查关键 AOI 命中率和切镜后的注视恢复。",
                "把失败时间窗映射回具体镜头，人工核对分镜和包袱释放点是否一致。",
            ]
        )
    else:
        followup_actions.append("对诊断出的失败时间窗进行逐镜头复盘。")

    return {
        "stage": "two_stage_diagnosis",
        "primary_issue": primary_issue,
        "secondary_issue": secondary_issue,
        "evidence": evidence,
        "recommendations": recommendations,
        "followup_actions": followup_actions,
        "failure_windows": failure_windows,
    }


def build_editing_report(
    source_label: str,
    emotion_info: Dict[str, object],
    target_evaluation: Dict[str, object],
    diagnosis: Dict[str, object],
    creative_goal: Optional[str] = None,
    expected_moment: Optional[str] = None,
) -> str:
    lines = [
        f"# 片段诊断报告：{source_label}",
        "",
    ]

    if creative_goal or expected_moment:
        lines.extend(["## 创作意图"])
        if creative_goal:
            lines.append(f"- 创作目标：{creative_goal}")
        if expected_moment:
            lines.append(f"- 关键时刻：{expected_moment}")
        lines.append("")

    lines.extend([
        "## 成效结论",
        f"- 实际主导情绪：{display_emotion(str(emotion_info['dominant_emotion']))}",
        f"- 目标情绪：{display_emotion(target_evaluation['target_emotion'])}",
        f"- 匹配状态：{target_evaluation['summary']}",
        "",
        "## 主要问题",
        f"- {diagnosis['primary_issue']}",
    ])
    if diagnosis.get("secondary_issue"):
        lines.append(f"- {diagnosis['secondary_issue']}")

    lines.extend(["", "## 证据链"])
    lines.extend(f"- {item}" for item in diagnosis["evidence"])
    lines.extend(["", "## 优化建议"])
    lines.extend(f"- {item}" for item in diagnosis["recommendations"])
    if diagnosis["followup_actions"]:
        lines.extend(["", "## 下一步"])
        lines.extend(f"- {item}" for item in diagnosis["followup_actions"])

    return "\n".join(lines)
