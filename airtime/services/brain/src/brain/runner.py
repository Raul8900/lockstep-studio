"""Runs a role: `claude -p` in an empty temp dir, on an account from the pool.

One attempt = one `claude` process. A usage limit or a sign-in failure moves the run to the next
account (each account at most once per run). An output that fails the schema or the role's checks
gets one repair attempt on the same account. Transcripts go to $AIRTIME_DATA_DIR/brain/runs/<id>/.
"""

import asyncio
import hashlib
import json
import logging
import os
import shutil
import signal
import tempfile
import time
from dataclasses import dataclass, field
from datetime import timedelta
from pathlib import Path

from jsonschema import Draft202012Validator

from . import fake, files, limits
from .accounts import Account, Unavailable, child_env
from .roles import Role, check
from .store import USAGE_KEYS
from .stream import StreamParser
from .util import canonical, compact, iso, new_id, redact, utcnow

log = logging.getLogger("brain.runner")
STREAM_LIMIT = 64 * 1024 * 1024  # one stream-json line can carry a whole tool result


@dataclass
class Attempt:
    parser: StreamParser
    stderr: str = ""
    exit_code: int | None = None
    timed_out: bool = False
    usage: dict = field(default_factory=dict)

    def failure(self) -> limits.Failure | None:
        p = self.parser
        if p.succeeded and p.output() is not None:
            return None
        status = (p.result or {}).get("api_error_status")  # the HTTP status of a failed API call
        if p.api_error in ("rate_limit", "billing_error") or p.rejected_until or status == 429:
            text = p.failure_text(self.stderr)
            when = p.rejected_until or limits.parse_reset(text)
            return limits.Failure("rate_limited", text.strip()[:300] or "rate limited", when)
        if p.api_error == "authentication_failed" or status == 401:
            return limits.Failure("auth_failed", p.failure_text(self.stderr).strip()[:300])
        return limits.classify(p.failure_text(self.stderr))


def validate(schema: dict, output) -> list[str]:
    if not isinstance(output, dict):
        return ["no structured output was returned"]
    errors = []
    for e in sorted(Draft202012Validator(schema).iter_errors(output), key=lambda e: list(e.path)):
        where = "/".join(str(p) for p in e.path) or "(root)"
        errors.append(f"{where}: {e.message[:300]}")
    return errors[:20]


