from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    """Bot configuration loaded from environment variables."""
    
    bot_token: str = ""
    db_path: Path = Path("data/game.db")
    campaign_path: Path = Path("campaigns")
    log_level: str = "INFO"
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
