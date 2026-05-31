"""
Projects API - CRUD + 视频上传 + 异步分析任务
"""

from __future__ import annotations

import asyncio
import hashlib
import logging
import os
import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import FileResponse

from app.core.config import settings
from app.schemas.project import (
    ProjectCreate,
    ProjectResponse,
    VideoUploadResponse,
    AnalyzeResponse,
    ViewerTestResponse,
    AnalysisStatusResponse,
)
from app.services.llm_diagnosis import (
    create_task,
    get_task,
    submit_analysis,
    AnalysisTask,
)

logger = logging.getLogger(__name__)
router = APIRouter()

# In-memory storage
_projects: dict[str, dict] = {}

# 确保上传目录存在
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


def _now() -> str:
    return datetime.utcnow().isoformat() + "Z"


def _platform_label(platform: str) -> str:
    labels = {
        "douyin": "抖音",
        "xiaohongshu": "小红书",
        "bilibili": "B站",
        "youtube": "YouTube",
        "tiktok": "TikTok",
    }
    return labels.get(platform, platform)


# ============================================================
# 项目 CRUD
# ============================================================

@router.post("/projects", response_model=ProjectResponse)
async def create_project(data: ProjectCreate):
    """创建新项目"""
    project_id = f"proj_{uuid.uuid4().hex[:12]}"
    now = _now()
    project = {
        "id": project_id,
        "title": data.title,
        "platform": data.platform,
        "video_type": data.video_type,
        "target_audience": data.target_audience,
        "target_emotion": data.target_emotion,
        "video_url": data.video_url,
        "cover_url": data.cover_url,
        "status": "uploaded" if data.video_url else "created",
        "overall_score": None,
        "hook_score": None,
        "emotion_achievement": None,
        "created_at": now,
        "updated_at": now,
    }
    _projects[project_id] = project
    return project


@router.get("/projects/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: str):
    """获取项目详情"""
    if project_id not in _projects:
        raise HTTPException(status_code=404, detail="Project not found")
    return _projects[project_id]


@router.get("/projects")
async def list_projects():
    """列出所有项目"""
    return {"projects": list(_projects.values())}


# ============================================================
# 视频上传（支持文件上传和 URL）
# ============================================================

@router.post("/projects/{project_id}/video", response_model=VideoUploadResponse)
async def upload_video(project_id: str, file: UploadFile = File(...)):
    """
    上传视频文件到本地存储（Phase 2）
    支持 multipart/form-data，字段名为 'file'
    """
    if project_id not in _projects:
        raise HTTPException(status_code=404, detail="Project not found")

    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".mp4", ".mov", ".avi", ".mkv", ".webm"]:
        raise HTTPException(
            status_code=400,
            detail="Unsupported video format. Supported: mp4, mov, avi, mkv, webm",
        )

    project_dir = os.path.join(settings.UPLOAD_DIR, project_id)
    os.makedirs(project_dir, exist_ok=True)
    video_filename = f"video{ext}"
    video_path = os.path.join(project_dir, video_filename)

    content = await file.read()

    if len(content) > settings.MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Max: {settings.MAX_UPLOAD_SIZE // 1024 // 1024}MB",
        )

    with open(video_path, "wb") as f:
        f.write(content)

    video_url = f"/api/files/{project_id}/{video_filename}"
    _projects[project_id]["video_url"] = video_url
    _projects[project_id]["status"] = "uploaded"
    _projects[project_id]["updated_at"] = _now()

    logger.info(f"[Upload] Saved {len(content)} bytes to {video_path}")

    return VideoUploadResponse(video_url=video_url, status="uploaded")


@router.get("/files/{project_id}/{filename}")
async def serve_video(project_id: str, filename: str):
    """提供视频文件访问（仅开发环境）"""
    video_path = os.path.join(settings.UPLOAD_DIR, project_id, filename)
    if not os.path.exists(video_path):
        raise HTTPException(status_code=404, detail="Video not found")
    return FileResponse(video_path, media_type="video/mp4")


# ============================================================
# 异步分析任务
# ============================================================

@router.post("/projects/{project_id}/analyze", response_model=AnalyzeResponse)
async def start_analysis(project_id: str):
    """
    启动视频分析任务（Phase 2）
    1. 视频分析（FFmpeg 抽帧 + 镜头检测）
    2. 字幕生成
    3. 豆包 SEED 2.0 诊断
    4. 组装报告
    """
    if project_id not in _projects:
        raise HTTPException(status_code=404, detail="Project not found")

    project = _projects[project_id]
    video_url = project.get("video_url", "")

    if not video_url:
        raise HTTPException(status_code=400, detail="No video uploaded for this project")

    # 解析本地文件路径
    if video_url.startswith("/api/files/"):
        parts = video_url.replace("/api/files/", "").split("/")
        video_filename = parts[-1]
        video_path = os.path.join(settings.UPLOAD_DIR, parts[0], video_filename)
    else:
        video_path = video_url

    if not os.path.exists(video_path):
        raise HTTPException(
            status_code=400,
            detail=f"Video file not found. Please upload video first.",
        )

    task = create_task(
        project_id=project_id,
        video_path=video_path,
        video_url=video_url,
        title=project["title"],
        platform=_platform_label(project["platform"]),
        audience=project["target_audience"],
        emotion=project["target_emotion"],
    )

    _projects[project_id]["status"] = "analyzing"
    _projects[project_id]["updated_at"] = _now()

    asyncio.create_task(submit_analysis(task))

    logger.info(f"[Analysis] Started task {task.task_id} for project {project_id}")

    return AnalyzeResponse(task_id=task.task_id, status="processing")


@router.get("/projects/{project_id}/analysis-status", response_model=AnalysisStatusResponse)
async def get_analysis_status(project_id: str, task_id: str):
    """
    轮询分析任务状态
    前端收到 task_id 后，轮询此接口直到 status == 'done' 或 'failed'
    """
    task = get_task(task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    response = AnalysisStatusResponse(
        task_id=task.task_id,
        project_id=task.project_id,
        status=task.status,
        progress=task.progress,
        stage=task.stage,
        error=task.error,
    )

    # 分析完成时更新项目状态
    if task.status == AnalysisTask.DONE and task.project_id in _projects:
        _projects[task.project_id]["status"] = "done"
        _projects[task.project_id]["updated_at"] = _now()
        if task.result:
            _projects[task.project_id]["overall_score"] = task.result.get("overall_score")
            _projects[task.project_id]["hook_score"] = task.result.get("hook_score")
            _projects[task.project_id]["emotion_achievement"] = task.result.get("emotion_achievement")

    return response


# ============================================================
# 观众测试链接
# ============================================================

@router.post("/projects/{project_id}/viewer-test", response_model=ViewerTestResponse)
async def create_viewer_test(project_id: str):
    if project_id not in _projects:
        raise HTTPException(status_code=404, detail="Project not found")
    test_token = hashlib.sha256(f"{project_id}_{uuid.uuid4()}".encode()).hexdigest()[:16]
    test_url = f"http://localhost:3000/#/test/viewer?project={project_id}&token={test_token}"
    return ViewerTestResponse(
        project_id=project_id,
        test_token=test_token,
        test_url=test_url,
        created_at=_now(),
        feedback_count=0,
    )
