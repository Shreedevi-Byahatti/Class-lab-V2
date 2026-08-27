/* ============================================================
   coordEngine.ts — a self-contained 2D coordinate-plane city-map
   game (all four quadrants). Ported verbatim from the verified
   standalone prototype (scratchpad/coordinate-lesson.html), with:
     - the lesson-shell chrome removed (topbar / phase-spine /
       overlays / pause / gear) — the ClassLab lesson shell owns those;
     - every DOM query scoped to a `root` element and every generic
       class renamed `cg-*` so nothing leaks into the app's global CSS;
     - behaviour driven by a CoordConfig (solve targets / create count /
       finale) instead of the hard-coded phase flow.
   The React surface is a thin wrapper (CoordGame.tsx) that mounts this.
   ============================================================ */

export type CoordTarget = { x: number; y: number; key?: string; clue?: string };

export type CoordConfig = {
  mode: "solve" | "create";
  /** 1 = first quadrant only (Grade 5 — CCSS 5.G.A.2 is explicitly first-quadrant);
   *  4 = all four quadrants (Grade 6 — 6.NS.C.6b / 6.NS.C.8). Defaults to 4.
   *  This changes the VIEW only: gx/gy and every hit test are untouched, so the
   *  interaction and the misconception nudges behave identically in both modes. */
  quadrants?: 1 | 4;
  /** solve: the ordered list of destinations to find, in order */
  targets?: CoordTarget[];
  /** create: how many destinations the child places (default 4) */
  count?: number;
  /** show the dashed across-then-up helper lines on hover (default true) */
  helperLines?: boolean;
  /** force the plainest "Find the X at (x, y)" clue for every target (guided teaching) */
  simpleClues?: boolean;
  /** draw the folded city-map finale on completion (default: solve=false, create=true) */
  finale?: boolean;
};

export type CoordCallbacks = {
  /** fired once the task's win condition is met (all found / map drawn) */
  onComplete?: () => void;
};

export type CoordHandle = { destroy: () => void; reset: () => void };

/* ---------- isometric sprite engine (unchanged from reference) ---------- */
const K = Math.sqrt(3) / 2;
const P = (X: number, Y: number, Z: number): [number, number] => [(X - Y) * K, (X + Y) * 0.5 - Z];
const pt = (X: number, Y: number, Z: number) => {
  const p = P(X, Y, Z);
  return p[0].toFixed(4) + "," + p[1].toFixed(4);
};
const mx = (a: number, b: number, c: number, d: number, e: number, f: number) =>
  `matrix(${a} ${b} ${c} ${d} ${e.toFixed(4)} ${f.toFixed(4)})`;

const C = {
  ink: "#2e2116",
  gold: "#F2C14E", goldD: "#D9A233", goldL: "#FFE39A", goldX: "#B8801F",
  wood: "#A9713D", woodD: "#8A5A2E", woodL: "#C08A52",
  ruby: "#E4453F", rubyD: "#B92E2E", rubyL: "#FF7A72",
  brass: "#E0B24C", brassD: "#B98A2C",
  parch: "#F3E1B4", parchD: "#E2CB96",
  sand: "#F1DCA0", sandD: "#DCBE7C",
  leaf: "#4FA85F", leafD: "#3B8A4B", trunk: "#A9713D",
  rock: "#B9AE9B", rockD: "#9A8E7B",
  ice: "#F7EFD8",
  top: "#C08A52", left: "#A9713D", right: "#8A5A2E",
} as Record<string, string>;
const SW = 0.055;
const OL = `stroke="${C.ink}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"`;

const fRight = (w: number, d: number, h: number) => { const p = P(w, d, h); return mx(K, -0.5, 0, 1, p[0], p[1]); };
const fLeft = (w: number, d: number, h: number) => { const p = P(0, d, h); return mx(K, 0.5, 0, 1, p[0], p[1]); };
const fTop = (w: number, d: number, h: number) => { const p = P(0, 0, h); return mx(K, 0.5, -K, 0.5, p[0], p[1]); };

function box(w: number, d: number, h: number, o: any = {}) {
  const a0 = o.at || [0, 0], zo = o.z || 0;
  const op = P(a0[0], a0[1], zo);
  const off = o.at || o.z ? `translate(${op[0].toFixed(4)},${op[1].toFixed(4)})` : "";
  const cl = o.left || C.left, cr = o.right || C.right, ct = o.top || C.top;
  let s = `<g ${off ? `transform="${off}"` : ""}>`;
  s += `<g transform="${fLeft(w, d, h)}"><rect x="0" y="0" width="${w}" height="${h}" fill="${cl}" ${OL}/>${o.L ? o.L(w, h) : ""}</g>`;
  s += `<g transform="${fRight(w, d, h)}"><rect x="0" y="0" width="${d}" height="${h}" fill="${cr}" ${OL}/>${o.R ? o.R(d, h) : ""}</g>`;
  if (o.roof !== false) {
    s += `<g transform="${fTop(w, d, h)}"><rect x="0" y="0" width="${w}" height="${d}" fill="${ct}" ${OL}/>`;
    if (o.parapet !== false) { const i = o.inset || 0.16; s += `<rect x="${i}" y="${i}" width="${(w - 2 * i).toFixed(3)}" height="${(d - 2 * i).toFixed(3)}" fill="${o.inner || C.top}" ${OL}/>`; }
    s += (o.T ? o.T(w, d) : "") + `</g>`;
  }
  return s + `</g>`;
}

