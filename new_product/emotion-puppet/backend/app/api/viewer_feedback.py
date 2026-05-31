"""
Viewer Feedback API - Submit and query viewer feedback
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException
from datetime import datetime
import uuid

from app.schemas.diagnosis import ViewerFeedbackEvent, ViewerEventType

router = APIRouter()

# In-memory storage (replace with database in production)
_feedback_events: dict[str, list] = {}
_survey_answers: dict[str, list] = {}


def _now() -> str:
    return datetime.utcnow().isoformat() + "Z"


@router.post("/viewer-feedback")
async def submit_feedback(data: dict):
    project_id = data.get("project_id")
    if not project_id:
        raise HTTPException(status_code=400, detail="project_id is required")

    viewer_id = data.get("viewer_id", f"anon_{uuid.uuid4().hex[:8]}")
    events = data.get("events", [])
    survey_answers = data.get("survey_answers", [])

    if project_id not in _feedback_events:
        _feedback_events[project_id] = []
        _survey_answers[project_id] = []

    for evt in events:
        evt_record = ViewerFeedbackEvent(
            id=evt.get("id", f"evt_{uuid.uuid4().hex[:8]}"),
            project_id=project_id,
            viewer_id=viewer_id,
            timestamp=evt.get("timestamp", 0),
            event_type=ViewerEventType(evt.get("event_type", "want_to_continue")),
            comment=evt.get("comment"),
            created_at=evt.get("created_at", _now()),
        )
        _feedback_events[project_id].append(evt_record.model_dump())

    for ans in survey_answers:
        _survey_answers[project_id].append({
            "viewer_id": viewer_id,
            "question": ans.get("question", ""),
            "answer": ans.get("answer", ""),
            "submitted_at": _now(),
        })

    return {
        "success": True,
        "project_id": project_id,
        "viewer_id": viewer_id,
        "events_recorded": len(events),
        "answers_recorded": len(survey_answers),
    }


@router.get("/projects/{project_id}/feedback")
async def get_project_feedback(project_id: str):
    if project_id not in _feedback_events:
        return {"events": [], "survey_answers": [], "total_viewers": 0}

    events = _feedback_events.get(project_id, [])
    answers = _survey_answers.get(project_id, [])
    viewer_ids = set(e.get("viewer_id") for e in events if e.get("viewer_id"))

    return {
        "events": events,
        "survey_answers": answers,
        "total_viewers": len(viewer_ids),
        "total_events": len(events),
        "total_answers": len(answers),
    }


@router.get("/projects/{project_id}/feedback/summary")
async def get_feedback_summary(project_id: str):
    if project_id not in _feedback_events:
        return {"summary": "No feedback yet", "event_counts": {}}

    events = _feedback_events.get(project_id, [])
    event_counts: dict[str, int] = {}
    for evt in events:
        t = evt.get("event_type", "unknown")
        event_counts[t] = event_counts.get(t, 0) + 1

    return {
        "total_events": len(events),
        "event_counts": event_counts,
        "summary": f"共收到 {len(events)} 条反馈",
    }
