"""A mock of YouTube Studio and YouTube search for the tests (and for trying the flows by hand):
the same element names, ids and URLs as the real pages, closely enough for selectors.yaml.

    airtime-mock-studio --port 18090      then YOUTUBE_STUDIO_URL=YOUTUBE_WEB_URL=http://127.0.0.1:18090

What the flows did is recorded and served at GET /__mock/state; POST /__mock/reset changes the
scenario ({"signed_in": false}, {"daily_limit": true}, {"upload_ms": 500}, {"videos": {...}}).
"""

import argparse
import copy
import io
import json
import re
import threading
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from importlib import resources
from typing import Any
from urllib.parse import parse_qs, urlsplit

CHANNEL_ID = "UCmockAirtimeChannel0000"
CHANNEL_NAME = "Lockstep Studio Mock"
SUBSCRIBERS = 1234
DEFAULTS: dict[str, Any] = {"signed_in": True, "daily_limit": False, "upload_ms": 1200, "videos": {}}
COUNTRIES = [("US", 0.4), ("IN", 0.3), ("GB", 0.2), ("DE", 0.1)]
SOURCES = [("Shorts feed", 0.8), ("YouTube search", 0.15), ("Browse features", 0.05)]


class State:
    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.reset({})

    def reset(self, options: dict[str, Any]) -> None:
        with self.lock:
            self.data = copy.deepcopy(DEFAULTS) | copy.deepcopy(options)
            self.counter = len(self.data["videos"])

    def snapshot(self) -> dict[str, Any]:
        with self.lock:
            return copy.deepcopy(self.data)

    def new_video(self, filename: str, size: int) -> dict[str, Any]:
        with self.lock:
            if self.data["daily_limit"]:
                return {"error": "Daily upload limit reached. You can upload more videos in 24 hours."}
            self.counter += 1
            vid = f"mockvid{self.counter:04d}"
            self.data["videos"][vid] = {
                "video_id": vid,
                "filename": filename,
                "size": size,
                "status": "uploading",
                "title": filename.rsplit(".", 1)[0],
                "description": "",
                "tags": [],
                "localizations": {},
                "captions": {},
                "language": None,
                "saves": 0,
            }
            return {"video_id": vid, "upload_ms": self.data["upload_ms"]}

    def video(self, vid: str) -> dict[str, Any] | None:
        with self.lock:
            return copy.deepcopy(self.data["videos"].get(vid))

    def patch(self, vid: str, patch: dict[str, Any]) -> dict[str, Any] | None:
        with self.lock:
            video = self.data["videos"].get(vid)
            if video is None:
                return None
            for key, value in patch.items():
                if key in ("localizations", "captions"):
                    video[key].update(value)
                else:
                    video[key] = value
            video["saves"] += 1
            return copy.deepcopy(video)


def _page(name: str) -> str:
    return resources.files("youtube.mockstudio").joinpath(name).read_text()


def _csv(rows: list[list[Any]]) -> str:
    out = io.StringIO()
    for row in rows:
        out.write(",".join(_cell(c) for c in row) + "\r\n")
    return out.getvalue()


def _cell(value: Any) -> str:
    text = "" if value is None else str(value)
    return f'"{text}"' if any(c in text for c in ',"\n') else text


METRIC_HEADERS = [
    "Views",
    "Engaged views",
    "Watch time (hours)",
    "Average view duration",
    "Average percentage viewed (%)",
    "Impressions",
    "Impressions click-through rate (%)",
    "Stayed to watch (%)",
    "Likes",
    "Comments added",
    "Shares",
    "Subscribers gained",
    "Estimated revenue (USD)",
    "RPM (USD)",
]


def _metrics(views: int) -> list[Any]:
    return [
        views,
        round(views * 0.8),
        round(views * 30 / 3600, 4),
        "0:00:30",
        66.7,
        "",
        "",
        71.5,
        round(views * 0.04),
        round(views * 0.002),
        round(views * 0.004),
        round(views * 0.003),
        round(views / 1000 * 0.12, 3),
        0.12,
    ]