const flat = (inner: string, z = 0) => `<g transform="${mx(K, 0.5, -K, 0.5, 0, -z)}">${inner}</g>`;
const ext = (mk: (m: string) => string, t: number, z = 0) => flat(mk("dark"), z) + flat(mk("light"), z + t);
const ringPath = (cx: number, cy: number, R: number, r: number) =>
  `M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z` +
  `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;

const B: Record<string, (arg?: any) => string> = {};
B.coins = () => {
  const disc = (cx: number, cy: number, r: number, z: number, t: number) =>
    ext((m) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${m === "dark" ? C.goldD : C.gold}" ${OL}/>`, t, z);
  let g = "";
  g += disc(0.34, 0.3, 0.24, 0, 0.07);
  g += disc(-0.36, 0.34, 0.24, 0, 0.07);
  for (let i = 0; i < 4; i++) g += disc(0, 0, 0.28, i * 0.085, 0.085);
  g += flat(`<circle cx="0" cy="0" r="0.15" fill="none" stroke="${C.goldX}" stroke-width="${SW}"/>`, 0.34 + 0.085);
  g += disc(-0.1, -0.36, 0.24, 0, 0.07);
  return g;
};
B.gem = () => {
  const r = 0.3, zg = 0.24, zt = 0.66;
  const A = [r, 0], Bp = [0, r], Cc = [-r, 0], D = [0, -r];
  const P4 = (p: number[], z: number) => pt(p[0], p[1], z);
  const tri = (a: number[], b: number[], z: number, apexZ: number, fill: string) =>
    `<polygon points="${P4(a, z)} ${P4(b, z)} ${pt(0, 0, apexZ)}" fill="${fill}" ${OL}/>`;
  let g = "";
  g += tri(Cc, D, zg, zt, C.rubyD);
  g += tri(D, A, zg, zt, C.rubyD);
  g += `<polygon points="${P4(Cc, zg)} ${P4(D, zg)} ${P4(A, zg)} ${P4(Bp, zg)}" fill="${C.rubyD}" ${OL}/>`;
  g += `<polygon points="${P4(Bp, zg)} ${P4(A, zg)} ${pt(0, 0, 0)}" fill="${C.rubyD}" ${OL}/>`;
  g += `<polygon points="${P4(Cc, zg)} ${P4(Bp, zg)} ${pt(0, 0, 0)}" fill="${C.ruby}" ${OL}/>`;
  g += tri(Bp, A, zg, zt, C.rubyL);
  g += tri(Cc, Bp, zg, zt, C.ruby);
  g += `<polygon points="${P4(Bp, zg)} ${pt(0, 0, zt)} ${pt(-0.06, 0.06, zt - 0.16)}" fill="#FFFFFF" opacity=".55"/>`;
  return g;
};
B.key = () => {
  const mk = (m: string) => {
    const f = m === "dark" ? C.goldD : C.gold;
    return (
      `<path d="${ringPath(-0.42, 0, 0.2, 0.09)}" fill="${f}" fill-rule="evenodd" ${OL}/>` +
      `<rect x="-0.26" y="-0.055" width="0.78" height="0.11" rx="0.05" fill="${f}" ${OL}/>` +
      `<rect x="0.3" y="0.03" width="0.09" height="0.19" rx="0.03" fill="${f}" ${OL}/>` +
      `<rect x="0.45" y="0.03" width="0.09" height="0.26" rx="0.03" fill="${f}" ${OL}/>`
    );
  };
  return ext(mk, 0.075);
};
B.compass = () => {
  const mk = (m: string) => {
    const f = m === "dark" ? C.brassD : C.brass;
    return `<circle cx="0" cy="0" r="0.36" fill="${f}" ${OL}/>`;
  };
  let g = ext(mk, 0.11);
  g += flat(
    `<circle cx="0" cy="0" r="0.27" fill="${C.parch}" ${OL}/>` +
      `<polygon points="0,-0.2 0.09,0 0,0.2 -0.09,0" fill="${C.parch}" stroke="${C.ink}" stroke-width="${SW * 0.8}"/>` +
      `<polygon points="0,-0.2 0.09,0 -0.09,0" fill="${C.ruby}" stroke="${C.ink}" stroke-width="${SW * 0.8}"/>` +
      `<circle cx="0" cy="0" r="0.035" fill="${C.ink}"/>`,
    0.11
  );
  return g;
};
B.crown = () => {
  const r = 0.32, zb = 0, zt = 0.24;
  const mk = (m: string) => `<circle cx="0" cy="0" r="${r}" fill="${m === "dark" ? C.goldD : C.gold}" ${OL}/>`;
  const spike = (ang: number, front: boolean) => {
    const x = r * Math.cos(ang), y = r * Math.sin(ang);
    const x2 = x * 1.06, y2 = y * 1.06;
    const a1 = [x + -0.1 * Math.sin(ang), y + 0.1 * Math.cos(ang)];
    const a2 = [x + 0.1 * Math.sin(ang), y - 0.1 * Math.cos(ang)];
    return (
      `<polygon points="${pt(a1[0], a1[1], zt)} ${pt(a2[0], a2[1], zt)} ${pt(x2, y2, zt + 0.26)}" fill="${front ? C.gold : C.goldD}" ${OL}/>` +
      (front ? `<circle cx="${P(x2, y2, zt + 0.28)[0].toFixed(3)}" cy="${P(x2, y2, zt + 0.28)[1].toFixed(3)}" r="0.055" fill="${C.ruby}" ${OL}/>` : "")
    );
  };
  let g = "";
  [Math.PI * 1.15, Math.PI * 1.5, Math.PI * 1.85].forEach((a) => (g += spike(a, false)));
  g += ext(mk, 0.26, zb);
  g += flat(`<circle cx="0" cy="0" r="${r * 0.72}" fill="${C.goldD}" ${OL}/>`, zb + 0.26);
  [Math.PI * 0.15, Math.PI * 0.5, Math.PI * 0.85].forEach((a) => (g += spike(a, true)));
  return g;
};
B.chest = () => {
  const w = 1.15, d = 0.8, h = 0.46;
  const strap = (len: number, ht: number) => `<rect x="${len * 0.42}" y="0" width="${len * 0.16}" height="${ht}" fill="${C.gold}" ${OL}/>`;
  let g = box(w, d, h, {
    roof: false, left: C.wood, right: C.woodD,
    L: (w: number, h: number) => strap(w, h) + `<rect x="0.05" y="${h * 0.3}" width="${w - 0.1}" height="${h * 0.16}" fill="${C.woodL}" ${OL}/>`,
    R: (d: number, h: number) => strap(d, h),
  });
  const lz = h;
  g += box(w, d, 0.3, { at: [0, 0], left: C.woodL, right: C.wood, top: C.woodL, parapet: false, z: lz, L: (w: number, h: number) => strap(w, h), R: (d: number, h: number) => strap(d, h) });
  g += `<polygon points="${pt(0, 0, lz + 0.3)} ${pt(w, 0, lz + 0.3)} ${pt(w, d, lz + 0.3)} ${pt(0, d, lz + 0.3)}" fill="${C.goldL}" ${OL}/>`;
  const lk = P(w * 0.5, d, lz - 0.02);
  g += `<rect x="${(lk[0] - 0.1).toFixed(3)}" y="${(lk[1] - 0.12).toFixed(3)}" width="0.2" height="0.24" rx="0.04" fill="${C.gold}" ${OL}/>`;
  g += `<circle cx="${lk[0].toFixed(3)}" cy="${lk[1].toFixed(3)}" r="0.045" fill="${C.ink}"/>`;
  return g;
};
B.xmark = (col = "#c74e2f") =>
  flat(`<path d="M-0.5 0 L0.5 0 M0 -0.5 L0 0.5" stroke="${col}" stroke-width="0.08" stroke-linecap="round" fill="none"/>`);
B.hole = () =>
  flat(`<ellipse cx="0" cy="0" rx="0.3" ry="0.3" fill="${C.sandD}" ${OL}/><ellipse cx="0" cy="0.03" rx="0.19" ry="0.19" fill="#8A6A42"/>`);

/* ---------- coordinate plane constants ---------- */
const U = 54;
const XMIN = -12, XMAX = 12, YMIN = -7, YMAX = 7;
const gx = (x: number) => x * U;
const gy = (y: number) => -y * U;

/* ---------- city destinations -------------------------------------------
   Six buildings on one parameterised isometric box, rather than six bespoke
   sprites. `box()` already gives roof, parapet and per-face decorators, so a
   destination is a body colour, a roof colour, and a sign. ---------------- */
const CITY = {
  cafe:    { body: "#D9744A", dark: "#B85B36", roof: "#8C4526", sign: "#F6D186" },
  library: { body: "#3F6FA8", dark: "#31578420", roof: "#274C74", sign: "#CBE1F7" },
  school:  { body: "#C0504A", dark: "#9C3B36", roof: "#7E2E2A", sign: "#F3D9C9" },
  post:    { body: "#2F8F86", dark: "#24726B", roof: "#1B564F", sign: "#CFF0EA" },
  museum:  { body: "#D8CDB4", dark: "#B9AC91", roof: "#9A8E75", sign: "#F5EEDD" },
  depot:   { body: "#7A8794", dark: "#5F6B77", roof: "#48525C", sign: "#D6DEE6" },
} as Record<string, Record<string, string>>;

/** windows on a face: two rows of lit panes */
const panes = (wide: number, ht: number, col: string) => {
  let o = "";
  const cols = Math.max(2, Math.round(wide / 0.3));
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < cols; c++) {
      const x = 0.1 + c * ((wide - 0.2) / cols), y = ht * (r === 0 ? 0.22 : 0.55);
      o += `<rect x="${x.toFixed(3)}" y="${y.toFixed(3)}" width="${((wide - 0.2) / cols * 0.55).toFixed(3)}" height="${(ht * 0.2).toFixed(3)}" fill="${col}" ${OL}/>`;
    }
  return o;
};

/** one destination building; `tall` stretches it so the skyline varies */
const building = (k: string, tall = 1) => () => {
  const c = CITY[k];
  const w = 0.95, d = 0.8, h = 0.62 * tall;
  return box(w, d, h, {
    left: c.body, right: c.dark, top: c.roof, inner: c.roof, inset: 0.12,
    L: (ww: number, hh: number) => panes(ww, hh, c.sign),
    R: (dd: number, hh: number) => panes(dd, hh, c.sign),
  });
};

const SPRITE: Record<string, { fn: () => string; anc: number[]; s: number; label: string }> = {
  coins: { fn: building("cafe", 1.0), anc: [0, 0], s: 1.0, label: "Café" },
  gem: { fn: building("library", 1.35), anc: [0, 0], s: 1.0, label: "Library" },
  key: { fn: building("school", 1.1), anc: [0, 0], s: 1.0, label: "School" },
  compass: { fn: building("post", 1.0), anc: [0, 0], s: 1.0, label: "Post Office" },
  crown: { fn: building("museum", 1.2), anc: [0, 0], s: 1.0, label: "Museum" },
  chest: { fn: building("depot", 0.85), anc: [0, 0], s: 1.0, label: "Delivery Depot" },
};
const ORDER = ["coins", "gem", "key", "compass", "crown", "chest"];
const GS = 62;

function spriteSVG(key: string, scale: number) {
  const sp = SPRITE[key], a = P(sp.anc[0], sp.anc[1], 0);
  return `<g transform="scale(${(scale * sp.s).toFixed(4)}) translate(${(-a[0]).toFixed(4)},${(-a[1]).toFixed(4)})">${sp.fn()}</g>`;
}
function scenerySVG(kind: string, scale: number, arg?: any) {
  const body = kind === "xmark" ? B.xmark(arg) : B.hole();
  return `<g transform="scale(${scale})">${body}</g>`;
}

