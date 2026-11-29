"""Configuration from the environment (documented in README.md)."""

from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# src/engine_bridge/settings.py -> airtime/contracts
_CONTRACTS = Path(__file__).resolve().parents[4] / "contracts"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra="ignore", populate_by_name=True)

    data_dir: Path = Field(Path.home() / ".local/share/airtime", alias="AIRTIME_DATA_DIR")
    fake: bool = Field(False, alias="AIRTIME_FAKE")
    host: str = Field("127.0.0.1", alias="AIRTIME_HOST")
    port: int = Field(8004, alias="ENGINE_BRIDGE_PORT")
    contracts_dir: Path = Field(_CONTRACTS, alias="AIRTIME_CONTRACTS_DIR")

    # Claude Code on the host (addendum A/B)
    model: str = Field("claude-opus-5-5", alias="AIRTIME_MODEL")
    effort: str = Field("max", alias="AIRTIME_EFFORT")
    claude_bin: str = Field("claude", alias="AIRTIME_CLAUDE_BIN")
    claude_config_dirs: str = Field("", alias="AIRTIME_CLAUDE_CONFIG_DIRS")
    brain_url: str = Field("http://127.0.0.1:8001", alias="BRAIN_URL")
    cooldown_default_min: float = Field(60, alias="ENGINE_COOLDOWN_DEFAULT_MIN")

    # The engine under test (addendum C)
    engine_repo: Path | None = Field(None, alias="ENGINE_REPO")
    engine_ref: str = Field("engine", alias="ENGINE_REF")
    engine_source: Literal["ref", "working_tree"] = Field("ref", alias="ENGINE_SOURCE")
    engine_env_dir: Path | None = Field(None, alias="ENGINE_ENV_DIR")

    # Jobs
    max_concurrency: int = Field(1, ge=1, alias="ENGINE_MAX_CONCURRENCY")
    job_timeout_min: float = Field(240, gt=0, alias="ENGINE_JOB_TIMEOUT_MIN")
    max_sessions: int = Field(6, ge=1, alias="ENGINE_MAX_SESSIONS")
    worktree_ttl_days: float = Field(7, alias="ENGINE_WORKTREE_TTL_DAYS")

    @field_validator("engine_repo", "engine_env_dir", mode="before")
    @classmethod
    def _empty_is_none(cls, v):
        return None if v is None or str(v).strip() == "" else Path(str(v)).expanduser()

    @property
    def env_dir(self) -> Path | None:
        return self.engine_env_dir or self.engine_repo

    @property
    def engine_dir(self) -> Path:
        return self.data_dir / "engine"

    @property
    def artifacts_dir(self) -> Path:
        return self.data_dir / "artifacts"
