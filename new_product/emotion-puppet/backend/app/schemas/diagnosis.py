"""
Diagnosis schemas - Pydantic models for diagnosis data
"""

from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum


class DropoffRisk(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


class Priority(str, Enum):
    high = "high"
    medium = "medium"
    low = "low"


class ProblemType(str, Enum):
    weak_hook = "weak_hook"
    expectation_mismatch = "expectation_mismatch"
    slow_pacing = "slow_pacing"
    information_overload = "information_overload"
    confusing_context = "confusing_context"
    emotion_flattening = "emotion_flattening"
    late_conflict = "late_conflict"
    weak_transition = "weak_transition"
    weak_ending = "weak_ending"
    missing_cta = "missing_cta"
    comment_risk = "comment_risk"


class EditActionType(str, Enum):
    move_clip_forward = "move_clip_forward"
    cut_redundant_explanation = "cut_redundant_explanation"
    add_subtitle = "add_subtitle"
    rewrite_opening_line = "rewrite_opening_line"
    change_music = "change_music"
    increase_cut_frequency = "increase_cut_frequency"
    add_context = "add_context"
    strengthen_conflict = "strengthen_conflict"
    rewrite_title = "rewrite_title"
    change_cover = "change_cover"
    add_comment_prompt = "add_comment_prompt"


class ViewerEventType(str, Enum):
    want_to_continue = "want_to_continue"
    want_to_skip = "want_to_skip"
    bored = "bored"
    confused = "confused"
    touched = "touched"
    want_to_comment = "want_to_comment"
    want_to_save = "want_to_save"
    want_to_share = "want_to_share"


class VideoSegment(BaseModel):
    id: str
    project_id: str
    start: float = Field(..., ge=0)
    end: float = Field(..., ge=0)
    keyframe_url: Optional[str] = None
    transcript: Optional[str] = None
    visual_summary: Optional[str] = None
    audio_summary: Optional[str] = None
    pace_score: Optional[float] = Field(None, ge=0, le=1)
    attention_risk: Optional[float] = Field(None, ge=0, le=1)
    emotion_score: Optional[int] = Field(None, ge=0, le=100)
    problem_type: Optional[ProblemType] = None


class ViewerFeedbackEvent(BaseModel):
    id: str
    project_id: str
    viewer_id: str
    timestamp: float = Field(..., ge=0)
    event_type: ViewerEventType
    comment: Optional[str] = None
    created_at: str


class DiagnosisItem(BaseModel):
    id: str
    project_id: str
    start: float = Field(..., ge=0)
    end: float = Field(..., ge=0)
    problem_type: ProblemType
    evidence: List[str] = []
    diagnosis: str
    edit_action: str
    priority: Priority
    confidence: float = Field(..., ge=0, le=1)


class TopIssue(BaseModel):
    time_range: str
    problem_type: str
    diagnosis: str
    edit_action: str
    priority: Priority


class DiagnosisReport(BaseModel):
    overall_summary: str
    overall_score: int = Field(..., ge=0, le=100)
    hook_score: int = Field(..., ge=0, le=100)
    emotion_achievement: int = Field(..., ge=0, le=100)
    dropoff_risk: DropoffRisk
    expectation_match: str
    title_promise: str
    cover_promise: str
    opening_delivery: str
    top_issues: List[TopIssue] = []
    prescription_cards: List[DiagnosisItem] = []
    virtual_audience_comment: str
    segments: List[VideoSegment] = []