const SVGNS = "http://www.w3.org/2000/svg";
const el = (t: string, a: Record<string, any> = {}) => {
  const n = document.createElementNS(SVGNS, t);
  for (const k in a) n.setAttribute(k, String(a[k]));
  return n as SVGElement;
};

const SKEW = 0.3;
const COLS: [number, number][] = [[-13.2, -6.2], [-4.5, 3.3], [5.0, 12.8]];
const ROWS: [number, number][] = [[-9.6, -3.3], [-2.1, 1.3], [2.7, 9.2]];
function lotPoints() {
  const out: [number, number][] = [];
  for (const c of COLS)
    for (const r of ROWS) {
      for (let x = Math.ceil(c[0]) + 1; x <= Math.floor(c[1]) - 1; x++) {
        const sh = (x - c[0]) * SKEW;
        for (let y = Math.ceil(r[0] + sh) + 1; y <= Math.floor(r[1] + sh) - 1; y++) {
          if (x >= XMIN + 1 && x <= XMAX - 1 && y >= YMIN + 1 && y <= YMAX - 1) out.push([x, y]);
        }
      }
    }
  return out;
}
/* Illustrated top-down ClassLab city map (CCGS art-bible: warm palette, ≥3 tones
 * per object, depth-by-overlap). Pavement base with road centre-lines down the
 * street gaps; building-footprint lots (body + shadow + highlight + roofline +
 * rooftop unit) and green parks with trees. The coordinate grid + axes + plot
 * markers draw ON TOP and stay legible. `minX/minY` clip to the visible quadrant(s). */
const CM_PAVE = "#ffffff";
const CM_GRASS = "#a6c47e", CM_GRASS_D = "#88a862", CM_TREE = "#5f9247", CM_TREE_L = "#7fb862";
const CM_INK = "#2e2116";
/** each roof = [body, shadow, highlight] — warm palette, three tones each */
const CM_ROOFS: [string, string, string][] = [
  ["#cd7a5a", "#a85f42", "#e39a7e"], ["#d6b982", "#b99a63", "#eed3a0"],
  ["#c88a7c", "#a56a5c", "#ddaa9c"], ["#94ab86", "#77906a", "#b0c4a2"],
  ["#a98fa6", "#856a82", "#c4aec2"], ["#8aa39c", "#6b857d", "#a9c0b9"],
];
const cmHash = (a: number, b: number) => { const s = Math.sin((a + 41.3) * 12.9898 + (b + 7.7) * 78.233) * 43758.5453; return s - Math.floor(s); };

function drawCityLots(g: Element, minX = XMIN, minY = YMIN, maxX = XMAX, maxY = YMAX) {
  const add = (t: string, a: Record<string, unknown>) => g.appendChild(el(t, a as Record<string, unknown>));
  add("rect", { x: -1600, y: -1100, width: 3200, height: 2200, fill: CM_PAVE });
  for (let bx = minX; bx <= maxX - 1; bx += 3)
    for (let by = minY; by <= maxY - 1; by += 3) {
      const ex = Math.min(bx + 2, maxX), ey = Math.min(by + 2, maxY);
      const x = gx(bx), y = gy(ey), w = gx(ex) - gx(bx), h = gy(by) - gy(ey);
      if (cmHash(bx, by) < 0.28) {
        add("rect", { x: x + 5, y: y + 5, width: w - 10, height: h - 10, rx: 13, fill: CM_GRASS, stroke: CM_GRASS_D, "stroke-width": 3 });
        const nT = 2 + Math.floor(cmHash(bx + 9, by) * 3);
        for (let i = 0; i < nT; i++) {
          const tx = x + 16 + cmHash(bx + i * 3, by + i) * (w - 34);
          const ty = y + 16 + cmHash(bx, by + i * 5) * (h - 34);
          const tr = 8 + cmHash(bx + i, by + i) * 5;
          add("circle", { cx: tx + 2, cy: ty + 3, r: tr, fill: "#0000001a" });
          add("circle", { cx: tx, cy: ty, r: tr, fill: CM_TREE, stroke: CM_INK, "stroke-width": 2 });
          add("circle", { cx: tx - tr * 0.32, cy: ty - tr * 0.32, r: tr * 0.5, fill: CM_TREE_L });
        }
      } else {
        const nB = cmHash(bx, by + 4) < 0.55 ? 1 : 2;
        const pad = 12;
        const bw = nB === 1 ? w - 2 * pad : (w - 3 * pad) / 2;
        const bh = h - 2 * pad;
        for (let i = 0; i < nB; i++) {
          const roof = CM_ROOFS[Math.floor(cmHash(bx + i * 7, by + i * 3) * CM_ROOFS.length) % CM_ROOFS.length];
          const bx0 = x + pad + i * (bw + pad), by0 = y + pad;
          add("rect", { x: bx0 + 4, y: by0 + 5, width: bw, height: bh, rx: 8, fill: "#00000022" });
          add("rect", { x: bx0, y: by0, width: bw, height: bh, rx: 8, fill: roof[0], stroke: CM_INK, "stroke-width": 2.5 });
          add("rect", { x: bx0 + 3, y: by0 + 3, width: bw - 6, height: (bh - 6) * 0.4, rx: 5, fill: roof[2], opacity: 0.5 });
          add("rect", { x: bx0 + 8, y: by0 + 8, width: bw - 16, height: bh - 16, rx: 5, fill: "none", stroke: roof[1], "stroke-width": 2, opacity: 0.65 });
          add("rect", { x: bx0 + bw * 0.32, y: by0 + bh * 0.56, width: 10, height: 10, rx: 2, fill: roof[1], stroke: CM_INK, "stroke-width": 1.5 });
        }
      }
    }
}

/* ============================================================
   mountCoord — build the board into `root` and run the game
   ============================================================ */
