"""
Session API - Camera/Gaze capture session management + WebSocket
"""

from __future__ import annotations

import logging
import uuid
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, HTTPException

from app.core.session_store import sessions, ws_connections, session_frames, session_summaries
from app.schemas.session import (
    SessionCreate,
    SessionResponse,
    SessionSummary,
    SessionStatus,
    EmotionType,
)

logger = logging.getLogger(__name__)
router = APIRouter()


def _now() -> str:
    return datetime.utcnow().isoformat() + "Z"


# ============================================================
# REST endpoints
# ============================================================

@router.post("/sessions", response_model=SessionResponse)
async def create_session(data: SessionCreate):
    """Create a new camera/gaze capture session"""
    session_id = f"session_{uuid.uuid4().hex[:12]}"
    session = {
        "session_id": session_id,
        "project_id": data.project_id,
        "status": SessionStatus.created,
        "created_at": _now(),
        "frame_count": 0,
    }
    sessions[session_id] = session
    session_frames[session_id] = []
    ws_connections[session_id] = []
    logger.info(f"[Session] Created session {session_id} for project {data.project_id}")
    return session


@router.get("/sessions", response_model=List[SessionResponse])
async def list_sessions(project_id: Optional[str] = None):
    """List all sessions, optionally filtered by project_id"""
    sess_list = list(sessions.values())
    if project_id is not None:
        sess_list = [s for s in sess_list if s.get("project_id") == project_id]
    return sess_list


@router.get("/sessions/{session_id}", response_model=SessionResponse)
async def get_session(session_id: str):
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    return sessions[session_id]


@router.post("/sessions/{session_id}/start")
async def start_session(session_id: str):
    """Mark session as active (camera recording started)"""
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    sessions[session_id]["status"] = SessionStatus.active
    return {"status": "active"}


@router.post("/sessions/{session_id}/end", response_model=SessionSummary)
async def end_session(session_id: str):
    """End session and compute aggregated summary"""
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    session = sessions[session_id]
    session["status"] = SessionStatus.ended

    frames = session_frames.get(session_id, [])
    valid_frames = [f for f in frames if f.get("face_detected", True)]

    if not valid_frames:
        summary = SessionSummary(
            session_id=session_id,
            project_id=session["project_id"],
            duration_seconds=0,
            total_frames=len(frames),
            valid_frames=0,
            face_detection_rate=0,
            avg_emotions={
                "angry": 0, "disgust": 0, "fear": 0,
                "happy": 0, "sad": 0, "surprise": 0, "neutral": 1,
            },
            dominant_emotion=EmotionType.neutral,
        )
        session_summaries[session_id] = summary
        return summary

    duration_s = (frames[-1]["timestamp"] - frames[0]["timestamp"]) / 1000 if len(frames) > 1 else 0
    face_rate = len(valid_frames) / len(frames) if frames else 0

    emotion_keys = ["angry", "disgust", "fear", "happy", "sad", "surprise", "neutral"]
    avg_emotions = {}
    for key in emotion_keys:
        vals = [f["emotions"].get(key, 0) for f in valid_frames]
        avg_emotions[key] = round(sum(vals) / len(vals), 4) if vals else 0

    dominant = max(avg_emotions, key=avg_emotions.get)

    emotion_peaks = []
    for key in emotion_keys:
        if key == "neutral":
            continue
        threshold = 0.65
        peaks = [
            {"timestamp": f["timestamp"], "value": f["emotions"].get(key, 0)}
            for f in valid_frames
            if f["emotions"].get(key, 0) >= threshold
        ]
        deduped = []
        last_ts = -999
        for p in sorted(peaks, key=lambda x: x["timestamp"]):
            if p["timestamp"] - last_ts > 2000:
                deduped.append(p)
                last_ts = p["timestamp"]
        emotion_peaks.extend([{"emotion": key, **p} for p in deduped[:3]])

    grid = [[0] * 4 for _ in range(3)]
    for f in valid_frames:
        gx = min(3, max(0, int(f.get("gaze_x", 0.5) * 4)))
        gy = min(2, max(0, int(f.get("gaze_y", 0.5) * 3)))
        grid[gy][gx] += 1

    total_hits = sum(sum(row) for row in grid)
    focus_regions = []
    for gy in range(3):
        for gx in range(4):
            hits = grid[gy][gx]
            if hits > 0:
                focus_regions.append({
                    "x": (gx + 0.5) / 4,
                    "y": (gy + 0.5) / 3,
                    "weight": round(hits / total_hits, 3),
                })
    focus_regions.sort(key=lambda r: r["weight"], reverse=True)
    focus_regions = focus_regions[:3]

    avg_x = sum(f.get("gaze_x", 0.5) for f in valid_frames) / len(valid_frames)
    avg_y = sum(f.get("gaze_y", 0.5) for f in valid_frames) / len(valid_frames)

    summary = SessionSummary(
        session_id=session_id,
        project_id=session["project_id"],
        duration_seconds=round(duration_s, 1),
        total_frames=len(frames),
        valid_frames=len(valid_frames),
        face_detection_rate=round(face_rate, 3),
        avg_emotions=avg_emotions,
        dominant_emotion=EmotionType(dominant),
        emotion_peaks=sorted(emotion_peaks, key=lambda p: p["value"], reverse=True)[:5],
        focus_regions=focus_regions,
        avg_gaze_x=round(avg_x, 3),
        avg_gaze_y=round(avg_y, 3),
    )

    session_summaries[session_id] = summary
    logger.info(f"[Session] Ended {session_id}: {len(frames)} frames, face_rate={face_rate:.2%}")
    return summary


@router.get("/sessions/{session_id}/summary", response_model=SessionSummary)
async def get_session_summary(session_id: str):
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    if session_id in session_summaries:
        return session_summaries[session_id]
    frames = session_frames.get(session_id, [])
    if not frames:
        raise HTTPException(status_code=404, detail="No data for this session")
    await end_session(session_id)
    return session_summaries[session_id]


@router.get("/sessions/{session_id}/data")
async def get_session_data(session_id: str):
    """Get raw frame data for a session"""
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"frames": session_frames.get(session_id, [])}
