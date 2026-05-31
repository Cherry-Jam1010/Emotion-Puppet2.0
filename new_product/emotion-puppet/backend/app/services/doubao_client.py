"""
豆包 SEED 2.0 API 客户端
支持视频帧 + 文本多模态分析，用于短视频情绪留存诊断
火山引擎方舟 API: https://ark.cn-beijing.volces.com/api/v3
"""

from __future__ import annotations

import base64
import json
import logging
from typing import Any, Optional

import httpx

logger = logging.getLogger(__name__)

# ============================================================
# 豆包 SEED 2.0 配置
# ============================================================

ARK_API_URL = "https://ark.cn-beijing.volces.com/api/v3/chat/completions"
DEFAULT_MODEL = "doubao-seed-2.0-pro-250615"


# ============================================================
# 诊断 Prompt 模板
# ============================================================

DIAGNOSIS_SYSTEM_PROMPT = """你是一个专业的短视频内容诊断助手，帮助创作者分析视频的观众情绪留存问题。

你将收到：
1. 视频元信息（标题、平台、受众、目标情绪）
2. 视频分段数据（每个时间段的文字摘要）
3. 字幕内容
4. 音频情绪采样（如果有）

你的任务是输出严格 JSON 格式的诊断报告，每条建议必须：
- 有具体的时间范围（start/end 秒）
- 有证据支撑
- 有可执行的修改动作
- 有优先级和置信度

**问题类型说明**：
- weak_hook: 开头钩子弱，前3秒没有抓住注意力
- slow_pacing: 节奏过慢，铺垫太长
- information_overload: 信息过载，一段塞太多概念
- confusing_context: 语境困惑，逻辑不清晰
- emotion_flattening: 情绪平淡，高潮不够
- late_conflict: 冲突出现太晚
- weak_transition: 过渡不自然
- weak_ending: 结尾弱，缺少行动号召
- missing_cta: 缺少明确的行动号召
- comment_risk: 容易引发负面评论

**评分标准**：
- hook_score: 前10秒能否抓住注意力（0-100）
- emotion_achievement: 目标情绪传达程度（0-100）
- overall_score: 综合评分（0-100）
- dropoff_risk: 整体留存风险（low/medium/high）
"""

DIAGNOSIS_USER_PROMPT_TEMPLATE = """请分析以下短视频的诊断报告：

**视频元信息**
- 标题: {title}
- 平台: {platform}
- 目标观众: {audience}
- 目标情绪: {target_emotion}

**视频分段数据**（共 {segment_count} 个片段）
{segments_text}

**字幕内容**（如有）
{subtitle_text}

**音频情绪采样**（如有）
{audio_emotion_text}

**真实观众反馈数据**（如有）
{viewer_feedback_text}

请输出 JSON 格式的诊断报告，包含以下字段：
{{
  "overall_summary": "整体诊断摘要（1-2句话）",
  "overall_score": 综合评分 0-100,
  "hook_score": 开头评分 0-100,
  "emotion_achievement": 情绪达成度 0-100,
  "dropoff_risk": "low|medium|high",
  "title_promise": "标题承诺的是什么类型的冲突/反转",
  "cover_promise": "封面承诺的情绪类型",
  "opening_delivery": "开头实际交付的内容",
  "top_issues": [
    {{
      "time_range": "0:00-0:10",
      "problem_type": "问题类型",
      "diagnosis": "问题诊断",
      "edit_action": "修改动作",
      "priority": "high|medium|low"
    }}
  ],
  "prescription_cards": [
    {{
      "id": "rx_001",
      "start": 0,
      "end": 10,
      "problem_type": "weak_hook",
      "evidence": ["证据1", "证据2"],
      "diagnosis": "诊断描述",
      "edit_action": "具体可执行的修改动作",
      "priority": "high|medium|low",
      "confidence": 0.0-1.0
    }}
  ],
  "virtual_audience_comment": "综合虚拟观众的视角给出总结性评论（50字以内）"
}}
"""


# ============================================================
# 豆包客户端
# ============================================================