export function mountCoord(root: HTMLElement, config: CoordConfig, cb: CoordCallbacks = {}): CoordHandle {
  const q = <T extends Element = Element>(s: string) => root.querySelector(s) as T | null;
  /** first-quadrant mode: crop the view to x,y >= 0 for Grade 5. */
  const Q1 = config.quadrants === 1;
  const helpOn = config.helperLines !== false;
  const doFinale = config.finale ?? config.mode === "create";
  const createCount = Math.max(1, Math.min(6, config.count || 4));

  root.classList.add("cg-root");
  root.innerHTML = STYLE + MARKUP;

  const G = {
    targets: [] as [number, number][],
    round: 0,
    placed: [] as { key: string; x: number; y: number }[],
    misses: 0,
    phase: "play" as "play" | "reveal" | "done",
    sound: true,
    help: helpOn,
    hints: true,
    mode: config.mode,
    completed: false,
  };

  const board = q<SVGSVGElement>("#cgBoard")!;
  // DISPLAY bounds — draw the grid/axes/numerals/city only over the ACTUALLY-USED
  // range so the taught numbers fill the board (targets never exceed ~6; showing to
  // x=12 wasted half the plane). gx/gy and every hit test still use the full
  // XMIN..XMAX, so interaction + the misconception nudges are unchanged — this is
  // draw-extent + framing only. `meet` keeps the whole cropped range visible.
  const VXMIN = Q1 ? 0 : -7, VXMAX = Q1 ? 8 : 7, VYMIN = Q1 ? 0 : -5, VYMAX = Q1 ? 7 : 5;
  const M = U * 0.75;
  board.setAttribute("preserveAspectRatio", "xMidYMid meet");
  board.setAttribute("viewBox", `${gx(VXMIN) - M} ${gy(VYMAX) - M} ${(VXMAX - VXMIN) * U + 2 * M} ${(VYMAX - VYMIN) * U + 2 * M}`);
  const listeners: Array<[EventTarget, string, EventListener]> = [];
  const on = (t: EventTarget, ev: string, fn: EventListener) => { t.addEventListener(ev, fn); listeners.push([t, ev, fn]); };

  /* ---------- audio ---------- */
  let AC: AudioContext | null = null;
  function beep(freq: number, dur = 0.12, type: OscillatorType = "sine", vol = 0.16) {
    if (!G.sound) return;
    try {
      AC = AC || new (window.AudioContext || (window as any).webkitAudioContext)();
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.value = freq; o.connect(g); g.connect(AC.destination);
      g.gain.setValueAtTime(0, AC.currentTime);
      g.gain.linearRampToValueAtTime(vol, AC.currentTime + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + dur);
      o.start(); o.stop(AC.currentTime + dur + 0.02);
    } catch (e) { /* ignore */ }
  }
  const sGood = () => { beep(660, 0.1, "triangle"); setTimeout(() => beep(880, 0.16, "triangle"), 90); };
  const sBad = () => beep(200, 0.18, "square", 0.1);
  const sWin = () => [0, 120, 240, 400].forEach((t, i) => setTimeout(() => beep([523, 659, 784, 1047][i], 0.28, "triangle", 0.14), t));

  /* ---------- board build ---------- */
  function buildGround() {
    const g = q("#cgGround")!; g.innerHTML = "";
    drawCityLots(g, VXMIN, VYMIN, VXMAX, VYMAX);
    // faint underlay — the illustrated city is theme texture UNDER the lattice, so
    // the crisp grid + axes + plot markers read first.
    g.setAttribute("opacity", "0.3");
    const road = el("rect", { x: -1600, y: -1100, width: 3200, height: 2200, class: "cg-roadway", id: "cgRoadbase" });
    g.appendChild(road);
  }
  function buildGrid() {
    const g = q("#cgGrid")!; g.innerHTML = "";
    const x0 = gx(VXMIN) - U * 0.5, x1 = gx(VXMAX) + U * 0.5, y0 = gy(VYMAX) - U * 0.5, y1 = gy(VYMIN) + U * 0.5;
    // integer gridlines only, over the displayed range — snapping is integer-only,
    // so the half-unit minors just added clutter.
    for (let x = VXMIN; x <= VXMAX; x++) g.appendChild(el("line", { x1: gx(x), y1: y0, x2: gx(x), y2: y1, class: "cg-gridline" }));
    for (let y = VYMIN; y <= VYMAX; y++) g.appendChild(el("line", { x1: x0, y1: gy(y), x2: x1, y2: gy(y), class: "cg-gridline" }));
    const a = q("#cgAxes")!; a.innerHTML = "";
    const arrow = (x1_: number, y1_: number, x2_: number, y2_: number) => {
      a.appendChild(el("line", { x1: x1_, y1: y1_, x2: x2_, y2: y2_, class: "cg-axis" }));
      const dx = x2_ - x1_, dy = y2_ - y1_, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy, py = ux, s = 13;
      a.appendChild(el("polygon", { points: `${x2_},${y2_} ${x2_ - ux * s * 1.5 + px * s * 0.75},${y2_ - uy * s * 1.5 + py * s * 0.75} ${x2_ - ux * s * 1.5 - px * s * 0.75},${y2_ - uy * s * 1.5 - py * s * 0.75}`, fill: "#2e2116" }));
    };
    arrow(0, 0, x1 + 14, 0); arrow(0, 0, 0, y0 - 14);
    if (!Q1) { arrow(0, 0, x0 - 14, 0); arrow(0, 0, 0, y1 + 14); }
    // numerals sit OUTSIDE the plane: x-labels below the x-axis, y-labels left of
    // the y-axis — a clear margin instead of on top of the city.
    for (let x = VXMIN; x <= VXMAX; x++) {
      if (x === 0) { const z = el("text", { x: -20, y: 34, class: "cg-axlabel" }); z.textContent = "0"; a.appendChild(z); continue; }
      const t = el("text", { x: gx(x), y: 34, class: "cg-axlabel" }); t.textContent = String(x); a.appendChild(t);
    }
    for (let y = VYMIN; y <= VYMAX; y++) {
      if (y === 0) continue;
      const t = el("text", { x: -25, y: gy(y), class: "cg-axlabel" }); t.textContent = String(y); a.appendChild(t);
    }
  }
  function buildTray() {
    const t = q("#cgTray")!; t.innerHTML = "";
    const keys = solveKeys();
    keys.forEach((k, i) => {
      const d = document.createElement("div");
      d.className = "cg-slot locked"; d.dataset.key = k; d.dataset.i = String(i);
      d.innerHTML = `<div class="cg-pic"><svg viewBox="-52 -62 104 96">${spriteSVG(k, 42)}</svg></div>
                     <div class="cg-tick">&#10003;</div>
                     <div class="cg-lab">${SPRITE[k].label}</div>`;
      t.appendChild(d);
    });
  }

  /* ---------- targets / clues ---------- */
  function solveKeys(): string[] {
    if (config.mode === "solve" && config.targets?.length) {
      return config.targets.map((t, i) => t.key || ORDER[i % ORDER.length]);
    }
    return ORDER.slice();
  }
  function pickTargets(): [number, number][] {
    const pool = lotPoints();
    const quad = (p: number[]) => (p[0] > 0 ? 1 : 0) + (p[1] > 0 ? 2 : 0);
    const byQ: Record<number, [number, number][]> = { 0: [], 1: [], 2: [], 3: [] };
    pool.forEach((p) => { if (p[0] !== 0 && p[1] !== 0) byQ[quad(p)].push(p); });
    const shuffle = <T,>(a: T[]) => a.map((v) => [Math.random(), v] as [number, T]).sort((m, n) => m[0] - n[0]).map((v) => v[1]);
    const far = (p: number[], list: number[][]) => list.every((s) => Math.abs(p[0] - s[0]) >= 5 || Math.abs(p[1] - s[1]) >= 4);
    let out: [number, number][] = []; let guard = 0;
    while (out.length < 6 && guard++ < 400) {
      out = [];
      const qs = shuffle([0, 1, 2, 3]).concat(shuffle([0, 1, 2, 3]));
      for (const qq of qs) { if (out.length >= 6) break; const cand = shuffle(byQ[qq]).find((p) => far(p, out)); if (cand) out.push(cand); }
    }
    while (out.length < 6) { const p = pool[Math.floor(Math.random() * pool.length)]; if (far(p, out)) out.push(p); }
    return out.slice(0, 6);
  }
  function resolveTargets(): [number, number][] {
    if (config.mode === "solve" && config.targets?.length) return config.targets.map((t) => [t.x, t.y]);
    return pickTargets();
  }

  function say(txt: string, cls?: string) {
    const n = q("#cgInstr")!; n.textContent = txt;
    n.classList.remove("flash-bad", "flash-good");
    if (cls) { void (n as HTMLElement).offsetWidth; n.classList.add(cls); }
  }
  function toast(txt: string) {
    const t = q("#cgToast")! as HTMLElement; t.textContent = txt; t.classList.remove("pop"); void t.offsetWidth; t.classList.add("pop");
  }
  function clue(i: number, key: string, t: [number, number]) {
    const custom = config.targets?.[i]?.clue;
    if (custom) return custom;
    const name = SPRITE[key].label, x = t[0], y = t[1];
    const ew = x < 0 ? "west" : "east", ns = y < 0 ? "south" : "north";
    if (config.simpleClues || i < 2) return `Find the ${name} at (${x}, ${y}).`;
    if (i < 4) {
      return i % 2
        ? `The ${name} is where x = ${x} and y = ${y}.`
        : `The ${name} is ${Math.abs(x)} blocks ${ew} of the centre, then ${Math.abs(y)} ${ns}.`;
    }
    const r = [
      `Clue: x is half of ${2 * x}, and y sits ${Math.abs(y)} blocks ${ns} of the x-axis. Find the ${name}.`,
      `Clue: x is ${x - 3} plus 3; y is the opposite of ${-y}. That is the ${name}.`,
      `Clue: the ${name} is ${Math.abs(x)} blocks ${ew} and ${Math.abs(y)} blocks ${ns} of where the axes cross.`,
    ];
    return r[i % 3];
  }
  function setRound(i: number) {
    G.round = i; G.misses = 0;
    [...root.querySelectorAll(".cg-slot")].forEach((s, k) => {
      s.classList.toggle("done", k < i);
      s.classList.toggle("active", k === i);
      s.classList.toggle("locked", k > i);
    });
    say(clue(i, solveKeys()[i], G.targets[i]));
    clearHint();
  }
  function clearHint() { const f = q("#cgFx"); if (f) f.innerHTML = ""; }
  function showHint() {
    const t = G.targets[G.round], f = q("#cgFx")!;
    clearHint();
    f.appendChild(el("line", { x1: 0, y1: 0, x2: gx(t[0]), y2: 0, stroke: "#e0603c", "stroke-width": 4, "stroke-dasharray": "10 8", opacity: 0.85 }));
    f.appendChild(el("line", { x1: gx(t[0]), y1: 0, x2: gx(t[0]), y2: gy(t[1]), stroke: "#e0603c", "stroke-width": 4, "stroke-dasharray": "10 8", opacity: 0.85 }));
    const c = el("circle", { cx: gx(t[0]), cy: gy(t[1]), r: 16, fill: "none", stroke: "#e0603c", "stroke-width": 4 });
    c.appendChild(el("animate", { attributeName: "r", values: "12;22;12", dur: "1.2s", repeatCount: "indefinite" }));
    f.appendChild(c);
  }

  /* ---------- scene building ---------- */
  function addBuilding(key: string, x: number, y: number, scale = GS) {
    const g = el("g", { class: "cg-bld" });
    g.setAttribute("data-x", String(x)); g.setAttribute("data-y", String(y));
    g.setAttribute("transform", `translate(${gx(x)},${gy(y)}) scale(${scale})`);
    g.innerHTML = spriteSVG(key, 1);
    const scene = q("#cgScene")!; scene.appendChild(g); sortScene();
    return g;
  }
  function sortScene() {
    const s = q("#cgScene")!;
    [...s.children].sort((a, b) => {
      const ay = +(a.getAttribute("data-y") || 0), by = +(b.getAttribute("data-y") || 0);
      return by - ay;
    }).forEach((n) => s.appendChild(n));
  }
  function popIn(node: SVGElement) {
    node.animate([{ opacity: 0, transform: (node.getAttribute("transform") || "") + " scale(0.2)" }, { opacity: 1 }], { duration: 300, easing: "cubic-bezier(.2,1.3,.4,1)", fill: "none" });
  }
  function ripple(x: number, y: number, color: string) {
    const c = el("circle", { cx: gx(x), cy: gy(y), r: 8, fill: "none", stroke: color, "stroke-width": 5 });
    q("#cgFx")!.appendChild(c);
    c.animate([{ r: 8, opacity: 0.9 }, { r: 46, opacity: 0 }], { duration: 620, easing: "ease-out" }).onfinish = () => c.remove();
  }
  const PRAISE = ["Found it!", "Got it!", "That is the one!", "Spot on!", "Nice reading!", "Last stop!"];
  function sparkle(x: number, y: number) {
    const g = el("g", { transform: `translate(${gx(x)},${gy(y)})` });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, r = 18 + Math.random() * 14;
      const st = el("path", { d: "M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z", fill: i % 2 ? "#F2C14E" : "#FFE39A", transform: "scale(0)" });
      g.appendChild(st);
      st.animate([{ transform: "translate(0,0) scale(0)", opacity: 1 }, { transform: `translate(${(Math.cos(a) * r).toFixed(1)}px,${(Math.sin(a) * r).toFixed(1)}px) scale(1)`, opacity: 0 }], { duration: 620, easing: "ease-out" });
    }
    q("#cgFx")!.appendChild(g);
    setTimeout(() => g.remove(), 700);
  }
  function dropPin(x: number, y: number) {
    const g = el("g", { class: "hole", transform: `translate(${gx(x)},${gy(y)}) scale(46)` });
    g.innerHTML = scenerySVG("hole", 1);
    q("#cgCity")!.appendChild(g);
    g.animate([{ opacity: 0 }, { opacity: 0.95 }], { duration: 220, fill: "forwards" });
  }

  /* ---------- gameplay ---------- */
  function tryPlace(x: number, y: number) {
    if (G.phase !== "play") return;
    if (G.mode === "create") { createPlace(x, y); return; }
    const t = G.targets[G.round], key = solveKeys()[G.round];
    if (x === t[0] && y === t[1]) {
      const n = addBuilding(key, x, y, GS); popIn(n);
      ripple(x, y, "#F2C14E"); sparkle(x, y); sGood(); toast(PRAISE[G.round % PRAISE.length]);
      G.placed.push({ key, x, y }); clearHint();
      const last = q<HTMLElement>(`.cg-slot[data-i="${G.round}"]`);
      if (last) { last.classList.remove("active"); last.classList.add("done"); }
      if (G.placed.length === G.targets.length) {
        toast("All found!");
        say(doFinale ? "Every stop found! Watch the route come together." : "Every stop found! Great reading of the map.");
        if (doFinale) setTimeout(finish, 1200);
        else setTimeout(complete, 900);
      } else setTimeout(() => setRound(G.round + 1), 800);
    } else {
      G.misses++; sBad(); dropPin(x, y); ripple(x, y, "#c74e2f");
      board.classList.remove("shake"); void (board as any).offsetWidth; board.classList.add("shake");
      const dx = x - t[0], dy = y - t[1], far = Math.max(Math.abs(dx), Math.abs(dy));
      const lead = far <= 1 ? "So close - you are one block away!" : far <= 3 ? "Close - it is nearby." : "Nothing at that corner.";
      let nudge: string;
      if (x === t[1] && y === t[0] && x !== y) nudge = "You swapped them! x (across) comes FIRST, then y (up).";
      else if (dx === 0) nudge = dy > 0 ? "Right x - try a smaller y." : "Right x - try a bigger y.";
      else if (dy === 0) nudge = dx > 0 ? "Right y - move left along the x-axis." : "Right y - move right along the x-axis.";
      else nudge = `You went to (${x}, ${y}). Count x along the horizontal axis first, then y.`;
      say(lead + " " + nudge, "flash-bad");
      if (G.hints && G.misses >= 2) showHint();
      setTimeout(() => { if (G.phase === "play" && G.mode === "solve") say(clue(G.round, key, t)); }, 2600);
    }
  }

  /* ---------- create mode ---------- */
  // The address is WITHHELD until the child reads it back (tap the chip to check),
  // so a create step is active recall, not an auto-printed answer.
  const revealed = new Set<number>();
  const quadOf = (x: number, y: number) => (x === 0 || y === 0 ? 0 : (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + 1);
  function renderCreatePanel() {
    const p = q("#cgCreate")!;
    [...p.querySelectorAll(".cg-chip")].forEach((n) => n.remove());
    for (let i = 0; i < createCount; i++) {
      const item = G.placed[i];
      const c = document.createElement("div");
      if (item) {
        const shown = revealed.has(i);
        c.className = "cg-chip" + (shown ? "" : " ask");
        c.innerHTML = `${SPRITE[ORDER[i]].label}: <b>${shown ? `(${item.x}, ${item.y})` : "(?, ?)"}</b>`;
        if (!shown) { c.title = "Read it: across first, then up. Tap to check."; c.onclick = () => { revealed.add(i); sGood(); renderCreatePanel(); }; }
      } else { c.className = "cg-chip empty"; c.textContent = "place " + SPRITE[ORDER[i]].label + "..."; }
      p.appendChild(c);
    }
    if (G.placed.length >= createCount) {
      const b = document.createElement("button"); b.className = "cg-btn go"; b.type = "button"; b.textContent = "Draw my map";
      b.onclick = finish; p.appendChild(b);
    }
  }
  function createPlace(x: number, y: number) {
    if (G.placed.length >= createCount) return;
    if (G.placed.some((item) => item.x === x && item.y === y)) { toast("There is already a stop there!"); sBad(); return; }
    // G6 route: one stop per region — enforce the step's own promise.
    if (config.quadrants === 4) {
      const qd = quadOf(x, y);
      if (qd === 0) { toast("Pick a spot inside a region, not on a line!"); sBad(); return; }
      if (G.placed.some((it) => quadOf(it.x, it.y) === qd)) { toast("You already have a stop in that region! Try another."); sBad(); return; }
    }
    const key = ORDER[G.placed.length];
    const n = addBuilding(key, x, y, GS); popIn(n);
    ripple(x, y, "#F2C14E"); sparkle(x, y); sGood();
    G.placed.push({ key, x, y });
    renderCreatePanel();
    if (G.placed.length >= createCount) say("Nice map! Now tap each stop to read its address, then 'Draw my map'.");
    else say(`Placed the ${SPRITE[key].label}. What is its address? Tap its chip to check. ${createCount - G.placed.length} more to place.`);
  }

  /* ---------- pointer / snapping ---------- */
  function toUser(ev: PointerEvent) {
    const m = (board as any).getScreenCTM().inverse();
    const p = (board as any).createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
    return p.matrixTransform(m);
  }
  function snap(ev: PointerEvent): [number, number, number] | null {
    const u = toUser(ev);
    const x = Math.round(u.x / U), y = Math.round(-u.y / U);
    if (x < XMIN || x > XMAX || y < YMIN || y > YMAX) return null;
    return [x, y, Math.hypot(u.x - gx(x), u.y - gy(y))];
  }
  let helpG: SVGElement | null = null;
  function showHover(s: [number, number, number] | null) {
    const h = q<SVGElement>("#cgHover")!;
    if (!s) { (h as any).style.opacity = 0; if (helpG) { helpG.remove(); helpG = null; } return; }
    h.setAttribute("cx", String(gx(s[0]))); h.setAttribute("cy", String(gy(s[1]))); (h as any).style.opacity = 1;
    if (helpG) { helpG.remove(); helpG = null; }
    if (G.help && (s[0] !== 0 || s[1] !== 0)) {
      helpG = el("g", { opacity: 0.6 });
      helpG.appendChild(el("line", { x1: 0, y1: 0, x2: gx(s[0]), y2: 0, stroke: "#178872", "stroke-width": 3, "stroke-dasharray": "7 7" }));
      helpG.appendChild(el("line", { x1: gx(s[0]), y1: 0, x2: gx(s[0]), y2: gy(s[1]), stroke: "#178872", "stroke-width": 3, "stroke-dasharray": "7 7" }));
      q("#cgFx")!.appendChild(helpG);
    }
  }
  on(board, "pointermove", ((e: PointerEvent) => { if (G.phase !== "play") return; showHover(snap(e)); }) as EventListener);
  on(board, "pointerleave", (() => showHover(null)) as EventListener);
  on(board, "pointerdown", ((e: PointerEvent) => { if (G.phase !== "play") return; const s = snap(e); if (s) tryPlace(s[0], s[1]); }) as EventListener);

  /* drag a tray destination onto the board */
  let drag: { key: string; slot: HTMLElement } | null = null;
  const tray = q<HTMLElement>("#cgTray")!;
  on(tray, "pointerdown", ((e: PointerEvent) => {
    const slot = (e.target as HTMLElement).closest(".cg-slot") as HTMLElement | null;
    if (!slot || G.phase !== "play") return;
    if (G.mode === "solve" && +slot.dataset.i! !== G.round) return;
    drag = { key: slot.dataset.key!, slot };
    slot.classList.add("dragging");
    const gh = q<HTMLElement>("#cgGhost")!;
    gh.innerHTML = `<svg viewBox="-52 -84 104 100">${spriteSVG(drag.key, 22)}</svg>`;
    gh.style.display = "block"; moveGhost(e);
    slot.setPointerCapture(e.pointerId);
  }) as EventListener);
  function moveGhost(e: PointerEvent) { const gh = q<HTMLElement>("#cgGhost")!; gh.style.left = e.clientX + "px"; gh.style.top = e.clientY + "px"; }
  on(document, "pointermove", ((e: PointerEvent) => {
    if (!drag) return;
    moveGhost(e);
    const r = board.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) showHover(snap(e));
    else showHover(null);
  }) as EventListener);
  on(document, "pointerup", ((e: PointerEvent) => {
    if (!drag) return;
    const gh = q<HTMLElement>("#cgGhost")!; gh.style.display = "none";
    drag.slot.classList.remove("dragging");
    const r = board.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { const s = snap(e); if (s) tryPlace(s[0], s[1]); }
    drag = null;
  }) as EventListener);

  /* ---------- finale ---------- */
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  function tween(ms: number, fn: (t: number) => void, done?: () => void) {
    const t0 = performance.now();
    (function step(now: number) {
      const t = Math.min(1, (now - t0) / ms);
      fn(ease(t));
      if (t < 1) requestAnimationFrame(step); else done && done();
    })(t0);
  }
  const wob = (i: number) => (Math.abs(Math.sin(i * 127.1) * 43758.5453) % 1) - 0.5;
  function tornRect(x0: number, y0: number, x1: number, y1: number, amp: number) {
    const pts: [number, number][] = []; const nx = 16, ny = 10; let k = 0;
    for (let i = 0; i <= nx; i++) pts.push([lerp(x0, x1, i / nx), y0 + wob(k++) * amp]);
    for (let i = 1; i <= ny; i++) pts.push([x1 + wob(k++) * amp, lerp(y0, y1, i / ny)]);
    for (let i = 1; i <= nx; i++) pts.push([lerp(x1, x0, i / nx), y1 + wob(k++) * amp]);
    for (let i = 1; i < ny; i++) pts.push([x0 + wob(k++) * amp, lerp(y1, y0, i / ny)]);
    return "M" + pts.map((z) => z[0].toFixed(1) + " " + z[1].toFixed(1)).join("L") + "Z";
  }
  function compassRose(cx: number, cy: number, r: number) {
    const g = el("g", { transform: `translate(${cx},${cy})`, opacity: 0.85 });
    g.appendChild(el("circle", { cx: 0, cy: 0, r: r, fill: "none", stroke: "#8A5A2E", "stroke-width": 4 }));
    g.appendChild(el("circle", { cx: 0, cy: 0, r: r * 0.72, fill: "none", stroke: "#8A5A2E", "stroke-width": 2 }));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const p = (rr: number, aa: number) => `${(Math.cos(aa) * rr).toFixed(1)},${(Math.sin(aa) * rr).toFixed(1)}`;
      g.appendChild(el("polygon", { points: `${p(r * 1.12, a)} ${p(r * 0.24, a + 2.4)} ${p(r * 0.24, a - 2.4)}`, fill: i ? "#C9A96B" : "#c74e2f", stroke: "#5B3B1E", "stroke-width": 2.5 }));
    }
    const n = el("text", { x: 0, y: -r * 1.34, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "#5B3B1E" });
    n.textContent = "N"; g.appendChild(n);
    return g;
  }
  const MX = (x: number) => gx(x) * 0.86;
  const MY = (y: number) => gy(y) * 0.6 + 50;
  function drawMap() {
    const c = q("#cgCity")!;
    [...c.querySelectorAll(".hole")].forEach((n) => (n as any).animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 500, fill: "forwards" }));
    const wrap = el("g", { id: "cgParch", opacity: 0 });
    const X0 = -672, Y0 = -406, X1 = 672, Y1 = 406;
    wrap.appendChild(el("path", { d: tornRect(X0 + 10, Y0 + 10, X1 + 10, Y1 + 12, 16), fill: "#00000022" }));
    wrap.appendChild(el("path", { d: tornRect(X0, Y0, X1, Y1, 16), fill: "#F3E1B4", stroke: "#C9A96B", "stroke-width": 5 }));
    wrap.appendChild(el("path", { d: tornRect(X0 + 26, Y0 + 26, X1 - 26, Y1 - 26, 10), fill: "none", stroke: "#C9A96B", "stroke-width": 3, opacity: 0.8 }));
    for (let i = 0; i < 16; i++) {
      const x = lerp(X0 + 50, X1 - 50, Math.abs(Math.sin(i * 91.7)) % 1), y = lerp(Y0 + 50, Y1 - 50, Math.abs(Math.sin(i * 57.3)) % 1);
      wrap.appendChild(el("ellipse", { cx: x.toFixed(0), cy: y.toFixed(0), rx: (30 + wob(i) * 40).toFixed(0), ry: (22 + wob(i + 9) * 26).toFixed(0), fill: "#DCC28A", opacity: 0.28 }));
    }
    const ttl = el("text", { x: 0, y: Y0 + 116, "text-anchor": "middle", "font-size": 56, "font-weight": 900, fill: "#5B3B1E", "letter-spacing": 6 }); ttl.textContent = "CITY MAP";
    wrap.appendChild(ttl);
    const sub = el("text", { x: 0, y: Y0 + 158, "text-anchor": "middle", "font-size": 25, "font-weight": 800, fill: "#8A5A2E" });
    sub.textContent = G.mode === "create" ? "Your map - solve the (x, y) clues" : "Every stop found";
    wrap.appendChild(sub);
    wrap.appendChild(compassRose(X1 - 92, Y1 - 84, 40));
    c.appendChild(wrap);

    const route = el("path", { d: "M" + G.placed.map((z) => `${MX(z.x)} ${MY(z.y)}`).join("L"), fill: "none", stroke: "#8A5A2E", "stroke-width": 5, "stroke-dasharray": "2 18", "stroke-linecap": "round", opacity: 0.9 });
    c.appendChild(route);
    G.placed.forEach((z) => {
      c.appendChild(el("ellipse", { cx: MX(z.x), cy: MY(z.y) + 6, rx: 46, ry: 15, fill: "#6B4A2410", class: "xm", opacity: 0 }));
      const m = el("g", { class: "xm", transform: `translate(${MX(z.x)},${MY(z.y)}) scale(96)`, opacity: 0 });
      m.innerHTML = scenerySVG("xmark", 1, "#c74e2f");
      c.appendChild(m);
      const lb = el("text", { x: MX(z.x), y: MY(z.y) + 72, "text-anchor": "middle", "font-size": 25, "font-weight": 900, fill: "#5B3B1E", class: "xm", opacity: 0 });
      lb.textContent = `(${z.x}, ${z.y})`;
      c.appendChild(lb);
    });
    return { wrap, route };
  }
  function finish() {
    if (G.phase === "reveal") return;
    G.phase = "reveal"; sWin(); showHover(null); clearHint();
    q("#cgCreate")!.classList.remove("show");
    say(G.mode === "create" ? "Your map is ready - every stop is an (x, y)!" : "Every stop found - your map is complete!");
    (q("#cgTray") as HTMLElement).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: 300, fill: "forwards" });
    setTimeout(() => {
      board.setAttribute("preserveAspectRatio", "xMidYMid slice");
    }, 700);
    setTimeout(() => {
      (q("#cgGrid") as any).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: "forwards" });
      (q("#cgAxes") as any).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: "forwards" });
      (q("#cgGround") as any).animate([{ opacity: 1 }, { opacity: 0.15 }], { duration: 900, fill: "forwards" });
      const { wrap, route } = drawMap();
      (wrap as any).style.transformOrigin = "0px -406px";
      (wrap as any).animate([{ opacity: 0, transform: "scaleY(.04)" }, { opacity: 1, transform: "scaleY(1)" }], { duration: 900, easing: "cubic-bezier(.2,.9,.3,1)", fill: "forwards" });
      setTimeout(() => {
        tween(900, (t) => {
          const k = lerp(1, 1.35, t);
          [...(q("#cgScene")!).children].forEach((g) => {
            const x = +(g.getAttribute("data-x") || 0), y = +(g.getAttribute("data-y") || 0);
            g.setAttribute("transform", `translate(${lerp(gx(x), MX(x), t).toFixed(1)},${lerp(gy(y), MY(y), t).toFixed(1)}) scale(${k.toFixed(3)})`);
          });
        });
        const L = (route as any).getTotalLength();
        (route as any).style.strokeDasharray = `2 18`;
        (route as any).style.strokeDashoffset = L;
        (route as any).animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 1600, easing: "ease-in-out", fill: "forwards" });
        [...root.querySelectorAll(".xm")].forEach((n, i) =>
          setTimeout(() => (n as any).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, fill: "forwards" }), 250 + i * 130)
        );
        setTimeout(complete, 2000);
      }, 700);
    }, 900);
  }

  function complete() {
    if (G.completed) return;
    G.completed = true; G.phase = "done";
    try { cb.onComplete?.(); } catch (e) { /* ignore */ }
  }

  /* ---------- mascot eye-tracking ---------- */
  on(document, "pointermove", ((e: PointerEvent) => {
    const mascot = q<HTMLElement>("#cgMascot"); if (!mascot) return;
    const r = mascot.getBoundingClientRect();
    const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 300));
    const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 300));
    root.querySelectorAll("#cgMascot .pupil").forEach((p) => p.setAttribute("transform", `translate(${(dx * 2.4).toFixed(2)},${(dy * 2.2).toFixed(2)})`));
  }) as EventListener);

  /* ---------- boot ---------- */
  function start() {
    G.phase = "play"; G.placed = []; G.round = 0; G.misses = 0; G.completed = false;
    buildGround(); buildGrid();
    if (config.mode === "create") {
      G.mode = "create";
      (q("#cgTray") as HTMLElement).style.display = "none";
      q("#cgCreate")!.classList.add("show");
      renderCreatePanel();
      say(`Your turn! Tap ${createCount} spots on the grid to place your stops. I'll write the clue for each.`);
    } else {
      G.mode = "solve";
      (q("#cgTray") as HTMLElement).style.display = "";
      q("#cgCreate")!.classList.remove("show");
      buildTray();
      G.targets = resolveTargets();
      setRound(0);
      say("Read the clue, then tap the right (x, y). " + clue(0, solveKeys()[0], G.targets[0]));
    }
  }

  start();

  return {
    reset: () => start(),
    destroy: () => {
      listeners.forEach(([t, ev, fn]) => t.removeEventListener(ev, fn));
      listeners.length = 0;
      root.innerHTML = "";
      root.classList.remove("cg-root");
    },
  };
}

