"""
Session schemas - Pydantic models for camera/gaze capture sessions
"""

from __future__ import annotations

from pydantic import BaseModel, Field
from typing import Optional, Dict, List
from enum import Enum


class SessionStatus(str, Enum):
    created = "created"
    calibrating = "calibrating"
    active = "active"
    paused = "paused"
    ended = "ended"
    error = "error"


class EmotionType(str, Enum):
    angry = "angry"
    disgust = "disgust"
    fear = "fear"
    happy = "happy"
    sad = "sad"
    surprise = "surprise"
    neutral = "neutral"


class GazeEmotionFrame(BaseModel):
    """Single frame of gaze + emotion data"""
    timestamp: float = Field(..., description="ms since session start")
    gaze_x: float = Field(..., ge=0, le=1, description="normalized screen X 0-1")
    gaze_y: float = Field(..., ge=0, le=1, description="normalized screen Y 0-1")
    emotions: Dict[str, float] = Field(..., description="7 emotion probabilities")
    dominant_emotion: EmotionType
    face_detected: bool = True


class SessionCreate(BaseModel):
    project_id: str
    viewer_id: Optional[str] = None


class SessionResponse(BaseModel):
    session_id: str
    project_id: str
    status: SessionStatus
    created_at: str
    frame_count: int = 0


class SessionSummary(BaseModel):
    """Aggregated session result"""
    session_id: str
    project_id: str
    duration_seconds: float
    total_frames: int
    valid_frames: int
    face_detection_rate: float = Field(..., ge=0, le=1)
    avg_emotions: Dict[str, float] = Field(..., description="avg of 7 emotions")
    dominant_emotion: EmotionType
    emotion_peaks: List[dict] = Field(default_factory=list, description="peak emotion moments")
    focus_regions: List[dict] = Field(default_factory=list, description="top gaze focus areas")
    avg_gaze_x: float = Field(0, ge=0, le=1)
    avg_gaze_y: float = Field(0, ge=0, le=1)