def export_zip(state: State, query: dict[str, str]) -> tuple[str, bytes]:
    """Studio's "Export current view" → .zip with Table data.csv, Chart data.csv and Totals.csv."""
    dimension, entity = query.get("dimension", "VIDEO"), query.get("entity_id", CHANNEL_ID)
    videos = list(state.snapshot()["videos"].values()) or [
        {"video_id": "mockold0001", "title": "An older Short", "filename": "old.mp4"}
    ]
    if dimension == "VIDEO":
        head = ["Content", "Video title", "Video publish time", "Duration", *METRIC_HEADERS]
        rows = [
            [v["video_id"], v.get("title"), "Nov 28, 2026", 31, *_metrics(1000 * (i + 1))]
            for i, v in enumerate(videos)
        ]
        total = sum(1000 * (i + 1) for i in range(len(videos)))
        table = [head, ["Total", "", "", "", *_metrics(total)], *rows]
    elif dimension == "COUNTRY":
        head = ["Geography", *METRIC_HEADERS]
        table = [head, ["Total", *_metrics(1000)], *[[c, *_metrics(round(1000 * w))] for c, w in COUNTRIES]]
    else:
        head = ["Traffic source", *METRIC_HEADERS]
        table = [head, ["Total", *_metrics(1000)], *[[s, *_metrics(round(1000 * w))] for s, w in SOURCES]]
    chart = [["Date", "Views"], ["2026-11-27", 400], ["2026-11-28", 600]]
    totals = [["Date", "Views"], ["Total", 1000]]
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("Table data.csv", _csv(table))
        z.writestr("Chart data.csv", _csv(chart))
        z.writestr("Totals.csv", _csv(totals))
    name = f"{dimension.title()} 2026-11-01_2026-11-28 {entity}.zip"
    return name, buf.getvalue()


def search_data(query: str) -> dict[str, Any]:
    """A ytInitialData with long videos, Shorts as videoRenderer and Shorts as a lockup view model."""
    videos = [
        {
            "videoRenderer": {
                "videoId": f"mocksrch{i:03d}",
                "title": {"runs": [{"text": f"{query} explained, part {i}"}]},
                "ownerText": {"runs": [{"text": "Mock Channel"}]},
                "viewCountText": {"simpleText": f"{(i + 1) * 12345:,} views"},
                "publishedTimeText": {"simpleText": f"{i + 1} days ago"},
                "lengthText": {"simpleText": "0:45" if i % 2 else "12:34"},
                "navigationEndpoint": {
                    "commandMetadata": {
                        "webCommandMetadata": {
                            "url": f"/shorts/mocksrch{i:03d}" if i % 2 else f"/watch?v=mocksrch{i:03d}"
                        }
                    }
                },
            }
        }
        for i in range(6)
    ]
    shelf = {
        "reelShelfRenderer": {
            "items": [
                {
                    "shortsLockupViewModel": {
                        "onTap": {"innertubeCommand": {"reelWatchEndpoint": {"videoId": f"mockshrt{i:03d}"}}},
                        "overlayMetadata": {
                            "primaryText": {"content": f"{query} in 30 seconds #{i}"},
                            "secondaryText": {"content": f"{i + 1}.5M views"},
                        },
                    }
                }
                for i in range(3)
            ]
        }
    }
    contents = [*videos[:3], shelf, *videos[3:]]
    return {
        "contents": {
            "twoColumnSearchResultsRenderer": {
                "primaryContents": {
                    "sectionListRenderer": {"contents": [{"itemSectionRenderer": {"contents": contents}}]}
                }
            }
        }
    }


def retention_json(video_id: str) -> dict[str, Any]:
    points = [
        {"elapsedVideoTimeRatio": i / 10, "audienceWatchRatio": round(1 - 0.05 * i, 3)} for i in range(11)
    ]
    return {
        "responseContext": {},
        "cards": [{"audienceRetentionCard": {"videoId": video_id, "retentionCurve": points}}],
    }


