"""The font families installed on this machine, one per line (as `fc-list : family` prints them).

  python3 engine/installed_fonts.py

Uses fontconfig's fc-list where it exists (Linux, macOS with fontconfig). Where it does not (Windows),
reads the family name of every font file in the system and per-user font folders.
"""
import os
import subprocess
from pathlib import Path


def _windows_dirs():
    dirs = [Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts"]
    if os.environ.get("LOCALAPPDATA"):
        dirs.append(Path(os.environ["LOCALAPPDATA"]) / "Microsoft" / "Windows" / "Fonts")
    return dirs


def families():
    """the installed families as one string, a family per line"""
    try:
        r = subprocess.run(["fc-list", ":", "family"], capture_output=True, text=True)
        if r.returncode == 0 and r.stdout.strip():
            return r.stdout
    except FileNotFoundError:
        pass
    if os.name != "nt":
        return ""
    from PIL import ImageFont
    names = set()
    for d in _windows_dirs():
        if not d.is_dir():
            continue
        for f in d.iterdir():
            if f.suffix.lower() not in (".ttf", ".otf", ".ttc"):
                continue
            try:
                fam = ImageFont.truetype(str(f), 12).getname()[0]
            except Exception:
                continue
            if fam:
                names.add(fam)
    return "\n".join(sorted(names)) + "\n"


if __name__ == "__main__":
    print(families(), end="")