class Runner:
    def __init__(self, settings, store, pool, roles: dict[str, Role]):
        self.settings = settings
        self.store = store
        self.pool = pool
        self.roles = roles
        self.runs_dir = settings.brain_dir / "runs"
        self.runs_dir.mkdir(parents=True, exist_ok=True)
        self.sem = asyncio.Semaphore(max(1, settings.brain_max_concurrency))
        self.tasks: set[asyncio.Task] = set()

    # --- API ----------------------------------------------------------------------------------

    def input_hash(self, role: Role, inp: dict, paths: list[str], model: str, effort: str) -> str:
        h = hashlib.sha256()
        for part in (role.name, role.version, model, effort, canonical(inp)):
            h.update(part.encode() + b"\0")
        for p in paths:
            h.update(Path(p).name.encode() + b"\0" + hashlib.sha256(Path(p).read_bytes()).digest())
        return h.hexdigest()

    async def submit(
        self,
        role_name: str,
        inp: dict,
        paths: list[str],
        wait: bool,
        timeout_s: int | None,
        options: dict,
    ) -> dict:
        role = self.roles[role_name]
        model = options.get("model") or role.config.model
        effort = options.get("effort") or role.config.effort
        run = {
            "run_id": new_id("run"),
            "role": role.name,
            "state": "queued",
            "output": None,
            "error": None,
            "usage": dict.fromkeys(USAGE_KEYS, 0),
            "account_id": None,
            "model": model,
            "effort": effort,
            "num_turns": None,
            "duration_ms": None,
            "session_id": None,
            "cached": False,
            "created_at": iso(utcnow()),
            "finished_at": None,
        }
        ihash = self.input_hash(role, inp, paths, model, effort)
        self.store.save_run(run, ihash)
        rundir = self.runs_dir / run["run_id"]
        rundir.mkdir(parents=True, exist_ok=True)
        (rundir / "input.json").write_text(
            json.dumps({"input": inp, "files": paths}, ensure_ascii=False, indent=1)
        )
        task = asyncio.create_task(
            self._execute(run, role, inp, paths, ihash, timeout_s or role.config.timeout_s)
        )
        self.tasks.add(task)
        task.add_done_callback(self.tasks.discard)
        if not wait:
            return run
        await asyncio.shield(task)  # a client that hangs up does not kill the run
        return self.store.get_run(run["run_id"])

    # --- one run ------------------------------------------------------------------------------

    async def _execute(self, run, role: Role, inp, paths, ihash, timeout_s) -> None:
        started = time.monotonic()
        try:
            not_before = utcnow() - timedelta(hours=self.settings.brain_cache_ttl_h)
            hit = self.store.cached_run(ihash, not_before)
            if hit:
                run.update(
                    state="succeeded",
                    output=hit["output"],
                    cached=True,
                    cached_from=hit.get("cached_from") or hit["run_id"],
                    session_id=hit.get("session_id"),
                )
                return
            async with self.sem:
                run["state"] = "running"
                self.store.save_run(run)
                if self.settings.airtime_fake:
                    await self._fake(run, role, inp, paths)
                else:
                    await self._claude(run, role, inp, paths, timeout_s)
        except asyncio.CancelledError:
            self._fail(run, "interrupted", "brain stopped during the run")
            raise
        except Exception as exc:
            log.exception("run %s failed", run["run_id"])
            self._fail(run, "internal", f"{type(exc).__name__}: {exc}")
        finally:
            run["duration_ms"] = int((time.monotonic() - started) * 1000)
            run["finished_at"] = iso(utcnow())
            out_file = self.runs_dir / run["run_id"] / "run.json"
            out_file.write_text(json.dumps(run, ensure_ascii=False, indent=1))
            self.store.save_run(run)

    @staticmethod
    def _fail(run, code: str, message: str, details=None) -> None:
        run.update(
            state="failed", error={"code": code, "message": message, "details": details or {}}
        )

    def _add_usage(self, run, account_id, usage) -> None:
        for k in USAGE_KEYS:
            run["usage"][k] += int(usage.get(k) or 0)
        self.store.add_usage(account_id, usage, run_id=run["run_id"], role=run["role"])

    async def _fake(self, run, role: Role, inp, paths) -> None:
        try:
            account = await self.pool.choose(set())
        except Unavailable as u:
            run.update(state="failed", error=u.error())
            return
        await asyncio.sleep(self.settings.brain_fake_delay_s)
        output = fake.output(role.name, inp, paths)
        errors = validate(role.schema, output)
        if not errors:
            output, errors = check(role.name, inp, output, {p: p for p in paths})
        usage = {
            "input_tokens": 1800,
            "output_tokens": 600,
            "cache_read_input_tokens": 12000,
            "cache_creation_input_tokens": 0,
        }
        self._add_usage(run, account.id, usage)
        events = [
            {"type": "system", "subtype": "init", "fake": True, "model": run["model"]},
            {
                "type": "result",
                "subtype": "success",
                "is_error": False,
                "structured_output": output,
            },
        ]
        (self.runs_dir / run["run_id"] / "attempt-1.jsonl").write_text(
            "".join(compact(e) + "\n" for e in events)
        )
        if errors:
            self._fail(run, "invalid_output", "the canned output is invalid", {"errors": errors})
            return
        run.update(
            state="succeeded",
            output=output,
            account_id=account.id,
            num_turns=1,
            session_id="fake-" + run["run_id"],
        )

    async def _claude(self, run, role: Role, inp, paths, timeout_s) -> None:
        workdir = Path(tempfile.mkdtemp(prefix=f"airtime-{run['run_id']}-"))
        try:
            prepared = files.prepare(paths, workdir)
            content = self._content(role, inp, prepared, workdir)
            names = prepared.names()
            tried: set[str] = set()
            n = 0
            deadline = time.monotonic() + timeout_s  # for the whole run, failovers included
            while True:
                try:
                    account = await self.pool.choose(tried)
                except Unavailable as u:
                    run.update(state="failed", error=u.error())
                    return
                tried.add(account.id)
                run["account_id"] = account.id
                message, output, errors = content, None, []
                for repair in (False, True):
                    if repair:
                        message = content + [{"type": "text", "text": _repair_text(output, errors)}]
                    left = deadline - time.monotonic()
                    if left < 1:
                        self._fail(run, "timeout", f"no result within {timeout_s} s")
                        return
                    n += 1
                    att = await self._attempt(run, role, account, message, workdir, left, n)
                    self._add_usage(run, account.id, att.usage)
                    fail = att.failure()
                    if fail:
                        break
                    if att.timed_out:
                        self._fail(run, "timeout", f"no result within {timeout_s} s")
                        return
                    p = att.parser
                    output = p.output()
                    api_failed = (p.result or {}).get("is_error") or p.subtype not in (
                        "success",
                        "error_max_structured_output_retries",
                    )
                    if output is None and api_failed:  # an API error, not a bad answer
                        self._fail(
                            run,
                            "claude_error",
                            _excerpt(p, att),
                            {"subtype": p.subtype, "exit_code": att.exit_code, "attempt": n},
                        )
                        return
                    errors = validate(role.schema, output)
                    if not errors:
                        output, errors = check(role.name, inp, output, names)
                    if not errors:
                        self.pool.mark_ok(account)
                        run.update(
                            state="succeeded",
                            output=output,
                            session_id=p.session_id,
                            num_turns=(p.result or {}).get("num_turns"),
                            model=p.model or run["model"],
                        )
                        return
                    log.info("run %s attempt %d: invalid output: %s", run["run_id"], n, errors[:3])
                else:
                    self._fail(
                        run,
                        "invalid_output",
                        "the output failed validation after one repair",
                        {"errors": errors},
                    )
                    return
                if fail.kind == "rate_limited":
                    self.pool.mark_limited(account, fail.resets_at, fail.message)
                else:
                    self.pool.mark_auth_failed(account, fail.message)
        finally:
            shutil.rmtree(workdir, ignore_errors=True)

    # --- one claude process -------------------------------------------------------------------

    def _args(self, role: Role, model: str, effort: str) -> list[str]:
        tools = ",".join(role.config.tools)
        args = [
            "-p",
            "--output-format",
            "stream-json",
            "--input-format",
            "stream-json",
            "--verbose",
            "--model",
            model,
            "--effort",
            effort,
            "--max-turns",
            str(role.config.max_turns),
            "--json-schema",
            compact(role.schema),
            "--tools",
            tools,
            "--setting-sources",
            "",
            "--strict-mcp-config",
            "--disable-slash-commands",
            "--exclude-dynamic-system-prompt-sections",
            "--no-session-persistence",
            "--permission-mode",
            "dontAsk",
            "--append-system-prompt-file",
            str(role.prompt_file),
        ]
        if tools:
            args += ["--allowedTools", tools]
        return args

    def _content(self, role: Role, inp: dict, prepared: files.Prepared, workdir: Path) -> list:
        parts = [f"Input for this {role.name} run:", "<input>", compact(inp), "</input>"]
        if prepared.images:
            parts += ["", "Attached images, in order (also in your working directory):"]
            parts += [f"{i}. {name} — {orig}" for i, (name, orig) in enumerate(prepared.images, 1)]
        if prepared.left_out:
            parts.append(f"Left out to save tokens: {', '.join(prepared.left_out)}")
        for name, orig, text in prepared.texts:
            parts += ["", f'<file name="{name}" path="{orig}">', text, "</file>"]
        if prepared.others:
            parts += [
                "",
                "Other files in your working directory: "
                + ", ".join(f"{n} ({o})" for n, o in prepared.others),
            ]
        parts += [
            "",
            "Work as your role describes, then return the result as the structured output.",
        ]
        content = [{"type": "text", "text": "\n".join(parts)}]
        content += [files.image_block(workdir / name) for name, _ in prepared.images]
        return content

    async def _attempt(
        self,
        run,
        role: Role,
        account: Account,
        content: list,
        workdir: Path,
        timeout_s: float,
        n: int,
    ) -> Attempt:
        args = self._args(role, run["model"], run["effort"])
        rundir = self.runs_dir / run["run_id"]
        header = {
            "type": "airtime_attempt",
            "attempt": n,
            "account_id": account.id,
            "at": iso(utcnow()),
            "args": [a if len(a) < 200 else "<…>" for a in args],
        }
        message = {
            "type": "user",
            "message": {"role": "user", "content": content},
            "parent_tool_use_id": None,
            "session_id": "",
        }
        proc = await asyncio.create_subprocess_exec(
            self.settings.airtime_claude_bin,
            *args,
            cwd=workdir,
            env=child_env(account.path),
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            limit=STREAM_LIMIT,
            start_new_session=True,
        )
        att = Attempt(StreamParser())
        with (rundir / f"attempt-{n}.jsonl").open("w") as transcript:
            transcript.write(compact(header) + "\n")

            async def feed():
                try:
                    proc.stdin.write((compact(message) + "\n").encode())
                    await proc.stdin.drain()
                    proc.stdin.close()
                except (BrokenPipeError, ConnectionResetError):
                    pass  # claude exited early; its output says why

            async def read_out():
                async for raw in proc.stdout:
                    line = raw.decode("utf-8", "replace")
                    att.parser.feed(line)
                    transcript.write(redact(line))

            async def read_err():
                att.stderr = (await proc.stderr.read()).decode("utf-8", "replace")

            try:
                await asyncio.wait_for(
                    asyncio.gather(feed(), read_out(), read_err(), proc.wait()), timeout_s
                )
            except TimeoutError:
                att.timed_out = True
                await _kill(proc)
            except BaseException:  # cancelled (brain stopping) or an unreadable stream
                await _kill(proc)
                raise
        att.exit_code = proc.returncode
        att.usage = att.parser.usage()
        if att.stderr.strip():
            (rundir / f"attempt-{n}.stderr.txt").write_text(redact(att.stderr))
        return att


async def _kill(proc) -> None:
    if proc.returncode is not None:
        return
    for sig, wait in ((signal.SIGTERM, 5), (signal.SIGKILL, 5)):
        try:
            os.killpg(proc.pid, sig)
        except ProcessLookupError:
            return
        try:
            await asyncio.wait_for(proc.wait(), wait)
            return
        except TimeoutError:
            continue


def _excerpt(p: StreamParser, att: Attempt) -> str:
    text = p.failure_text(att.stderr).strip()
    return (text or f"claude exited with code {att.exit_code}")[:500]


def _repair_text(output, errors: list[str]) -> str:
    previous = compact(output) if output is not None else "(none)"
    return (
        "Your previous answer for this run did not pass validation:\n"
        + "\n".join(f"- {e}" for e in errors)
        + f"\n\nPrevious answer:\n<previous>{previous}</previous>\n\n"
        "Return the complete, corrected result as the structured output. Keep everything that was "
        "right; fix only what the errors name."
    )