class Handler(BaseHTTPRequestHandler):
    state: State  # set on the subclass made by make_server

    def log_message(self, *args: Any) -> None:
        pass

    def _send(
        self,
        code: int,
        body: bytes | str,
        ctype: str = "text/html; charset=utf-8",
        headers: dict[str, str] | None = None,
    ) -> None:
        data = body.encode() if isinstance(body, str) else body
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)

    def _json(self, data: Any, code: int = 200) -> None:
        self._send(code, json.dumps(data), "application/json")

    def _redirect(self, location: str) -> None:
        self.send_response(302)
        self.send_header("Location", location)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _body(self) -> Any:
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b""
        return json.loads(raw) if raw else {}

    def do_GET(self) -> None:
        url = urlsplit(self.path)
        path, query = url.path, {k: v[0] for k, v in parse_qs(url.query).items()}
        state = self.state.snapshot()
        if path == "/":
            if state["signed_in"]:
                self._redirect(f"/channel/{CHANNEL_ID}" + (f"?{url.query}" if url.query else ""))
            else:
                self._redirect("/ServiceLogin?service=youtube&continue=%2F")
        elif path == "/ServiceLogin":
            self._send(
                200,
                "<!doctype html><html lang='en'><title>Sign in</title><h1>Sign in</h1>"
                "<p>to continue to YouTube</p></html>",
            )
        elif path.startswith(("/channel/", "/video/")):
            if not state["signed_in"]:
                return self._redirect("/ServiceLogin?service=youtube")
            html = (
                _page("studio.html")
                .replace("{{CHANNEL_ID}}", CHANNEL_ID)
                .replace("{{CHANNEL_NAME}}", CHANNEL_NAME)
                .replace("{{SUBSCRIBERS}}", f"{SUBSCRIBERS:,}")
            )
            self._send(200, html)
        elif path == "/static/studio.js":
            self._send(200, _page("studio.js"), "text/javascript")
        elif path == "/results":
            q = query.get("search_query", "")
            data = json.dumps(search_data(q)).replace("</", "<\\/")
            self._send(
                200,
                f"<!doctype html><html lang='en'><head><title>{q} - YouTube</title></head><body>"
                f"<ytd-app><ytd-search><div id='contents'><ytd-video-renderer>{q}</ytd-video-renderer>"
                f"</div></ytd-search></ytd-app><script>var ytInitialData = {data};</script></body></html>",
            )
        elif path == "/__mock/state":
            self._json(state)
        elif m := re.fullmatch(r"/__mock/api/videos/([\w-]+)", path):
            video = self.state.video(m.group(1))
            self._json(video or {"error": "not found"}, 200 if video else 404)
        elif path == "/__mock/export":
            name, data = export_zip(self.state, query)
            self._send(
                200, data, "application/zip", {"Content-Disposition": f'attachment; filename="{name}"'}
            )
        else:
            self._send(404, "not found", "text/plain")

    def do_POST(self) -> None:
        path = urlsplit(self.path).path
        body = self._body()
        if path == "/__mock/reset":
            self.state.reset(body)
            self._json(self.state.snapshot())
        elif path == "/__mock/api/upload":
            self._json(self.state.new_video(body.get("filename", "video.mp4"), int(body.get("size", 0))))
        elif m := re.fullmatch(r"/__mock/api/videos/([\w-]+)", path):
            video = self.state.patch(m.group(1), body)
            self._json(video or {"error": "not found"}, 200 if video else 404)
        elif path.startswith("/youtubei/v1/yta_web/"):
            self._json(retention_json(body.get("video_id", "")))
        else:
            self._send(404, "not found", "text/plain")


def make_server(host: str = "127.0.0.1", port: int = 0) -> tuple[ThreadingHTTPServer, State]:
    state = State()
    handler = type("MockHandler", (Handler,), {"state": state})
    server = ThreadingHTTPServer((host, port), handler)
    server.daemon_threads = True
    return server, state


def start_in_thread(port: int = 0) -> tuple[ThreadingHTTPServer, State, str]:
    server, state = make_server(port=port)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, state, f"http://127.0.0.1:{server.server_address[1]}"


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--port", type=int, default=18090)
    parser.add_argument("--signed-out", action="store_true")
    args = parser.parse_args()
    server, state = make_server(port=args.port)
    if args.signed_out:
        state.reset({"signed_in": False})
    print(f"mock Studio on http://127.0.0.1:{args.port}")
    server.serve_forever()


if __name__ == "__main__":
    main()
