"""Pure parsers, selectors.yaml and chrome-airtime.sh (dry run on a made-up Chrome folder)."""

import json
import os
import subprocess
from pathlib import Path

import pytest

from youtube import parse
from youtube.mockstudio.server import State, export_zip
from youtube.selectors import Selectors

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "chrome-airtime.sh"


@pytest.mark.parametrize(
    ("text", "value"),
    [("1,234", 1234), ("1.2K", 1200), ("2.9M", 2.9e6), ("", None), ("—", None), ("$0.12", 0.12)],
)
def test_number(text, value):
    assert parse.number(text) == value


def test_views_ages_durations():
    assert parse.views("1,234,567 views") == 1234567 and parse.views("No views") == 0
    assert parse.views("2.5M views") == 2500000
    assert parse.age_days("3 weeks ago") == 21 and parse.age_days("Streamed 2 hours ago") == round(2 / 24, 3)
    assert parse.seconds("1:02:03") == 3723 and parse.seconds("0:45") == 45 and parse.seconds("31.5") == 31.5


def test_search_sp_matches_youtube_filters():
    maps = Selectors.load().raw("search")
    assert parse.search_sp("upload_date", None, None, maps) == "CAI="
    assert parse.search_sp(None, None, "video", maps) == "EgIQAQ=="
    assert parse.search_sp(None, "today", None, maps) == "EgIIAg=="
    assert parse.search_sp(None, "week", "shorts", maps) == "EgQIAxAJ"
    assert parse.search_sp("relevance", None, None, maps) is None


def test_export_zip_and_retention(tmp_path):
    name, data = export_zip(State(), {"dimension": "VIDEO"})
    path = tmp_path / name
    path.write_bytes(data)
    tables = parse.read_export(path)
    assert tables["table"][0]["Content"] == "Total" and tables["chart"][0]["Date"] == "2026-11-27"
    cfg = Selectors.load().raw("analytics")
    m = parse.metrics(tables["table"][1], cfg["columns"])
    assert m["views"] == 1000 and m["avg_view_duration_s"] == 30 and m["ctr_pct"] is None
    assert parse.studio_date("Nov 28, 2026") == "2026-11-28T00:00:00Z"
    curve = parse.find_retention(
        {"x": {"audienceRetention": {"points": [[1]], "curve": [100, 90, 80, 70, 60]}}}
    )
    assert curve[0] == {"t_ratio": 0.0, "audience_watch_ratio": 1.0} and curve[-1]["t_ratio"] == 1.0


def test_selectors_override_merges(tmp_path):
    override = tmp_path / "selectors.yaml"
    override.write_text("upload:\n  create_button: ['#new-create']\n")
    sel = Selectors.load(override)
    assert sel.candidates("upload.create_button") == ["#new-create"]
    assert sel.candidates("upload.done_button")[0] == "ytcp-uploads-dialog #done-button"
    assert sel.candidates("details.playlist_item", name='A "quoted" list')[0].endswith(
        'has-text("A \\"quoted\\" list")'
    )
    assert sel.language_name("pt-BR") == "Portuguese"


def _chrome_dirs(tmp_path: Path) -> dict[str, str]:
    src = tmp_path / "google-chrome"
    profile = src / "Profile 15"
    (profile / "Cache").mkdir(parents=True)
    (profile / "Network").mkdir()
    (profile / "Network" / "Cookies").write_text("c")
    (profile / "Cache" / "data_0").write_text("x")
    (src / "Local State").write_text(
        json.dumps(
            {
                "profile": {
                    "info_cache": {"Default": {"name": "Person 1"}, "Profile 15": {"name": "Lockstep-Studio"}}
                }
            }
        )
    )
    return {
        "CHROME_SOURCE_DIR": str(src),
        "AIRTIME_CHROME_USER_DATA_DIR": str(tmp_path / "airtime-chrome"),
        "CHROME_CDP_PORT": "1",
        "PATH": os.environ["PATH"],
        "HOME": str(tmp_path),
    }


def test_chrome_script_dry_run(tmp_path):
    env = _chrome_dirs(tmp_path)
    out = subprocess.run(
        ["bash", str(SCRIPT), "--dry-run"], env=env, capture_output=True, text=True, check=True
    )
    assert "Profile 15/ → " in out.stdout and "Number of files: 3 (reg: 1, dir: 2)" in out.stdout
    assert "--remote-debugging-address=127.0.0.1" in out.stdout and "0.0.0.0" not in out.stdout
    assert not (tmp_path / "airtime-chrome").exists()  # a dry run changes nothing


def test_chrome_script_unknown_profile(tmp_path):
    env = _chrome_dirs(tmp_path) | {"CHROME_PROFILE_NAME": "Nope"}
    out = subprocess.run(["bash", str(SCRIPT), "--dry-run"], env=env, capture_output=True, text=True)
    assert out.returncode != 0 and "0 Chrome profiles are named 'Nope'" in out.stderr


def test_publish_at_and_tags():
    from datetime import UTC, datetime, timedelta

    from youtube.models import UploadRequest

    at = datetime(2026, 11, 29, 10, 7, tzinfo=UTC)
    base = {
        "upload_id": "upl_x",
        "video_path": "/v.mp4",
        "title": "t",
        "description": "",
        "visibility": "public",
    }
    assert UploadRequest(**base, schedule_at=at + timedelta(hours=2)).publish_at(at) == at + timedelta(
        hours=2
    )
    assert UploadRequest(**base, schedule_at=at - timedelta(minutes=1)).publish_at(at) is None  # passed: now
    soon = UploadRequest(**base, schedule_at=at + timedelta(minutes=5)).publish_at(at)
    assert soon == datetime(2026, 11, 29, 10, 30, tzinfo=UTC)  # too close: the next quarter hour after 15 min
    assert UploadRequest(**base, schedule_at=at + timedelta(hours=2), dry_run=True).publish_at(at) is None
    with pytest.raises(ValueError, match="comma"):
        UploadRequest(**base, tags=["space, science"])


def test_checks_issue_and_xpath_names():
    sel = Selectors.load()
    issue = sel.text("checks_issue")
    assert not issue.search("Checks complete. No issues found.")
    assert not issue.search("Checking for copyright issues")
    assert issue.search("Checks complete. Copyright-protected content found.")
    xpath = [c for c in sel.candidates("details.playlist_item", name='It\'s "x"') if c.startswith("xpath=")]
    assert xpath == ['xpath=//*[normalize-space(text())=concat("It\'s ", \'"\', "x", \'"\', "")]']
