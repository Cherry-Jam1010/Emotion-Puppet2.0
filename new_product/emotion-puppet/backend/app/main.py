"""
Emotion Puppet - FastAPI Backend
Main application entry point
"""

from __future__ import annotations

import logging

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.api import projects, diagnosis, viewer_feedback, session
from app.core.session_store import sessions, ws_connections, session_frames, session_summaries
from app.schemas.session import GazeEmotionFrame, SessionStatus

app = FastAPI(
    title="Emotion Puppet API",
    description="发布前视频情绪留存诊断后端 API",
    version="0.1.0",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(projects.router, prefix="/api", tags=["projects"])
app.include_router(diagnosis.router, prefix="/api", tags=["diagnosis"])
app.include_router(viewer_feedback.router, prefix="/api", tags=["viewer-feedback"])
app.include_router(session.router, prefix="/api", tags=["session"])


@app.get("/")
async def root():
    return {
        "name": "Emotion Puppet API",
        "version": "0.1.0",
        "status": "running",
    }


@app.get("/health")
async def health():
    return {"status": "ok"}


logger = logging.getLogger(__name__)


# ============================================================
# Root-level WebSocket endpoint (for Vite proxy /ws -> :8000/ws)
# ============================================================

@app.websocket("/ws/session/{session_id}")
async def websocket_session_root(websocket: WebSocket, session_id: str):
    """WebSocket endpoint at /ws/session/{session_id} (root level, no /api prefix)"""
    if session_id not in sessions:
        await websocket.close(code=4004, reason="Session not found")
        return

    await websocket.accept()
    ws_connections.setdefault(session_id, []).append(websocket)
    logger.info(f"[WS/root] Client connected to session {session_id}")

    if sessions[session_id]["status"] in (SessionStatus.created, SessionStatus.calibrating):
        sessions[session_id]["status"] = SessionStatus.active

    try:
        while True:
            data = await websocket.receive_json()
            frame = GazeEmotionFrame(**data)
            session_frames.setdefault(session_id, []).append(frame.model_dump())
            sessions[session_id]["frame_count"] += 1

            for ws in ws_connections.get(session_id, []):
                if ws != websocket:
                    try:
                        await ws.send_json({"type": "frame", "data": frame.model_dump()})
                    except Exception:
                        pass

            await websocket.send_json({
                "type": "ack",
                "timestamp": frame.timestamp,
                "frame_count": sessions[session_id]["frame_count"],
            })

    except WebSocketDisconnect:
        logger.info(f"[WS/root] Client disconnected from session {session_id}")
        if session_id in ws_connections:
            ws_connections[session_id] = [ws for ws in ws_connections[session_id] if ws != websocket]
    except Exception as exc:
        logger.error(f"[WS/root] Error in session {session_id}: {exc}")
        if session_id in ws_connections:
            ws_connections[session_id] = [ws for ws in ws_connections[session_id] if ws != websocket]
