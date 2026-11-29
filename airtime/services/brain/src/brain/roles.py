"""The eight roles: input model, output schema, system prompt and the checks the JSON Schema
cannot express. What control sends each role: airtime/contracts/role-inputs.md (both sides are
lenient: extra keys are kept, missing optional ones are tolerated)."""

import hashlib
from dataclasses import dataclass
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field

from . import config
from .schemas import OUTPUT_SCHEMAS
from .util import canonical, iso, utcnow

PROMPTS = Path(__file__).parent / "prompts"
CRITIC_DIMENSIONS = [
    "hook",
    "retention",
    "visuals",
    "demand",
    "packaging",
    "seo",
    "accuracy",
    "policy",
]


class _In(BaseModel):
    model_config = ConfigDict(extra="allow")


class Market(_In):
    code: str
    name: str | None = None
    languages: list[str] = []
    weight: float | None = None
    rpm_index: float | None = None


class Common(_In):
    now: str | None = None
    markets: list[Market] = []
    learnings: list[dict] = []


class IdeatorIn(Common):
    signals: list[dict] = []
    recent_topics: list[dict] = []
    max_candidates: int = Field(15, ge=1, le=15)


class StrategistIn(Common):
    candidates: list[dict] | dict = []
    probes: list[dict] = []
    channel: dict | None = None
    recent_topics: list[dict] = []
    max_opportunities: int = Field(5, ge=1, le=5)


class BriefWriterIn(Common):
    opportunity: dict
    competitors: list[dict] = []
    rubric: dict | None = None
    format: dict | None = None
    engine_template_md: str | None = None


class CriticIn(Common):
    round: int = 0
    brief: dict | None = None
    handoff: dict
    rubric: dict | None = None
    previous: list[dict] = []


class SeoIn(Common):
    brief: dict | None = None
    publish_kit: dict | None = None
    script: dict | None = None
    languages: list[str] = []
    competitors: list[dict] = []
    scorecard: dict | None = None


class Line(_In):
    i: int
    text: str


class TranslatorIn(_In):
    source_language: str = "en"
    languages: list[str] = Field(min_length=1)
    lines: list[Line] = Field(min_length=1)
    context: dict | None = None


class AnalystIn(Common):
    video: dict
    snapshot: dict | None = None
    history: list = []
    channel_baseline: dict | None = None
    script: dict | None = None
    beats: list = []
    brief: dict | None = None
    predicted: dict | None = None


class LearnerIn(Common):
    diagnoses: list[dict] = []
    productions: list[dict] = []
    half_life_days: float = 21
    max_age_days: float = 60


INPUT_MODELS = {
    "ideator": IdeatorIn,
    "strategist": StrategistIn,
    "brief_writer": BriefWriterIn,
    "critic": CriticIn,
    "seo": SeoIn,
    "translator": TranslatorIn,
    "analyst": AnalystIn,
    "learner": LearnerIn,
}
_TIMED = {"ideator", "strategist", "brief_writer", "analyst", "learner"}


@dataclass(frozen=True)
class Role:
    name: str
    config: config.RoleConfig
    schema: dict
    prompt_file: Path
    version: str  # hash of the prompt and schema: part of the cache key


def load_roles(settings) -> dict[str, Role]:
    """Writes each role's system prompt (the shared channel brief + the role's own) to
    $AIRTIME_DATA_DIR/brain/prompts/<role>.md: a stable file, so the prompt cache is reused."""
    cfgs = config.load_roles(
        settings.airtime_config_dir, settings.airtime_model, settings.airtime_effort
    )
    out_dir = settings.brain_dir / "prompts"
    out_dir.mkdir(parents=True, exist_ok=True)
    shared = (PROMPTS / "_channel.md").read_text()
    roles = {}
    for name, cfg in cfgs.items():
        text = shared.rstrip() + "\n\n" + (PROMPTS / f"{name}.md").read_text()
        path = out_dir / f"{name}.md"
        if not path.exists() or path.read_text() != text:
            path.write_text(text)
        schema = OUTPUT_SCHEMAS[name]
        version = hashlib.sha256((text + canonical(schema)).encode()).hexdigest()[:16]
        roles[name] = Role(name, cfg, schema, path, version)
    return roles


