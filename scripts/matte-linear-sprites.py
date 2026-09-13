#!/usr/bin/env python3
"""Matte the raw white-background Line Lab (Ria) sprites to transparent PNGs.
Flood-fills the background (white + soft grey shadow) inward from the 4 borders,
so enclosed light areas (a rabbit's white body, Tiny's apron stripes) are kept.
A 1px alpha erode removes the anti-aliased white fringe at the outline.
Input:  client/public/tiny/linear/cast/<name>.raw.png
Output: client/public/tiny/linear/cast/<name>.png  (transparent, cropped)
"""
import glob, os
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

CAST = "client/public/tiny/linear/cast"

def matte(path):
    name = os.path.basename(path).replace(".raw.png", "")
    im = Image.open(path).convert("RGBA")
    a = np.array(im).astype(np.int16)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    lum = (r + g + b) / 3.0
    sat = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    # "background-like": light AND desaturated (catches pure white + soft grey shadow),
    # but NOT the dark brown outlines or the saturated character colours.
    bg = (lum > 202) & (sat < 34)
    H, W = lum.shape
    seen = np.zeros((H, W), bool)
    dq = deque()
    def seed(y, x):
        if bg[y, x] and not seen[y, x]:
            seen[y, x] = True; dq.append((y, x))
    for x in range(W): seed(0, x); seed(H - 1, x)
    for y in range(H): seed(y, 0); seed(y, W - 1)
    nb = ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1))
    while dq:
        y, x = dq.popleft()
        for dy, dx in nb:
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and not seen[ny, nx] and bg[ny, nx]:
                seen[ny, nx] = True; dq.append((ny, nx))
    alpha = np.where(seen, 0, 255).astype(np.uint8)
    out = np.dstack([np.array(im)[:, :, :3], alpha]).astype(np.uint8)
    im2 = Image.fromarray(out, "RGBA")
    # erode alpha by 1px to eat the white anti-alias fringe along the outline
    al = im2.getchannel("A").filter(ImageFilter.MinFilter(3))
    im2.putalpha(al)
    # crop to the opaque bounding box with a small margin
    bbox = im2.getchannel("A").getbbox()
    if bbox:
        x0, y0, x1, y1 = bbox
        m = 8
        bbox = (max(0, x0 - m), max(0, y0 - m), min(W, x1 + m), min(H, y1 + m))
        im2 = im2.crop(bbox)
    dst = os.path.join(CAST, name + ".png")
    im2.save(dst)
    im2.save(os.path.join(CAST, name + ".webp"), lossless=False, quality=92)
    opaque = int((np.array(im2.getchannel("A")) > 0).sum())
    print(f"  {name}.png  {im2.width}x{im2.height}  ({opaque // 1000}k opaque px)")

raws = sorted(glob.glob(os.path.join(CAST, "*.raw.png")))
print(f"matting {len(raws)} sprites…")
for p in raws:
    matte(p)
print("done")
