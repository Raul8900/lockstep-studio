"""The engine under test (addendum C): the bridge's own clone of ENGINE_REPO, one detached worktree per
job at ENGINE_REF (or ENGINE_REPO's HEAD plus its uncommitted work), the shared tool chain linked in
from ENGINE_ENV_DIR, and `bin/lockstep doctor`. ENGINE_REPO itself is only ever read."""

import asyncio
import logging
import os
import shutil
import subprocess
import sys
from pathlib import Path

from .settings import Settings
from .util import iso, now, parse_iso

log = logging.getLogger("engine_bridge.engine")

ENV_LINKS = (".venv", "node_modules", "models")  # git-ignored, installed once by `bin/lockstep setup`
EXCLUDES = (".airtime/", "/.venv", "/node_modules", "/models")


class EngineError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code


async def run(*args: str, cwd: Path | None = None, env: dict | None = None, timeout: float = 600,
              check: bool = True) -> tuple[int, str]:
    """Run a command; → (exit code, stdout+stderr)."""
    proc = await asyncio.create_subprocess_exec(
        *args, cwd=cwd, env=env, stdin=asyncio.subprocess.DEVNULL, stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT, start_new_session=True)
    try:
        out, _ = await asyncio.wait_for(proc.communicate(), timeout)
    except (TimeoutError, asyncio.CancelledError):
        _kill_group(proc.pid)
        await proc.wait()
        raise
    text = out.decode("utf-8", "replace")
    if check and proc.returncode != 0:
        raise EngineError("engine_command_failed", f"{' '.join(args[:4])}… exited {proc.returncode}: {text[-800:]}")
    return proc.returncode, text


def _kill_group(pid: int) -> None:
    try:
        os.killpg(pid, 9)
    except (ProcessLookupError, PermissionError):
        pass


GIT_ENV = {**os.environ, "GIT_TERMINAL_PROMPT": "0", "GIT_OPTIONAL_LOCKS": "0"}


async def git(*args: str, cwd: Path | None = None, check: bool = True) -> str:
    return (await run("git", *args, cwd=cwd, env=GIT_ENV, timeout=300, check=check))[1].strip()