class DoubaoSeedClient:
    """
    豆包 SEED 2.0 客户端，支持：
    - 文本对话
    - 视频帧（base64）多模态分析
    - 结构化 JSON 输出
    """

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        # 优先从 settings 读取，确保 .env 中的配置生效
        from app.core.config import settings as _settings
        self.api_key = api_key or _settings.DOUBAO_API_KEY
        self.model = model or _settings.DOUBAO_MODEL
        self.base_url = _settings.DOUBAO_BASE_URL or "https://ark.cn-beijing.volces.com/api/v3/chat/completions"
        self._proxy = _settings.DOUBAO_PROXY
        self._client: Optional[httpx.AsyncClient] = None

    @property
    def client(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(
                timeout=120.0,
                proxy=self._proxy,
            )
        return self._client

    def is_configured(self) -> bool:
        """检查 API Key 是否配置"""
        return bool(self.api_key)

    def _build_headers(self) -> dict[str, str]:
        if not self.api_key:
            raise ValueError("DOUBAO_API_KEY not configured")
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    def _extract_model_name(self) -> str:
        """从模型名称中提取短名称（用于 API 调用）"""
        return self.model

    async def chat(
        self,
        messages: list[dict],
        temperature: float = 0.3,
        max_tokens: int = 4096,
    ) -> dict[str, Any]:
        """
        发送对话请求到豆包 API
        """
        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        logger.info(f"[DoubaoSeed] Request model={self.model}, messages={len(messages)}")

        response = await self.client.post(
            self.base_url,
            headers=self._build_headers(),
            json=payload,
        )

        if response.status_code != 200:
            logger.error(f"[DoubaoSeed] API error: {response.status_code} {response.text}")
            raise Exception(f"豆包 API 请求失败: {response.status_code} {response.text[:200]}")

        result = response.json()
        logger.info(f"[DoubaoSeed] Response: {json.dumps(result, ensure_ascii=False)[:200]}")
        return result

    async def analyze_video_diagnosis(
        self,
        title: str,
        platform: str,
        audience: str,
        target_emotion: str,
        segments: list[dict],
        subtitles: Optional[list[dict]] = None,
        audio_emotions: Optional[list[dict]] = None,
        viewer_feedback: Optional[dict] = None,
    ) -> dict[str, Any]:
        """
        使用豆包 SEED 2.0 分析视频并生成诊断报告
        """
        # 构建分段文本
        segments_text = "\n".join([
            f"[{s['start']:.0f}s-{s['end']:.0f}s] {s.get('transcript', s.get('summary', '无文字'))}"
            for s in segments
        ]) or "无分段数据"

        # 构建字幕文本
        subtitle_text = ""
        if subtitles:
            subtitle_text = "\n".join([
                f"[{sub.get('start', 0):.0f}s-{sub.get('end', 0):.0f}s] {sub.get('text', '')}"
                for sub in subtitles
            ])
        else:
            subtitle_text = "无字幕数据"

        # 构建音频情绪文本
        audio_emotion_text = ""
        if audio_emotions:
            audio_emotion_text = "\n".join([
                f"[{ae.get('timestamp', 0):.0f}s] {ae.get('emotion', 'unknown')} (强度: {ae.get('intensity', 0):.1f})"
                for ae in audio_emotions
            ])
        else:
            audio_emotion_text = "无音频情绪数据"

        # 构建观众反馈文本
        viewer_feedback_text = ""
        if viewer_feedback:
            events = viewer_feedback.get("events", [])
            answers = viewer_feedback.get("survey_answers", [])
            event_counts: dict[str, int] = {}
            for evt in events:
                t = evt.get("event_type", "unknown")
                event_counts[t] = event_counts.get(t, 0) + 1
            event_lines = [f"  - {k}: {v}次" for k, v in event_counts.items()]
            answer_lines = [f"  - Q: {a.get('question','')}\n    A: {a.get('answer','')}" for a in answers]
            viewer_ids = set(e.get("viewer_id", "") for e in events if e.get("viewer_id"))
            viewer_count = viewer_feedback.get("total_viewers", len(viewer_ids))
            viewer_feedback_text = (
                f"观众数量: {viewer_count}人\n"
                f"总反馈事件: {len(events)}条\n"
                + ("事件类型统计:\n" + "\n".join(event_lines) + "\n" if event_lines else "")
                + ("问卷回答:\n" + "\n".join(answer_lines) if answer_lines else "")
            ).strip()
        else:
            viewer_feedback_text = "无观众反馈数据"

        user_content = DIAGNOSIS_USER_PROMPT_TEMPLATE.format(
            title=title,
            platform=platform,
            audience=audience,
            target_emotion=target_emotion,
            segment_count=len(segments),
            segments_text=segments_text,
            subtitle_text=subtitle_text,
            audio_emotion_text=audio_emotion_text,
            viewer_feedback_text=viewer_feedback_text,
        )

        messages = [
            {"role": "system", "content": DIAGNOSIS_SYSTEM_PROMPT},
            {"role": "user", "content": user_content},
        ]

        response = await self.chat(messages)

        # 解析响应
        content = response["choices"][0]["message"]["content"]

        # 提取 JSON
        json_str = self._extract_json(content)

        result = json.loads(json_str)
        return result

    def _extract_json(self, text: str) -> str:
        """
        从文本中提取 JSON 块
        支持 ```json ... ``` 或纯 JSON 格式
        """
        text = text.strip()
        if text.startswith("```"):
            # 去除 markdown 代码块
            lines = text.split("\n")
            json_lines = []
            in_json = False
            for line in lines:
                if line.startswith("```"):
                    in_json = not in_json
                    continue
                if in_json:
                    json_lines.append(line)
            text = "\n".join(json_lines)
        return text


# ============================================================
# 单例全局客户端
# ============================================================

_doubao_client: Optional[DoubaoSeedClient] = None


def get_doubao_client() -> DoubaoSeedClient:
    global _doubao_client
    if _doubao_client is None:
        _doubao_client = DoubaoSeedClient()
    return _doubao_client


def reset_doubao_client():
    global _doubao_client
    if _doubao_client is not None:
        import httpx
        _doubao_client._client = None
    _doubao_client = None
