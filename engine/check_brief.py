"""Check authoring inputs. Only a viewer can judge whether the idea lands."""
import json
import math
import re
import sys
from common import load_config, load_script, project_dir

SECTIONS = ("promise", "opening", "shot plan", "payoff", "look and sound", "test")
LEGACY = ("audience and promise", "angle", "story", "hook", "world and hero",
          "shot plan", "pacing", "look", "sound and voice", "what would make this fail")


def read(path):
    if not path.is_file():
        return ""
    return re.sub(r"<!--.*?-->", "", path.read_text(encoding="utf-8-sig"), flags=re.S).strip()


def sections(text):
    parts = re.split(r"^##[ \t]+(.+?)[ \t]*$", text, flags=re.M)
    return {parts[i].strip().lower(): parts[i + 1].strip() for i in range(1, len(parts), 2)}


def parse_plan(body):
    """Markdown bullets. Only two separators are structural."""
    rows = []
    for line in body.splitlines():
        if not line.strip():
            continue
        parts = [p.strip() for p in re.sub(r"^[-*]\s+", "", line.strip()).split("|", 2)]
        if len(parts) != 3 or not all(parts):
            raise ValueError("Shot plan needs one '- beat_id | visible change | viewer inference' per line")
        rows.append(parts)
    return rows


def problems(root):
    brief = read(root / "docs/creative_brief.md")
    fields = sections(brief)
    legacy = "audience and promise" in fields and "promise" not in fields
    if re.search(r"\bTODO\b", brief, re.I):
        yield "Replace the TODOs in docs/creative_brief.md"
    for heading in LEGACY if legacy else SECTIONS:
        if not fields.get(heading):
            yield f"Fill the section '## {heading}' in docs/creative_brief.md"
    if len(fields) > 1 and len(set(fields.values())) == 1:
        yield "The same text appears in every section"
    style = json.loads(read(root / "style.json") or "{}")
    name = style.get("name") if isinstance(style, dict) else None
    if not isinstance(name, str) or not name.strip() or name.strip().lower() == "todo":
        yield "Choose a name in style.json"
    elif name.lower() not in fields.get("look" if legacy else "look and sound", "").lower():
        yield f"Name the chosen style '{name}' in the look section"
    if legacy:
        return  # historical productions have prose plans, and no required row schema
    evidence = read(root / "docs/sources.md")
    if not re.sub(r"^#.*$", "", evidence, flags=re.M).strip() or re.search(r"\bTODO\b", evidence, re.I):
        yield "Record sources or a reproducible derivation in docs/sources.md"
    plan = parse_plan(fields.get("shot plan", ""))
    script = load_script(root)
    beats = script.BEATS
    ids = [b["id"] for b in beats]
    if not ids or len(set(ids)) != len(ids):
        yield "script.py needs at least one beat and unique ids"
    if [p[0] for p in plan] != ids:
        yield f"Shot plan ids must match script.py in order. Expected {ids}, got {[p[0] for p in plan]}"
    for b in beats:
        if not b.get("title") or not b.get("takes"):
            yield f"Beat {b['id']} needs a title and at least one take"
        for line, delay in b.get("takes", []):
            if not line.strip() or not math.isfinite(delay) or delay < 0:
                yield f"Beat {b['id']} needs spoken text and a finite, nonnegative pause"
    cfg = load_config(root)
    chapters = cfg.get("chapters", [])
    for item in [cfg, *chapters]:
        lead = item.get("lead")
        if lead is not None and (type(lead) not in (float, int) or not math.isfinite(lead)):
            yield "Video and chapter leads must be finite seconds"
    for key in ("LEAD_IN", "TAIL"):
        value = getattr(script, key, 0)
        if not isinstance(value, (float, int)) or not math.isfinite(value) or value < 0:
            yield f"{key} must be a finite, nonnegative duration"
    chapter_ids = [c["id"] for c in chapters]
    if len(set(chapter_ids)) != len(chapter_ids) or set(chapter_ids) - set(ids):
        yield "video.json chapters must name unique beats from script.py"


def main():
    root = project_dir()
    try:
        errors = list(problems(root))
    except (AttributeError, KeyError, OSError, SyntaxError, TypeError, ValueError) as exc:
        sys.exit(f"Check the brief, script and project files ({type(exc).__name__}): {exc}")
    if errors:
        sys.exit("Direction needs work\n  - " + "\n  - ".join(errors))
    print("Brief and style checked. Review the timed edit to judge the idea.")


if __name__ == "__main__":
    main()