/* ============================================================
   mountCoordAmbient — a calm, non-interactive city-map
   scene for the story rail (mirrors bridge's `scene:"ambient"`).
   ============================================================ */
export function mountCoordAmbient(root: HTMLElement): CoordHandle {
  root.classList.add("cg-root");
  root.innerHTML =
    STYLE +
    `<div class="cg-main" style="inset:0;padding:0">
      <div class="cg-boardWrap" style="flex:1">
        <svg class="cg-board" id="cgBoard" viewBox="-702 -432 1404 864" preserveAspectRatio="xMidYMid slice" style="cursor:default">
          <g id="cgGround"></g><g id="cgGrid"></g><g id="cgScene"></g><g id="cgDeco"></g>
        </svg>
      </div>
    </div>`;
  const q = (s: string) => root.querySelector(s)!;
  const g = q("#cgGround");
  drawCityLots(g);
  const grid = q("#cgGrid");
  for (let x = XMIN; x <= XMAX; x++) grid.appendChild(el("line", { x1: gx(x), y1: gy(YMAX), x2: gx(x), y2: gy(YMIN), class: "cg-gridline minor" }));
  for (let y = YMIN; y <= YMAX; y++) grid.appendChild(el("line", { x1: gx(XMIN), y1: gy(y), x2: gx(XMAX), y2: gy(y), class: "cg-gridline minor" }));
  const spots: [string, number, number][] = [["coins", -8, 4], ["gem", 6, 3], ["key", -5, -3], ["compass", 9, -2], ["crown", -9, -5], ["chest", 3, 5]];
  const scene = q("#cgScene");
  spots.forEach(([k, x, y]) => {
    const n = el("g", { "data-y": String(y), transform: `translate(${gx(x)},${gy(y)}) scale(${GS})` });
    n.innerHTML = spriteSVG(k, 1);
    scene.appendChild(n);
  });
  [...scene.children].sort((a, b) => +(b.getAttribute("data-y") || 0) - +(a.getAttribute("data-y") || 0)).forEach((n) => scene.appendChild(n));
  const deco = q("#cgDeco");
  const cr = el("g", { transform: "translate(520,300)", opacity: 0.9 });
  cr.appendChild(el("circle", { cx: 0, cy: 0, r: 44, fill: "none", stroke: "#8A5A2E", "stroke-width": 4 }));
  cr.appendChild(el("circle", { cx: 0, cy: 0, r: 32, fill: "none", stroke: "#8A5A2E", "stroke-width": 2 }));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const p = (rr: number, aa: number) => `${(Math.cos(aa) * rr).toFixed(1)},${(Math.sin(aa) * rr).toFixed(1)}`;
    cr.appendChild(el("polygon", { points: `${p(50, a)} ${p(11, a + 2.4)} ${p(11, a - 2.4)}`, fill: i ? "#C9A96B" : "#c74e2f", stroke: "#5B3B1E", "stroke-width": 2.5 }));
  }
  deco.appendChild(cr);
  return { reset: () => {}, destroy: () => { root.innerHTML = ""; root.classList.remove("cg-root"); } };
}

