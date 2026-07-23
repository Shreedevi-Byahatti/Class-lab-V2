#!/usr/bin/env python3
"""Generate a .webp beside every raster asset in client/public (originals kept
as <picture>/image-set fallback). Idempotent: skips up-to-date .webp. WebP is
supported by all current browsers; this is a ~90% transfer-size cut for the
photographic lesson art with no visible quality loss."""
import os, sys
from PIL import Image
ROOT = "client/public"
Q = 80
saved = orig_tot = webp_tot = made = skipped = 0
for dirpath, _, files in os.walk(ROOT):
    for fn in files:
        if not fn.lower().endswith((".png", ".jpg", ".jpeg")):
            continue
        src = os.path.join(dirpath, fn)
        dst = os.path.splitext(src)[0] + ".webp"
        o = os.path.getsize(src)
        orig_tot += o
        if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
            webp_tot += os.path.getsize(dst); skipped += 1; continue
        try:
            im = Image.open(src)
            im.save(dst, "WEBP", quality=Q, method=6)
        except Exception as e:
            print(f"  SKIP {src}: {e}"); continue
        n = os.path.getsize(dst)
        webp_tot += n; made += 1; saved += (o - n)
mb = lambda b: f"{b/1_048_576:.1f}MB"
print(f"made {made}, skipped {skipped} up-to-date")
print(f"originals: {mb(orig_tot)}  ->  webp: {mb(webp_tot)}  (saved {mb(saved)}, {saved*100//max(orig_tot,1)}%)")
