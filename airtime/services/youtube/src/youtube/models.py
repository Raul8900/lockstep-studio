"""Request and response shapes of contract H (airtime/contracts/youtube.schema.json)."""

import math
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, field_validator, model_validator

UploadState = Literal["queued", "running", "scheduled", "published", "failed", "needs_attention"]
SyncState = Literal["queued", "running", "succeeded", "failed", "needs_attention"]
Period = Literal["last_7_days", "last_28_days", "last_90_days", "lifetime"]


def _no_angle_brackets(value: str) -> str:
    if "<" in value or ">" in value:
        raise ValueError("YouTube rejects < and > in titles, descriptions and tags")
    return value


MIN_SCHEDULE_LEAD = timedelta(minutes=15)  # Studio refuses a schedule closer to now than this

Title = Annotated[str, Field(min_length=1, max_length=100), AfterValidator(_no_angle_brackets)]
Description = Annotated[str, Field(max_length=5000), AfterValidator(_no_angle_brackets)]


class Caption(BaseModel):
    language: str
    path: str = Field(pattern=r"^/")


class Localization(BaseModel):
    language: str
    title: Title
    description: Description = ""


class UploadRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    upload_id: str = Field(pattern=r"^upl_")
    video_path: str = Field(pattern=r"^/")
    resume_video_id: str | None = Field(None, pattern=r"^[A-Za-z0-9_-]{11}$")
    title: Title
    description: Description
    tags: list[str] = []
    thumbnail_path: str | None = Field(None, pattern=r"^/")
    category: str | None = None
    language: str | None = None
    made_for_kids: bool = False
    altered_content: bool = False
    playlist: str | None = None
    visibility: Literal["public", "unlisted", "private"]
    schedule_at: datetime | None = None
    captions: list[Caption] = []
    localizations: list[Localization] = []
    dry_run: bool = False

    @field_validator("tags")
    @classmethod
    def _tags(cls, tags: list[str]) -> list[str]:
        tags = [_no_angle_brackets(t.strip()) for t in tags if t.strip()]
        if any("," in t for t in tags):
            raise ValueError("a tag cannot contain a comma (Studio splits tags at commas)")
        # Studio counts a tag with a space as quoted, plus a comma between tags: 500 at most.
        if sum(len(t) + (2 if " " in t else 0) for t in tags) + max(len(tags) - 1, 0) > 500:
            raise ValueError("tags exceed YouTube's 500-character limit")
        return tags

    @model_validator(mode="after")
    def _schedule_tz(self) -> "UploadRequest":
        if self.schedule_at and self.schedule_at.tzinfo is None:
            raise ValueError("schedule_at needs a time zone (UTC ISO-8601, e.g. 2026-11-29T00:00:00Z)")
        return self

    def publish_at(self, at: datetime) -> datetime | None:
        """When Studio should publish: None means now. Only a public, non-dry-run upload is
        scheduled; a time that has passed publishes now; a time closer than Studio allows moves
        to the next quarter hour after the shortest lead."""
        if self.dry_run or self.visibility != "public" or not self.schedule_at or self.schedule_at <= at:
            return None
        if self.schedule_at >= at + MIN_SCHEDULE_LEAD:
            return self.schedule_at
        quarter = math.ceil((at + MIN_SCHEDULE_LEAD).timestamp() / 900) * 900
        return datetime.fromtimestamp(quarter, UTC)


class Step(BaseModel):
    name: str
    ok: bool
    screenshot: str | None = None
    at: str | None = None
    detail: str | None = None


class UploadStatus(BaseModel):
    upload_id: str
    state: UploadState
    video_id: str | None = None
    url: str | None = None
    steps: list[Step] = []
    error: dict[str, Any] | None = None


class SyncRequest(BaseModel):
    period: Period
    video_ids: list[str] | None = None


class SyncStatus(BaseModel):
    sync_id: str
    state: SyncState
    snapshot: dict[str, Any] | None = None
    steps: list[Step] = []
    error: dict[str, Any] | None = None


class SearchFilters(BaseModel):
    upload_date: str | None = None
    type: str | None = None
    sort: str | None = None


class SearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=200)
    market: str = Field(pattern=r"^[A-Z]{2}$")
    language: str = "en"
    filters: SearchFilters = SearchFilters()
    max_results: int = Field(20, ge=1, le=50)


class CalibrateRequest(BaseModel):
    video_path: str | None = Field(None, pattern=r"^/")


class CalibrationStep(BaseModel):
    name: str
    selector: str | None = None
    ok: bool
    screenshot: str | None = None
    detail: str | None = None


class Calibration(BaseModel):
    calibration_id: str
    steps: list[CalibrationStep]
