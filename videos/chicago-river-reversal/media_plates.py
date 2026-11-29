"""Real photographs for this video, cropped from the plates of one public-domain book.

I. W. Powell, *Souvenir of the Chicago Drainage Canal: Photo-gravures* (Kankakee / Brooklyn:
The Albertype Co., 1900). Library of Congress copy scanned by the Internet Archive:
https://archive.org/details/souvenirofchicag00powe  — published 1900, public domain in the US
("The Library of Congress is unaware of any copyright restrictions for this item").

Each plate is a collage of several photogravures; the engine cannot crop a picture inside a scene,
so this script downloads the plate page and crops one photograph from it into media/, then credits
it with `lockstep media add`. Run it again after `lockstep media <video> restore` (which cannot
rebuild crops):  python3 videos/chicago-river-reversal/media_plates.py
"""
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

VIDEO = Path(__file__).resolve().parent
ROOT = VIDEO.parent.parent
BOOK = "https://archive.org/details/souvenirofchicag00powe"
PAGE = "https://archive.org/download/souvenirofchicag00powe/page/n{n}.jpg"   # 3128 x 2341 scans

# name: (page n, crop box in the 3128-px scan, the plate's own caption)
PLATES = {
    "turning-in-1900": (30, (1541, 532, 3011, 1864), "Turning in of the water, Jan. 2nd, 1900"),
    "steam-dredge":    (42, (705, 1300, 2885, 2002), "Sec. 5. Lidgerwood steam dredge and hoist at work"),
    "dynamite-blast":  (18, (1526, 103, 2978, 1001), "1000 lb. dynamite blast"),
    "bear-trap-dam":   (26, (1736, 813, 2979, 2166), "Bear Trap Dam, showing flow of 300,000 cubic feet a minute (Lockport)"),
}


def main(names):
    from PIL import Image
    tmp = Path(tempfile.mkdtemp())
    for name in names or PLATES:
        n, box, caption = PLATES[name]
        page = tmp / f"n{n}.jpg"
        if not page.exists():
            req = urllib.request.Request(PAGE.format(n=n), headers={"User-Agent": "lockstep/1.0"})
            page.write_bytes(urllib.request.urlopen(req, timeout=300).read())
        out = tmp / f"{name}.jpg"
        Image.open(page).convert("RGB").crop(box).save(out, quality=94)
        subprocess.run([str(ROOT / "bin/lockstep"), "media", VIDEO.name, "add", str(out), "--as", name,
                        "--licence", "Public domain", "--author", "I. W. Powell (photographer), The Albertype Co.",
                        "--page", f"{BOOK}/page/n{n}/mode/1up",
                        "--title", f"“{caption}”, Souvenir of the Chicago Drainage Canal (1900), plate n{n}"], check=True)


if __name__ == "__main__":
    main(sys.argv[1:])
