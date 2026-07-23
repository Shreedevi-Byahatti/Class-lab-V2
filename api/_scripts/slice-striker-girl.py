#!/usr/bin/env python3
"""Prep + key the girl-striker sheet.

--prep : flatten the existing striker_packed.png (RGBA) onto flat green and save
         scratch-striker-ref-green.png for the fal edit reference.
--key  : chroma-key scratch-striker-girl-raw.png (green → alpha), resize to the
         exact packed grid (810×686), save
         client/public/tiny/footballsheet/striker-girl_packed.png (+ .webp twin).
"""
import sys
from PIL import Image

ROOT = __file__.rsplit("/api/_scripts/", 1)[0]
SHEET = f"{ROOT}/client/public/tiny/footballsheet/striker_packed.png"
REF_GREEN = f"{ROOT}/scratch-striker-ref-green.png"
RAW = f"{ROOT}/scratch-striker-girl-raw.png"
OUT = f"{ROOT}/client/public/tiny/footballsheet/striker-girl_packed.png"

def prep():
    im = Image.open(SHEET).convert("RGBA")
    bg = Image.new("RGBA", im.size, (0, 255, 0, 255))
    bg.alpha_composite(im)
    bg.convert("RGB").save(REF_GREEN)
    print(f"[prep] {REF_GREEN} {bg.size}")

def key():
    im = Image.open(RAW).convert("RGB")
    # exact packed grid of the boy sheet: 3×2 cells of 270×343 → 810×686
    im = im.resize((810, 686), Image.LANCZOS)
    px = im.load()
    out = Image.new("RGBA", im.size)
    po = out.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            # chroma key: dominant green → transparent; soft edge for anti-aliased rims
            if g > 90 and g > r * 1.35 and g > b * 1.35:
                po[x, y] = (0, 0, 0, 0)
            else:
                # de-spill: pull the green channel toward the max of r/b at edges
                if g > max(r, b):
                    g = max(r, b)
                po[x, y] = (r, g, b, 255)
    out.save(OUT)
    # webp twin (the OptImage/bgUrl contract: every committed raster has one)
    out.save(OUT.replace(".png", ".webp"), "WEBP", quality=80, method=6)
    print(f"[key] {OUT} {out.size} + webp twin")

if __name__ == "__main__":
    {"--prep": prep, "--key": key}[sys.argv[1]]()
