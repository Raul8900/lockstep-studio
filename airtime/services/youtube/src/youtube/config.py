"""Settings from the environment (documented in README.md)."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra="ignore", populate_by_name=True)

    host: str = Field("127.0.0.1", validation_alias="AIRTIME_HOST")
    port: int = Field(8003, validation_alias="YOUTUBE_PORT")
    data_dir: Path = Field(Path.home() / ".local/share/airtime", validation_alias="AIRTIME_DATA_DIR")
    fake: bool = Field(False, validation_alias="AIRTIME_FAKE")
    cdp_url: str = Field("http://127.0.0.1:9222", validation_alias="CHROME_CDP_URL")
    studio_url: str = Field("https://studio.youtube.com", validation_alias="YOUTUBE_STUDIO_URL")
    web_url: str = Field("https://www.youtube.com", validation_alias="YOUTUBE_WEB_URL")
    selectors_file: Path | None = Field(None, validation_alias="YOUTUBE_SELECTORS")
    pace: float = Field(1.0, ge=0, validation_alias="YOUTUBE_PACE")
    upload_gap_s: float = Field(90, ge=0, validation_alias="YOUTUBE_UPLOAD_GAP_S")
    step_timeout_s: float = Field(20, gt=0, validation_alias="YOUTUBE_STEP_TIMEOUT_S")
    upload_timeout_s: float = Field(1800, gt=0, validation_alias="YOUTUBE_UPLOAD_TIMEOUT_S")
    checks_timeout_s: float = Field(900, gt=0, validation_alias="YOUTUBE_CHECKS_TIMEOUT_S")
    session_ttl_s: float = Field(120, ge=0, validation_alias="YOUTUBE_SESSION_TTL_S")
    keep_days: int = Field(30, ge=1, validation_alias="YOUTUBE_KEEP_DAYS")

    @property
    def root(self) -> Path:
        """$AIRTIME_DATA_DIR/youtube: screens/, dom/, downloads/, tasks/."""
        return self.data_dir / "youtube"


@lru_cache
def get_settings() -> Settings:
    return Settings()
