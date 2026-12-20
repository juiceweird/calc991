"""Pack only the default keypad as length-prefixed PNGs for the native host."""
import base64
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
art = json.loads((ROOT / "assets/art.json").read_text(encoding="utf-8"))
target = ROOT / "dist/keypad.bin"
target.parent.mkdir(exist_ok=True)
tiles = [*art["keys"], *art["bar"], [360, 894, 360, 278, art["dpad"]],
         [540, 270, 100, 40, art["texture"]]]
tiles.extend([0, 270, 520, 41, src] for src in art["status"])
with target.open("wb") as out:
    for x, y, w, h, url in tiles:
        data = base64.b64decode(url.split(",", 1)[1], validate=True)
        out.write(struct.pack("<4hi", x, y-270, w, h, len(data)))
        out.write(data)
