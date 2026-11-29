"""The engine under test: the bridge's own clone, a detached worktree per job, the working-tree overlay,
the environment links and the doctor. ENGINE_REPO must never change."""

import asyncio

from conftest import git

from engine_bridge.engine import Engine


def _status(repo):
    return git(repo, "status", "--porcelain", "--ignored"), git(repo, "rev-parse", "HEAD"), git(
        repo, "worktree", "list", "--porcelain"), git(repo, "stash", "list")


def test_prepare_ref(real_settings, engine_repo):
    before = _status(engine_repo)
    eng = Engine(real_settings)
    wt, info = asyncio.run(eng.prepare("job_a"))
    assert info == {"ref": "engine", "commit": git(engine_repo, "rev-parse", "engine"), "source": "ref",
                    "overlay_files": None}
    assert wt == real_settings.data_dir / "engine/worktrees/job_a"
    assert (wt / "engine/render.js").read_text() == "// v1\n"  # the commit, not the uncommitted work
    assert (wt / "engine/gone.py").exists() and not (wt / "engine/new.js").exists()
    assert not (wt / "engine/staged.py").exists()
    assert git(wt, "rev-parse", "--abbrev-ref", "HEAD") == "HEAD"  # detached
    for name in (".venv", "node_modules", "models"):
        assert (wt / name).is_symlink() and (wt / name).resolve() == (engine_repo / name).resolve()
    assert git(wt, "status", "--porcelain") == ""  # the links are excluded, the worktree is clean
    assert _status(engine_repo) == before


def test_prepare_working_tree(real_settings, engine_repo):
    before = _status(engine_repo)
    eng = Engine(real_settings)
    wt, info = asyncio.run(eng.prepare("job_b", source="working_tree"))
    assert info["source"] == "working_tree" and info["ref"] == "engine" and info["overlay_files"] == 4
    assert (wt / "engine/render.js").read_text() == "// v2, uncommitted\n"
    assert (wt / "engine/staged.py").exists()  # staged changes count too
    assert (wt / "engine/new.js").exists() and not (wt / "engine/gone.py").exists()
    assert not (wt / "videos/wip-video").exists()  # other productions are skipped
    assert _status(engine_repo) == before


def test_prepare_again_and_remove(real_settings, engine_repo):
    eng = Engine(real_settings)
    wt, _ = asyncio.run(eng.prepare("job_c"))
    (wt / "videos/x").mkdir(parents=True)
    wt, _ = asyncio.run(eng.prepare("job_c"))  # a fresh worktree replaces the old one
    assert not (wt / "videos/x").exists()
    asyncio.run(eng.remove(wt))
    assert not wt.exists()
    assert (engine_repo / "models").is_dir()  # removing a worktree never follows its links


def test_doctor(real_settings, engine_repo):
    eng = Engine(real_settings)
    d = asyncio.run(eng.doctor())
    assert d["status"] == "ok", d
    assert d["commit"] == git(engine_repo, "rev-parse", "engine")
    (engine_repo / "models").rename(engine_repo / "models-away")
    d = asyncio.run(Engine(real_settings).doctor())
    assert d["status"] == "missing" and "models" in d["summary"]


def test_unknown_ref(real_settings):
    eng = Engine(real_settings)
    try:
        asyncio.run(eng.prepare("job_d", ref="no-such-branch"))
    except Exception as e:
        assert getattr(e, "code", None) == "engine_ref_not_found"
    else:
        raise AssertionError("expected engine_ref_not_found")
