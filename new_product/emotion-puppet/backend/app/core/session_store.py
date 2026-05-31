"""
Shared in-memory session storage for Emotion Puppet backend.
Both the root-level WebSocket in main.py and the session router use this.
"""

from app.schemas.session import GazeEmotionFrame, SessionStatus

# In-memory session storage
sessions: dict = {}
ws_connections: dict = {}
session_frames: dict = {}
session_summaries: dict = {}
