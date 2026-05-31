"""
Configuration management
"""

from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    APP_NAME: str = "Emotion Puppet"
    VERSION: str = "0.2.0"
    DEBUG: bool = True

    # Video storage
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE: int = 500 * 1024 * 1024  # 500MB

    # 豆包 SEED 2.0 API（必填，用于视频诊断）
    # 获取地址: https://console.volcengine.com/ark
    DOUBAO_API_KEY: Optional[str] = None
    DOUBAO_MODEL: str = "doubao-seed-2.0-pro-250615"
    DOUBAO_BASE_URL: Optional[str] = "https://ark.cn-beijing.volces.com/api/v3/chat/completions"
    DOUBAO_PROXY: Optional[str] = None  # 代理地址，如 http://127.0.0.1:7890

    # Video processing
    KEYFRAME_INTERVAL: int = 5  # seconds
    SCENE_THRESHOLD: float = 30.0

    # 分析任务配置
    MAX_PARALLEL_ANALYSIS: int = 3  # 最大并发分析任务
    ANALYSIS_TIMEOUT: int = 600  # 分析超时（秒）

    # Database (placeholder for MVP)
    DATABASE_URL: Optional[str] = None

    class Config:
        env_file = ".env"
        extra = "allow"


settings = Settings()
