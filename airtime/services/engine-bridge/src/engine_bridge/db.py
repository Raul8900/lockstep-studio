"""SQLite store at $AIRTIME_DATA_DIR/engine/bridge.db: jobs (one JSON document each) and events
(one global, monotonic `seq`)."""

import json
import sqlite3
import threading
from pathlib import Path

from .util import iso

SCHEMA = """
CREATE TABLE IF NOT EXISTS jobs (
  job_id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL UNIQUE,
  state TEXT NOT NULL,
  doc TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS jobs_state ON jobs(state, created_at);
CREATE TABLE IF NOT EXISTS events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  job_id TEXT NOT NULL,
  revision INTEGER,
  type TEXT NOT NULL,
  stage TEXT,
  data TEXT
);
CREATE INDEX IF NOT EXISTS events_job ON events(job_id, seq);
"""


class Store:
    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self._db = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
        self._db.execute("PRAGMA journal_mode=WAL")
        self._db.execute("PRAGMA busy_timeout=5000")
        self._db.executescript(SCHEMA)
        self._lock = threading.Lock()

    def close(self) -> None:
        with self._lock:
            self._db.close()

    # jobs -------------------------------------------------------------------------------------
    def insert_job(self, job: dict) -> None:
        with self._lock:
            self._db.execute(
                "INSERT INTO jobs (job_id, request_id, state, doc, created_at, updated_at) VALUES (?,?,?,?,?,?)",
                (job["job_id"], job["request_id"], job["state"], json.dumps(job), job["created_at"],
                 job["updated_at"]),
            )

    def save_job(self, job: dict) -> None:
        job["updated_at"] = iso()
        with self._lock:
            self._db.execute(
                "UPDATE jobs SET state=?, doc=?, updated_at=? WHERE job_id=?",
                (job["state"], json.dumps(job), job["updated_at"], job["job_id"]),
            )

    def get_job(self, job_id: str) -> dict | None:
        with self._lock:
            row = self._db.execute("SELECT doc FROM jobs WHERE job_id=?", (job_id,)).fetchone()
        return json.loads(row[0]) if row else None

    def job_by_request(self, request_id: str) -> dict | None:
        with self._lock:
            row = self._db.execute("SELECT doc FROM jobs WHERE request_id=?", (request_id,)).fetchone()
        return json.loads(row[0]) if row else None

    def list_jobs(self, state: str | None = None, limit: int = 50) -> list[dict]:
        sql, args = "SELECT doc FROM jobs", []
        if state:
            states = [s for s in state.split(",") if s]
            sql += f" WHERE state IN ({','.join('?' * len(states))})"
            args += states
        sql += " ORDER BY created_at DESC, job_id DESC LIMIT ?"
        with self._lock:
            rows = self._db.execute(sql, (*args, limit)).fetchall()
        return [json.loads(r[0]) for r in rows]

    # events -----------------------------------------------------------------------------------
    def add_event(self, job_id: str, revision: int | None, type_: str, stage: str | None,
                  data: dict | None) -> dict:
        ts = iso()
        with self._lock:
            cur = self._db.execute(
                "INSERT INTO events (ts, job_id, revision, type, stage, data) VALUES (?,?,?,?,?,?)",
                (ts, job_id, revision, type_, stage, json.dumps(data) if data is not None else None),
            )
            seq = cur.lastrowid
        return {"seq": seq, "ts": ts, "job_id": job_id, "revision": revision, "type": type_,
                "stage": stage, "data": data}

    def events(self, job_id: str, after: int = 0, limit: int = 1000) -> list[dict]:
        with self._lock:
            rows = self._db.execute(
                "SELECT seq, ts, job_id, revision, type, stage, data FROM events "
                "WHERE job_id=? AND seq>? ORDER BY seq LIMIT ?",
                (job_id, after, limit),
            ).fetchall()
        return [{"seq": r[0], "ts": r[1], "job_id": r[2], "revision": r[3], "type": r[4], "stage": r[5],
                 "data": json.loads(r[6]) if r[6] else None} for r in rows]