def prepare_input(role: str, raw: dict, config_dir: Path) -> dict:
    """Validate the input (raises pydantic.ValidationError) and fill what control left out from
    the config files, so a run is self-contained."""
    INPUT_MODELS[role].model_validate(raw)
    data = dict(raw)
    if role in _TIMED and not data.get("now"):
        data["now"] = iso(utcnow())
    if role != "translator" and not data.get("markets"):
        data["markets"] = config.load_markets(config_dir)["markets"]
    if role in ("critic", "brief_writer") and not data.get("rubric"):
        data["rubric"] = config.load_rubric(config_dir)
    if role == "seo" and not data.get("languages"):
        data["languages"] = config.load_markets(config_dir)["translate_to"]
    if role == "brief_writer" and not data.get("format"):
        data["format"] = {"name": "short", "duration_s": {"target": 50, "max": 60}}
    return data


def check(role: str, inp: dict, out: dict, names: dict[str, str]) -> tuple[dict, list[str]]:
    """Normalise a schema-valid output and list what is still wrong (sent back in the repair)."""
    errors: list[str] = []
    if role == "ideator":
        out["candidates"] = out["candidates"][: int(inp.get("max_candidates") or 15)]
    elif role == "strategist":
        out["opportunities"] = out["opportunities"][: int(inp.get("max_opportunities") or 5)]
        known = {m.get("code") for m in inp.get("markets") or []}
        for n, opp in enumerate(out["opportunities"]):
            if known and not any(m["code"] in known for m in opp["markets"]):
                errors.append(f"opportunities[{n}].markets: use the input markets {sorted(known)}")
    elif role == "brief_writer":
        total = sum(m["weight"] for m in out["markets"])
        if total > 0:
            for m in out["markets"]:
                m["weight"] = round(m["weight"] / total, 4)
    elif role == "critic":
        dims = (inp.get("rubric") or {}).get("dimensions") or []
        expected = [
            d["id"] for d in dims if not d.get("deterministic") and d.get("id") != "technical"
        ]
        expected = expected or CRITIC_DIMENSIONS
        seen, kept = set(), []
        for d in out["dimensions"]:
            if d["id"] in expected and d["id"] not in seen:
                seen.add(d["id"])
                kept.append(d)
        out["dimensions"] = sorted(kept, key=lambda d: expected.index(d["id"]))
        missing = [d for d in expected if d not in seen]
        if missing:
            errors.append(f"dimensions: score every one of {expected}; missing {missing}")
    elif role == "seo":
        have = {loc["language"] for loc in out["localizations"]}
        missing = [lang for lang in inp.get("languages") or [] if lang not in have]
        if missing:
            errors.append(f"localizations: missing languages {missing}")
        if len(",".join(out["tags"])) > 500:
            errors.append("tags: more than 500 characters in total; drop the weakest")
        thumb = out.get("thumbnail")
        if thumb and thumb.get("path"):
            path = names.get(thumb["path"]) or names.get(Path(thumb["path"]).name)
            if path:
                thumb["path"] = path
            elif names:
                errors.append(
                    f"thumbnail.path: use one of the attached files {sorted(set(names.values()))}"
                )
    elif role == "translator":
        wanted = [line["i"] for line in inp["lines"]]
        by_lang = {t["language"]: t for t in out["translations"]}
        for lang in inp["languages"]:
            got = [line["i"] for line in by_lang.get(lang, {}).get("lines", [])]
            if lang not in by_lang:
                errors.append(f"translations: missing language {lang}")
            elif sorted(got) != sorted(wanted):
                errors.append(
                    f"translations[{lang}]: exactly one line per i in {wanted}; got {got}"
                )
        out["translations"] = [by_lang[lang] for lang in inp["languages"] if lang in by_lang]
    elif role == "analyst":
        video_id = (inp.get("video") or {}).get("video_id")
        if video_id:
            out["video_id"] = video_id
    elif role == "learner":
        known = {item.get("id") for item in inp.get("learnings") or []}
        out["confirm"] = [i for i in out["confirm"] if i in known]
        out["retire"] = [r for r in out["retire"] if r["id"] in known]
    return out, errors