/* ============================================================
   MARKUP + STYLE (scoped under .cg-root)
   ============================================================ */
const MARKUP = `
<div class="cg-instrWrap">
  <div class="cg-mascot" id="cgMascot">
    <svg viewBox="0 0 100 100">
      <ellipse cx="50" cy="94" rx="24" ry="5" fill="#00000015"/>
      <circle cx="50" cy="50" r="36" fill="#fff6e6" stroke="#2e2116" stroke-width="4"/>
      <circle cx="50" cy="50" r="27" fill="none" stroke="#c9a96b" stroke-width="2.5"/>
      <polygon points="50,20 57,50 43,50" fill="#e0603c" stroke="#2e2116" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="50,80 57,50 43,50" fill="#f4e6cf" stroke="#2e2116" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="50" cy="50" r="4" fill="#2e2116"/>
      <text x="50" y="17" text-anchor="middle" font-size="12" font-weight="900" fill="#2e2116">N</text>
    </svg>
  </div>
  <div class="cg-instr" id="cgInstr">Loading...</div>
</div>
<div class="cg-main">
  <div class="cg-tray" id="cgTray"></div>
  <div class="cg-boardWrap">
    <svg class="cg-board" id="cgBoard" viewBox="-702 -432 1404 864" preserveAspectRatio="xMidYMid meet">
      <g id="cgGround"></g>
      <g id="cgGrid"></g>
      <g id="cgAxes"></g>
      <g id="cgCity"></g>
      <g id="cgScene"></g>
      <g id="cgFx"></g>
      <circle id="cgHover" r="13"></circle>
    </svg>
  </div>
</div>
<div class="cg-create" id="cgCreate"><span class="hd">Stops you placed:</span></div>
<div class="cg-toast" id="cgToast"></div>
<div class="cg-ghost" id="cgGhost"></div>
`;

