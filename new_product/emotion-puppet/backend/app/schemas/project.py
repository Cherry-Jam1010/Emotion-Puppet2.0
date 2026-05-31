"""
Project schemas - Pydantic models for project-related data
"""

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class Platform(str, Enum):
    douyin = "douyin"
    xiaohongshu = "xiaohongshu"
    bilibili = "bilibili"
    youtube = "youtube"
    tiktok = "tiktok"


class VideoType(str, Enum):
    knowledge = "knowledge"
    vlog = "vlog"
    product = "product"
    story = "story"
    funny = "funny"
    emotion = "emotion"
    ad = "ad"


class TargetAudience(str, Enum):
    路人观众 = "路人观众"
    粉丝观众 = "粉丝观众"
    目标观众 = "目标观众"
    学生观众 = "学生观众"
    消费者观众 = "消费者观众"
    专业观众 = "专业观众"


class TargetEmotion(str, Enum):
    好奇 = "好奇"
    惊讶 = "惊讶"
    共鸣 = "共鸣"
    治愈 = "治愈"
    紧张 = "紧张"
    信任 = "信任"
    购买欲 = "购买欲"
    评论欲 = "评论欲"
    收藏欲 = "收藏欲"
    分享欲 = "分享欲"


class ProjectStatus(str, Enum):
    created = "created"
    uploaded = "uploaded"
    analyzing = "analyzing"
    done = "done"
    error = "error"


class ProjectCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    platform: Platform = Platform.douyin
    video_type: VideoType = VideoType.knowledge
    target_audience: TargetAudience = TargetAudience.路人观众
    target_emotion: TargetEmotion = TargetEmotion.好奇
    video_url: Optional[str] = None
    cover_url: Optional[str] = None


class ProjectResponse(BaseModel):
    id: str
    title: str
    platform: Platform
    video_type: VideoType
    target_audience: TargetAudience
    target_emotion: TargetEmotion
    video_url: Optional[str] = None
    cover_url: Optional[str] = None
    status: ProjectStatus = ProjectStatus.created
    overall_score: Optional[int] = None
    hook_score: Optional[int] = None
    emotion_achievement: Optional[int] = None
    created_at: str
    updated_at: str


class VideoUploadResponse(BaseModel):
    video_url: str
    status: str = "uploaded"


class AnalyzeResponse(BaseModel):
    task_id: str
    status: str = "processing"


class ViewerTestResponse(BaseModel):
    project_id: str
    test_token: str
    test_url: str
    created_at: str
    feedback_count: int = 0


class AnalysisStatusResponse(BaseModel):
    """分析任务状态响应"""
    task_id: str
    project_id: str
    status: str  # pending | processing | done | failed
    progress: int = Field(0, ge=0, le=100)
    stage: str = ""
    error: Optional[str] = None
