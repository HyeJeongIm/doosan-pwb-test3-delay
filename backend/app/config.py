from __future__ import annotations
import secrets
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    app_env: str = "development"
    database_url: str = "sqlite:///./app.db"
    jwt_secret_key: str = ""
    cors_origins: str = "http://127.0.0.1:5173"

    def model_post_init(self, __context: object) -> None:
        if not self.jwt_secret_key:
            if self.app_env != "development":
                raise ValueError("JWT_SECRET_KEY is required outside development")
            self.jwt_secret_key = secrets.token_urlsafe(32)
    seed_demo: bool = True
    session_minutes: int = 60
    @property
    def cors_origins_list(self) -> list[str]: return [item.strip() for item in self.cors_origins.split(",") if item.strip()]
settings = Settings()