const STYLE = `<style>
.cg-root{position:absolute;inset:0;width:100%;height:100%;background:#ffffff;overflow:hidden;box-sizing:border-box;
  display:flex;flex-direction:column;padding:1.4% 1.6%;gap:1%;
  font-family:'Nunito',ui-rounded,'Segoe UI Rounded','Hiragino Maru Gothic ProN',system-ui,-apple-system,sans-serif;
  color:#2e2116;user-select:none;-webkit-user-select:none;touch-action:none;-webkit-font-smoothing:antialiased;}
.cg-root .cg-instrWrap{flex:none;z-index:30;display:flex;align-items:center;gap:0;height:clamp(58px,15%,104px);}
.cg-root .cg-mascot{flex:none;width:auto;aspect-ratio:1;height:min(100%,72px);border-radius:50%;background:#f0b429;border:3px solid #2e2116;
  display:grid;place-items:center;position:relative;z-index:2;overflow:hidden;}
.cg-root .cg-mascot svg{width:88%;height:88%}
.cg-root .cg-instr{flex:1;height:100%;margin-left:-2.4%;padding:6px 20px 6px clamp(42px,3.5%,56px);background:#f4e6cf;border:3px solid #2e2116;border-radius:18px;
  display:flex;align-items:center;font-weight:800;font-size:clamp(13px,1.35vw,19px);line-height:1.16;letter-spacing:.1px;overflow:hidden;}
.cg-root .cg-instr.flash-bad{animation:cgShakeX .45s}
.cg-root .cg-instr.flash-good{color:#1f9e86}
@keyframes cgShakeX{0%,100%{transform:translateX(0)}15%{transform:translateX(-9px)}35%{transform:translateX(8px)}55%{transform:translateX(-6px)}75%{transform:translateX(4px)}}
.cg-root .cg-main{flex:1;display:flex;flex-direction:column;gap:8px;min-height:0;}
.cg-root .cg-tray{flex:none;display:flex;flex-direction:row;gap:7px;height:clamp(56px,13%,78px);overflow-x:auto;overflow-y:hidden;}
.cg-root .cg-slot{position:relative;flex:none;width:clamp(54px,7.5vw,74px);height:100%;display:flex;flex-direction:column;border:2.5px solid #8a5a2e;border-radius:12px;background:#f4e6cf;overflow:hidden;min-height:0;}
.cg-root .cg-slot .cg-pic{flex:1;display:grid;place-items:center;padding:4px;min-height:0;cursor:grab}
.cg-root .cg-slot .cg-pic svg{width:100%;height:100%;overflow:visible}
.cg-root .cg-slot .cg-lab{background:#efd9a4;color:#4A3524;text-align:center;font-weight:800;font-size:clamp(9px,0.95vw,12.5px);padding:2px 3px;line-height:1.1;border-top:2px solid #8a5a2e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.cg-root .cg-slot.locked{border-color:#b7a487}
.cg-root .cg-slot.locked .cg-lab{background:#dccdb0;color:#7a6a52;border-top-color:#b7a487}
.cg-root .cg-slot.locked .cg-pic{filter:grayscale(1) opacity(.55);cursor:default}
.cg-root .cg-slot.done{background:#fbf2da}
.cg-root .cg-slot.done .cg-lab{background:#9fe0c4;color:#12331f;border-top-color:#1f9e86}
.cg-root .cg-slot.done .cg-pic{filter:none}
.cg-root .cg-slot .cg-tick{position:absolute;right:5%;top:5%;width:22%;max-width:30px;aspect-ratio:1;border-radius:50%;background:#1f9e86;border:2.5px solid #2e2116;display:none;place-items:center;color:#fff;font-weight:900;font-size:14px}
.cg-root .cg-slot.done .cg-tick{display:grid}
.cg-root .cg-slot.active{box-shadow:inset 0 0 0 4px #f0b429}
.cg-root .cg-slot.active .cg-pic{cursor:grab;animation:cgBob 1.6s ease-in-out infinite}
.cg-root .cg-slot.dragging .cg-pic{opacity:.25}
@keyframes cgBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6%)}}
.cg-root .cg-boardWrap{flex:1;position:relative;min-width:0;min-height:0}
.cg-root .cg-board{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;cursor:crosshair}
.cg-root .cg-board.shake{animation:cgShakeX .4s}
.cg-root .cg-gridline{stroke:#c2bcae;stroke-width:1.5;opacity:1}
.cg-root .cg-gridline.minor{stroke:#e2ddd2;stroke-width:1;opacity:1}
.cg-root .cg-axlabel{paint-order:stroke;stroke:#fff;stroke-width:3.5px}
.cg-root .cg-axis{stroke:#2e2116;stroke-width:4.5;stroke-linecap:round}
.cg-root .cg-axlabel{font-weight:800;font-size:22px;fill:#2e2116;text-anchor:middle;dominant-baseline:middle}
.cg-root #cgHover{fill:none;stroke:#8A5A2E;stroke-width:3.5;opacity:0;transition:opacity .12s}
.cg-root .cg-plot{fill:#fbf3e0;opacity:1;stroke:#d8bd8a;stroke-width:3}
.cg-root .cg-roadway{fill:#d9c39c;opacity:0}
.cg-root .cg-ghost{position:fixed;z-index:200;pointer-events:none;width:120px;height:120px;display:none;transform:translate(-50%,-62%)}
.cg-root .cg-ghost svg{width:100%;height:100%;overflow:visible}
.cg-root .cg-toast{position:absolute;left:50%;top:24%;transform:translate(-50%,0) scale(.6);z-index:70;font-weight:900;font-size:clamp(22px,3vw,42px);color:#fff;-webkit-text-stroke:3px #2e2116;paint-order:stroke fill;opacity:0;pointer-events:none;}
.cg-root .cg-toast.pop{animation:cgPop 1s ease-out}
@keyframes cgPop{0%{opacity:0;transform:translate(-50%,10px) scale(.5)}25%{opacity:1;transform:translate(-50%,-6px) scale(1.12)}60%{opacity:1;transform:translate(-50%,-10px) scale(1)}100%{opacity:0;transform:translate(-50%,-46px) scale(1)}}
.cg-root .cg-create{position:absolute;z-index:55;left:50%;transform:translateX(-50%);bottom:2%;width:auto;max-width:94%;background:#f4e6cf;border:4px solid #8a5a2e;border-radius:16px;padding:9px 14px;display:none;align-items:center;justify-content:center;gap:9px;flex-wrap:wrap;box-shadow:0 8px 0 rgba(0,0,0,.18)}
.cg-root .cg-create.show{display:flex}
.cg-root .cg-create .hd{font-weight:900;font-size:15px;margin-right:4px}
.cg-root .cg-chip{font-family:inherit;font-weight:800;font-size:15px;background:#fff;border:2.5px solid #8a5a2e;border-radius:999px;padding:6px 12px;display:flex;align-items:center;gap:6px}
.cg-root .cg-chip b{font-family:ui-monospace,monospace;color:#6b4420}
.cg-root .cg-chip.empty{opacity:.5;font-style:italic}
.cg-root .cg-chip.ask{border-color:#0e8f79;background:#eafaf5;cursor:pointer;animation:cgBob 1.6s ease-in-out infinite}
.cg-root .cg-chip.ask b{color:#0e8f79}
.cg-root .cg-btn{font-family:inherit;font-weight:900;font-size:15px;cursor:pointer;background:#f0b429;border:3px solid #2e2116;border-radius:999px;padding:8px 18px;box-shadow:0 4px 0 rgba(0,0,0,.22);}
.cg-root .cg-btn:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.22)}
.cg-root .cg-btn.go{background:#1f9e86;color:#fff}
</style>`;
