"""Key a green-screen sprite SHEET, split it into frames by the empty gaps, and
pack them into a uniform feet-aligned grid for CSS background-position slicing.

Usage: python3 slice_sheet.py <sheet.png> <out_dir> [--cols N]
Writes: <out_dir>/cells/r{r}_c{c}.png (each cropped frame) + a preview grid + prints geometry.
"""
import sys, os, json, numpy as np
from PIL import Image

def key(a):
    """border-flood green removal -> alpha (reuse of key.py logic)."""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    greenness = g - np.maximum(r, b)
    cand = greenness > 26
    reach = np.zeros_like(cand)
    reach[0, :] |= cand[0, :]; reach[-1, :] |= cand[-1, :]
    reach[:, 0] |= cand[:, 0]; reach[:, -1] |= cand[:, -1]
    while True:
        prev = reach.sum()
        n = reach.copy()
        n[1:, :] |= reach[:-1, :]; n[:-1, :] |= reach[1:, :]
        n[:, 1:] |= reach[:, :-1]; n[:, :-1] |= reach[:, 1:]
        n &= cand; reach = n
        if reach.sum() == prev: break
    rem = reach.copy()
    rem[1:, :] |= reach[:-1, :]; rem[:-1, :] |= reach[1:, :]
    rem[:, 1:] |= reach[:, :-1]; rem[:, :-1] |= reach[:, 1:]
    alpha = np.where(rem, 0, 255).astype(np.uint8)
    fringe = (~rem) & (greenness > 12) & (greenness < 70)
    g2 = g.copy(); g2[fringe] = (np.maximum(r, b) + 8)[fringe]
    out = a.copy(); out[..., 1] = g2; out[..., 3] = alpha
    return np.clip(out, 0, 255).astype(np.uint8)

def bands(mask, min_run, min_gap):
    """group consecutive True indices into (start,end) bands, merging gaps < min_gap."""
    idx = np.where(mask)[0]
    if len(idx) == 0: return []
    segs = []
    s = p = idx[0]
    for i in idx[1:]:
        if i - p <= min_gap: p = i
        else: segs.append((s, p)); s = p = i
    segs.append((s, p))
    return [(a, b) for a, b in segs if b - a >= min_run]

def main():
    path, out_dir = sys.argv[1], sys.argv[2]
    im = Image.open(path).convert("RGBA")
    a = key(np.asarray(im).astype(np.int16))
    H, W = a.shape[:2]
    alpha = a[..., 3]
    os.makedirs(os.path.join(out_dir, "cells"), exist_ok=True)

    # rows: horizontal bands where any content exists
    row_content = (alpha.sum(axis=1) > 255 * (W * 0.01))
    rows = bands(row_content, min_run=int(H * 0.06), min_gap=int(H * 0.02))
    grid = []
    cellw = cellh = 0
    frames = []
    for r, (y0, y1) in enumerate(rows):
        strip = alpha[y0:y1 + 1]
        col_content = (strip.sum(axis=0) > 255 * ((y1 - y0) * 0.02))
        cols = bands(col_content, min_run=int(W * 0.03), min_gap=int(W * 0.015))
        rowcells = []
        for c, (x0, x1) in enumerate(cols):
            sub = a[y0:y1 + 1, x0:x1 + 1]
            # tight autocrop to alpha bbox
            sa = sub[..., 3]
            ys, xs = np.where(sa > 8)
            if len(ys) == 0: continue
            cr = sub[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            Image.fromarray(cr, "RGBA").save(os.path.join(out_dir, "cells", f"r{r}_c{c}.png"))
            frames.append((r, c, cr))
            rowcells.append((r, c, cr.shape[1], cr.shape[0]))
            cellw = max(cellw, cr.shape[1]); cellh = max(cellh, cr.shape[0])
        grid.append(rowcells)

    ncols = max((len(rc) for rc in grid), default=0)
    nrows = len(grid)
    pad = 0  # feet FLUSH to the cell bottom so bottom-anchoring == feet on the floor
    CW, CH = cellw + pad * 2, cellh + pad * 2
    sheet = Image.new("RGBA", (CW * ncols, CH * nrows), (0, 0, 0, 0))
    for (r, c, cr) in frames:
        fh, fw = cr.shape[0], cr.shape[1]
        px = c * CW + (CW - fw) // 2            # center horizontally
        py = r * CH + (CH - pad - fh)           # bottom-align (feet at cell bottom - pad)
        sheet.alpha_composite(Image.fromarray(cr, "RGBA"), (px, py))
    sheet.save(os.path.join(out_dir, "packed.png"))
    meta = {"nrows": nrows, "ncols": ncols, "cellW": CW, "cellH": CH,
            "rowCounts": [len(rc) for rc in grid]}
    with open(os.path.join(out_dir, "packed.json"), "w") as f:
        json.dump(meta, f, indent=2)
    print(json.dumps(meta))

main()