class Engine:
    def __init__(self, settings: Settings):
        self.s = settings
        self.repo = settings.engine_dir / "repo"
        self.worktrees = settings.engine_dir / "worktrees"
        self._lock = asyncio.Lock()  # one git operation on the clone at a time
        self.doctor_result: dict | None = None
        self._doctor_task: asyncio.Task | None = None
        self._doctor_lock = asyncio.Lock()  # two runs would remove each other's _probe worktree

    # --- preparation ----------------------------------------------------------------------------
    async def prepare(self, name: str, ref: str | None = None, source: str | None = None) -> tuple[Path, dict]:
        """A fresh worktree at worktrees/<name>; → (path, engine facts for the handoff)."""
        ref = ref or self.s.engine_ref
        source = source or self.s.engine_source
        wt = self.worktrees / name
        if self.s.fake:
            await asyncio.to_thread(shutil.rmtree, wt, True)
            (wt / "videos").mkdir(parents=True)
            (wt / "CLAUDE.md").write_text("# fake engine worktree (AIRTIME_FAKE=1)\n")
            return wt, {"ref": ref, "commit": "fake", "source": source, "overlay_files": None}
        src = self.s.engine_repo
        if not src or not (src / ".git").exists():
            raise EngineError("engine_repo_missing", f"ENGINE_REPO is not a git checkout: {src}")
        async with self._lock:
            await self._sync_clone(src)
            if source == "working_tree":
                commit = await git("rev-parse", "HEAD", cwd=src)
                ref = await git("rev-parse", "--abbrev-ref", "HEAD", cwd=src, check=False) or "HEAD"
                if not await self._has_commit(commit):
                    await git("fetch", "--quiet", str(src), "HEAD", cwd=self.repo)
            else:
                commit = await self.resolve(ref)
            await self._remove(wt)
            await git("worktree", "add", "--detach", "--quiet", str(wt), commit, cwd=self.repo)
        overlay = await asyncio.to_thread(self._overlay, src, wt) if source == "working_tree" else None
        await asyncio.to_thread(self.link_env, wt)
        return wt, {"ref": ref, "commit": commit,
                    "source": source, "overlay_files": overlay}

    async def _sync_clone(self, src: Path) -> None:
        if not (self.repo / ".git").exists():
            self.repo.parent.mkdir(parents=True, exist_ok=True)
            await asyncio.to_thread(shutil.rmtree, self.repo, True)
            await git("clone", "--quiet", "--no-checkout", str(src), str(self.repo))
            exclude = self.repo / ".git/info/exclude"
            exclude.parent.mkdir(parents=True, exist_ok=True)
            with exclude.open("a") as f:
                f.write("\n# engine-bridge\n" + "\n".join(EXCLUDES) + "\n")
        await git("remote", "set-url", "origin", str(src), cwd=self.repo)
        await git("fetch", "--quiet", "--prune", "origin", cwd=self.repo)

    async def _has_commit(self, commit: str) -> bool:
        return bool(await git("rev-parse", "--verify", "--quiet", f"{commit}^{{commit}}", cwd=self.repo,
                              check=False))

    async def resolve(self, ref: str) -> str:
        for cand in (f"refs/remotes/origin/{ref}", ref):
            sha = await git("rev-parse", "--verify", "--quiet", f"{cand}^{{commit}}", cwd=self.repo, check=False)
            if sha:
                return sha
        raise EngineError("engine_ref_not_found", f"ENGINE_REF {ref!r} is not a branch or commit of ENGINE_REPO")

    def _overlay(self, src: Path, wt: Path) -> int:
        """Copy ENGINE_REPO's uncommitted changes over the worktree (read-only on ENGINE_REPO);
        other productions under videos/ are skipped."""
        def ls(*args: str) -> set[str]:
            out = subprocess.run(["git", "--no-optional-locks", "-C", str(src), *args],
                                 capture_output=True, check=True, env=GIT_ENV).stdout.decode()
            return {p for p in out.split("\0") if p and not p.startswith("videos/")}

        diff = ("diff", "--name-only", "--no-renames", "-z")
        deleted = ls(*diff, "--diff-filter=D", "HEAD")
        changed = ls(*diff, "--diff-filter=d", "HEAD") | ls("ls-files", "-z", "-o", "--exclude-standard")
        n = 0
        for rel in sorted(changed - deleted):
            s, d = src / rel, wt / rel
            if not (s.is_file() or s.is_symlink()):
                continue
            d.parent.mkdir(parents=True, exist_ok=True)
            if d.is_symlink() or d.exists():
                d.unlink()
            shutil.copy2(s, d, follow_symlinks=False)
            n += 1
        for rel in deleted:
            (wt / rel).unlink(missing_ok=True)
            n += 1
        return n

    def link_env(self, wt: Path) -> list[str]:
        """Link .venv, node_modules and models/ from ENGINE_ENV_DIR (where `bin/lockstep setup --with-asr`
        ran) into the worktree, where bin/lockstep and engine/render.js look for them."""
        env_dir = self.s.env_dir
        linked = []
        for name in ENV_LINKS:
            target, link = (env_dir / name) if env_dir else None, wt / name
            if target and target.exists() and not link.exists() and not link.is_symlink():
                link.symlink_to(target, target_is_directory=True)
                linked.append(name)
        return linked

    @staticmethod
    def engine_env(wt: Path, base: dict[str, str]) -> dict[str, str]:
        """The worktree's Python first on PATH (the committed bin/lockstep calls plain `python3`), and
        never this service's own uv environment."""
        env = dict(base)
        own = {v for v in (env.pop("VIRTUAL_ENV", None), sys.prefix if sys.prefix != sys.base_prefix else None)
               if v}
        parts = [p for p in env.get("PATH", os.defpath).split(os.pathsep)
                 if p and not any(p.startswith(v) for v in own)]
        venv = wt / ".venv"
        if (venv / "bin").is_dir():
            parts.insert(0, str(venv / "bin"))
            env["VIRTUAL_ENV"] = str(venv)
        env["PATH"] = os.pathsep.join(parts)
        for k in ("PYTHONHOME", "PYTHONPATH", "UV_PROJECT_ENVIRONMENT"):
            env.pop(k, None)
        return env

    async def _remove(self, wt: Path) -> None:
        if wt.exists() or wt.is_symlink():
            await git("worktree", "remove", "--force", str(wt), cwd=self.repo, check=False)
            await asyncio.to_thread(shutil.rmtree, wt, True)
        await git("worktree", "prune", cwd=self.repo, check=False)

    async def remove(self, wt: Path) -> None:
        if self.s.fake or not (self.repo / ".git").exists():
            await asyncio.to_thread(shutil.rmtree, wt, True)
            return
        async with self._lock:
            await self._remove(wt)

    # --- doctor ---------------------------------------------------------------------------------
    async def doctor(self) -> dict:
        """`bin/lockstep doctor` in a freshly prepared worktree (worktrees/_probe)."""
        async with self._doctor_lock:
            return await self._doctor()

    async def _doctor(self) -> dict:
        if self.s.fake:
            self.doctor_result = {"status": "ok", "summary": "skipped (AIRTIME_FAKE=1)", "ref": self.s.engine_ref,
                                  "commit": "fake", "source": self.s.engine_source, "checked_at": iso()}
            return self.doctor_result
        try:
            wt, info = await self.prepare("_probe")
            env = self.engine_env(wt, dict(os.environ))
            code, out = await run("bash", "bin/lockstep", "doctor", cwd=wt, env=env, timeout=300, check=False)
            missing = [ln.split("MISSING", 1)[1].strip() for ln in out.splitlines() if "MISSING" in ln]
            ok = code == 0 and not missing
            self.doctor_result = {
                "status": "ok" if ok else "missing",
                "summary": "ok" if ok else "missing: " + "; ".join(missing or [f"exit {code}"]),
                "ref": info["ref"], "commit": info["commit"], "source": info["source"],
                "overlay_files": info["overlay_files"], "output": out[-3000:], "checked_at": iso()}
        except (EngineError, OSError, TimeoutError) as e:
            self.doctor_result = {"status": "error", "summary": str(e)[:500], "commit": None, "checked_at": iso()}
        return self.doctor_result

    def doctor_soon(self, max_age_s: float = 600) -> None:
        """Refresh the doctor in the background when it is missing or older than max_age_s."""
        if self._doctor_task and not self._doctor_task.done():
            return
        r = self.doctor_result
        checked = parse_iso(r.get("checked_at")) if r else None
        if checked and (now() - checked).total_seconds() < max_age_s:
            return
        self._doctor_task = asyncio.create_task(self.doctor())
