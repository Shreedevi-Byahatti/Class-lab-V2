/* eslint-disable */
// @ts-nocheck
/**
 * towerEngine — faithful port of coding-games/tower-crane.html ("Maya's Tower Crew",
 * Grade-2 place value). The toy's canvas game logic + rendering are preserved VERBATIM;
 * only its DOM plate/banner writes are redirected into a virtual element map that React
 * reads via snapshot(), and the canvas + sizing + input + boot are driven by the engine
 * API returned below. document/window/getComputedStyle/audio are the real browser APIs.
 */
export type TowerSnapshot = {
  hundreds: number; tens: number; ones: number; target: number; done: boolean;
  showHund: boolean; hotOnes: boolean; hotTens: boolean; zeroingTens: boolean;
  bannerSay: string; bannerNum: string; bannerMode: string;
  showNext: boolean; tapHintGone: boolean; mode: "build" | "compare" | "night";
  awaitingPick: boolean; pickOptions: number[];
};
export type TowerConfig = {
  mode?: "build" | "compare" | "create";
  target?: number;
  /** create mode: numbers the child can pick to build their own tower. */
  chooseFrom?: number[];
  preload?: number;
  twoDigit?: boolean;
  holdTopOut?: boolean;
  compareA?: number;
  compareB?: number;
  builderName?: string;
  /** non-interactive rail decoration (pointer-events off, no plate/CTA overlays). */
  ambient?: boolean;
  /** let the child hand-build the first tower's floors to SEE the 10-floors→1-tower
   *  top-out (instead of the flatbed pre-delivering a whole tower). */
  earnTopOut?: boolean;
};
export type TowerEngine = {
  resize(cssW: number, cssH: number): void;
  tap(localX: number, localY: number): void;
  tapTens(): void;
  pick(n: number): void;
  next(): void;
  setConfig(cfg: TowerConfig): void;
  start(): void;
  stop(): void;
  snapshot(): TowerSnapshot;
  saveCard(): string | null;
  isWon(): boolean;
  destroy(): void;
};

export function createTowerEngine(
  canvasEl: HTMLCanvasElement,
  opts: { onWin?: () => void; sound?: boolean } = {},
): TowerEngine {
  // ---- virtual DOM shim: only the game's OWN element ids are virtual. ----
  const _els: Record<string, any> = {};
  const mkEl = () => {
    const cls = new Set<string>();
    const el: any = {
      classList: {
        add: (...c: string[]) => c.forEach((x) => cls.add(x)),
        remove: (...c: string[]) => c.forEach((x) => cls.delete(x)),
        toggle: (c: string, f?: boolean) => { const on = f === undefined ? !cls.has(c) : !!f; on ? cls.add(c) : cls.delete(c); return on; },
        contains: (c: string) => cls.has(c),
      },
      _cls: cls,
      textContent: "",
      innerHTML: "",
      value: "",
      checked: false,
      dataset: {},
      style: {},
      offsetWidth: 0,
      addEventListener() {}, removeEventListener() {},
      closest() { return null; },
      getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; },
      appendChild() {}, setAttribute() {}, removeAttribute() {}, focus() {}, blur() {},
    };
    Object.defineProperty(el, "className", {
      get() { return [...cls].join(" "); },
      set(v: string) { cls.clear(); String(v).split(/\s+/).filter(Boolean).forEach((x) => cls.add(x)); },
    });
    return el;
  };
  const _cardCanvas = typeof document !== "undefined" ? document.createElement("canvas") : null;
  const $ = (id: string) =>
    id === "scene" ? canvasEl : id === "cardcv" ? _cardCanvas : (_els[id] || (_els[id] = mkEl()));

  const canvas = canvasEl;
  const ctx = canvas.getContext("2d");
  let _W = canvas.clientWidth || 640, _H = canvas.clientHeight || 960;
  let _won = false;
  let _awaitingPick = false;        // create mode: child hasn't picked their number yet
  let _pickOptions: number[] = [];

  // The board is a pure FLAT-VECTOR game (like the original tower-crane.html): the sky,
  // skyline, crane, tower, crates and tenants are all drawn procedurally. Character art
  // (Maya) lives in the story RAIL (TowerRail), never composited onto the canvas.

  // ======================= PORTED TOY BODY (verbatim) =======================

/* ---------------- palette (flat & graphic — no gradients anywhere) -------- */
const P = {
  clay: "#E4572E", clayD: "#BC3F1B", clayL: "#EF7A52",
  mustard: "#F2A413", mustardD: "#C97F0A",
  teal: "#0E7C7B", tealD: "#0A5B5A",
  mint: "#8FD2C1", mintD: "#6FB4A4",
  plum: "#6B4A8C", plumD: "#52356E",
  cream: "#F3E3C3", creamD: "#DCC69B",
  ink: "#2B2118",
  sky: "#D6EDE2",
  white: "#FBF6EA",
  glow: "#FFCB4D",
  nightSky: "#241B3A", nightSkyD: "#171026",
  nightGround: "#1E2E33", nightPlum: "#3A2C52"
};

/* ---------------- juice timelines (ms, at slowmo=1) ----------------------- */
const J = {
  gatherStart: 140, chunk1: 430, chunk2: 590, ding: 780,
  tenant1: 920, tenant2: 1040, tenant3: 1160, end: 1650,
  bRow1: 300, bRow2: 480, bDing: 680, bEnd: 1300,
  reload: 420, payout: 95
};
/* THE TOP-OUT — the biggest juice moment in the game.
   roof falls -> lands (boom, banner, window flash) -> tower flies to the row */
const T = { roofLand: 520, ribbon: 780, flyStart: 2050, foundation: 2560, rowLand: 2950, end: 3320 };

window.slowmo = 1;

/* ---------------- game state --------------------------------------------- */
/* S.hundreds = COMPLETE TOWERS standing in the row (count them = the digit) */
const S = { target: 14, hundreds: 0, floors: 0, loose: 0, done: false, girder: false, refused: false };
const total = () => S.hundreds * 100 + S.floors * 10 + S.loose;
const digitsOf = n => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];

/* default free-play deck ramps 2-digit -> 3-digit */
const ORDERS = [14, 32, 45, 130, 251, 340, 406, 523];
const ORDERS_2D = [14, 32, 45, 23, 36, 52, 41, 27];
let orderIdx = 0;
let firstRegroupEarned = false;
let firstTopOutEarned = false;
let twoDigit = false;
let builderName = "";
let misread = "";   // e.g. 'forty-six' — the conversion receipt printed on the card

let gt = 0;
let crates = [];            // seated loose crates: {slot, wonkX, wonkY, wonkR, landAt, wobble}
let sealedFloors = [];      // working tower floors: {bornAt, tenants:[{slot, popAt, seed}]}
let rowBorn = [];           // bornAt per finished tower in the row (length === S.hundreds)
let girderBorn = -99;       // when the girder level seated (sign swing impulse)
let flight = null;          // the payload in the air {kind, ...} (kind tower flies in SCREEN space)
let regroup = null;         // ones -> floor
let topOut = null;          // ten floors -> a complete tower joins the row
let refuse = null;          // zero-floor refusal set-piece {t0, x, y}
let celebrate = null;
let towerFly = null;        // finished LOT shrinking into the skyline {t0, comp, fx}
let truckDrive = null;
let compare = null;         // compare beat state
let night = null;           // night finale state
let city = [];              // persistent skyline: {n, h, f, o, fx, bornAt} — whole lots
let pendingDrop = 0;
let sched = [];
let particles = [];         // world-space particles (drawn inside the camera)
let particlesScr = [];      // screen-space particles (row landings)
let flash = 0;
let shakeT = 99, shakeMag = 0;
let squashT = 99;
let soundOn = true;
let camS = 1;               // camera zoom (working tower + crane + plate share the screen)
let rowCur = { w: 26, fh: 11.7 };  // eased row-tower size (slides when the row tightens)

const crane = {
  state: "held",            // held | payout | empty
  readyAt: 0, payT0: 0, clawT0: -9, cratePopT0: 0,
  holds: "crate"            // crate | bundle | tower | girder
};

/* ---------------- tiny helpers ------------------------------------------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
function srand(seed) { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

/* ---------------- layout (recomputed on resize) --------------------------- */
/* The LOT: finished-tower row on the left band, working tower right of
   center, crane above, truck from the right. */
let L = {};
function layout() {
  const W = _W, H = _H;
  const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat")) || 0;
  const sab = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sab")) || 0;
  const plateH = 132 + sab;   // reserve the bottom band for the (external React) plate bar
  const groundY = H - plateH + 6;
  const towerW = Math.min(190, W * 0.44);
  const cellW = towerW / 5;
  const beamYmin = sat + 108, minClear = 148;
  const floorH = clamp((groundY - beamYmin - minClear) / 5, 40, cellW * 1.35 + 8);
  const cellH = (floorH - 8) / 2;
  const towerX = Math.min(W * 0.64, W - towerW / 2 - 22);
  const beamY = (L && L.beamY !== undefined) ? L.beamY : beamYmin + 1;
  L = {
    W, H, sat, sab, groundY, beamY,
    towerX, towerW, cellW, cellH, floorH, slabH: 8,
    horizonY: groundY - 16,
    rowX0: 10, rowX1: towerX - towerW / 2 - 16,
    swingR: Math.max(60, Math.min(towerW * 0.9, W * 0.36, W - 28 - towerX, towerX - 28)),
    cableLen: 46,
    beamYmin, minClear
  };
  L.beamY = beamY;
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/* ------- working tower geometry (world space; camera maps world->screen) -- */
function stackTopY() {   // top of the solid stack (girder level + sealed floors)
  return L.groundY - (S.girder ? L.floorH : 0) - Math.min(S.floors, 14) * L.floorH;
}
/* the climbing crane's berth: fixed height above the open floor (world space,
   may go far above the screen — the CAMERA zooms to keep it in view) */
function craneTargetY() {
  const openTop = stackTopY() - L.floorH;
  return Math.min(openTop - 185, L.groundY - L.floorH - 185);
}
/* camera: fit [beam .. ground] into the visible band, anchored at the ground */
function camTargetS() {
  const topNeeded = craneTargetY() - 44;
  const availTop = L.sat + 108;
  if (topNeeded >= availTop) return 1;
  return clamp((L.groundY - availTop) / (L.groundY - topNeeded), 0.26, 1);
}
const wx2s = x => L.towerX + (x - L.towerX) * camS;
const wy2s = y => L.groundY - (L.groundY - y) * camS;

function slotPos(i, topY) {
  const row = i < 5 ? 0 : 1, col = i % 5;
  return {
    x: L.towerX - L.towerW / 2 + L.cellW * (col + 0.5),
    y: (topY === undefined ? stackTopY() : topY) - L.cellH * (row + 0.5)
  };
}

/* ------- finished-tower ROW geometry (SCREEN space, left band) ------------ */
function rowLayout(n) {
  const bandW = Math.max(60, L.rowX1 - L.rowX0);
  const g = n > 6 ? 4.5 : 5;
  const w = n > 0 ? clamp((bandW - (n - 1) * g) / n, 9, 30) : 26;
  return { x0: L.rowX0, w, g, fh: clamp(w * 0.55, 5.5, 12), baseY: L.groundY + 2 };
}
function rowSlotX(i, lay) { return lay.x0 + i * (lay.w + lay.g) + lay.w / 2; }

/* wonky flat rect — the house shape language (chunky, slightly off) */
function wrect(x, y, w, h, seed, color) {
  const j = k => (srand(seed * 7 + k) - 0.5) * Math.min(3, w * 0.06);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + j(1), y + j(2));
  ctx.lineTo(x + w + j(3), y + j(4));
  ctx.lineTo(x + w + j(5), y + h + j(6));
  ctx.lineTo(x + j(7), y + h + j(8));
  ctx.closePath();
  ctx.fill();
}

/* =====================================================================
   SOUND — WebAudio, lazily created, can never throw
   ===================================================================== */
let audioCtx = null;
function ensureAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = audioCtx || new AC();
    if (audioCtx.state === "suspended") { const r = audioCtx.resume(); if (r && r.catch) r.catch(() => {}); }
    return audioCtx;
  } catch (e) { return null; }
}
["pointerdown", "touchstart", "keydown"].forEach(ev =>
  window.addEventListener(ev, ensureAudio, { passive: true }));

function tone(freq, at, dur, type, vol, glideTo) {
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type || "triangle"; o.frequency.setValueAtTime(freq, at);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, at + dur);
  g.gain.setValueAtTime(vol || 0.16, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  o.connect(g).connect(audioCtx.destination);
  o.start(at); o.stop(at + dur + 0.02);
}
function noiseHit(at, dur, filterFreq, vol) {
  const n = Math.floor(audioCtx.sampleRate * dur);
  const buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = audioCtx.createBufferSource(); src.buffer = buf;
  const f = audioCtx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = filterFreq;
  const g = audioCtx.createGain(); g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  src.connect(f).connect(g).connect(audioCtx.destination);
  src.start(at);
}
function playSound(kind) {
  if (!soundOn) return;
  try {
    if (!ensureAudio()) return;
    const t = audioCtx.currentTime;
    switch (kind) {
      case "thunk":
        tone(150, t, 0.11, "triangle", 0.3, 62);
        noiseHit(t, 0.07, 900, 0.22);
        break;
      case "thunkBig":
        tone(120, t, 0.16, "triangle", 0.36, 48);
        noiseHit(t, 0.1, 650, 0.3);
        break;
      case "thunkHuge":    // whole-tower touchdown
        tone(85, t, 0.24, "triangle", 0.42, 36);
        noiseHit(t, 0.16, 420, 0.36);
        break;
      case "release":
        for (let i = 0; i < 4; i++) tone(320 - i * 36, t + i * 0.024, 0.025, "square", 0.05);
        noiseHit(t, 0.16, 2400, 0.05);
        break;
      case "riser":
        tone(160, t, 0.5, "sawtooth", 0.055, 640);
        break;
      case "riserDeep":    // top-out anticipation — bigger, lower
        tone(70, t, 0.9, "sawtooth", 0.09, 320);
        tone(52, t, 0.9, "sine", 0.12, 110);
        break;
      case "chunk":
        tone(190, t, 0.08, "square", 0.16, 120);
        noiseHit(t, 0.05, 1400, 0.2);
        break;
      case "ding": {
        tone(1244.5, t, 0.9, "sine", 0.24);
        tone(2489, t, 0.5, "sine", 0.08);
        tone(1864, t + 0.01, 0.32, "sine", 0.06);
        tone(1568, t + 0.1, 0.16, "triangle", 0.07);
        tone(2093, t + 0.19, 0.2, "triangle", 0.06);
        break;
      }
      case "boom": {       // THE top-out — deeper than the DING, feels seismic
        tone(48, t, 1.1, "sine", 0.5, 30);
        tone(96, t, 0.5, "triangle", 0.3, 44);
        noiseHit(t, 0.5, 260, 0.5);
        noiseHit(t + 0.06, 0.3, 150, 0.4);
        // then the bell rides ON TOP of the rumble — it is still a regroup
        tone(622.3, t + 0.16, 0.9, "sine", 0.22);
        tone(1244.5, t + 0.16, 0.5, "sine", 0.1);
        tone(932, t + 0.3, 0.4, "triangle", 0.08);
        break;
      }
      case "tick":
        tone(950, t, 0.035, "square", 0.08);
        break;
      case "pop":
        tone(560, t, 0.09, "triangle", 0.12, 950);
        break;
      case "windowOn":
        tone(720, t, 0.05, "square", 0.07, 900);
        break;
      case "win":
        [[523, 0], [659, 0.11], [784, 0.22], [1047, 0.33]].forEach(([f, d]) =>
          tone(f, t + d, 0.22, "triangle", 0.16));
        tone(1244.5, t + 0.46, 0.7, "sine", 0.18);
        tone(2489, t + 0.46, 0.4, "sine", 0.06);
        break;
      case "truck":
        tone(90, t, 0.3, "sawtooth", 0.08, 130);
        break;
      case "clank":        // girder level seats — metal on metal
        tone(340, t, 0.06, "square", 0.22, 180);
        tone(680, t + 0.005, 0.05, "square", 0.1);
        noiseHit(t, 0.09, 3200, 0.24);
        noiseHit(t + 0.1, 0.06, 2200, 0.12);
        break;
      case "creak":        // the girder taking the load
        tone(280, t, 0.5, "sawtooth", 0.05, 150);
        tone(140, t + 0.15, 0.4, "sawtooth", 0.04, 95);
        break;
      case "sad":          // refusal wobble — gentle, not punishing
        tone(330, t, 0.16, "triangle", 0.14, 262);
        tone(262, t + 0.18, 0.24, "triangle", 0.12, 208);
        break;
      case "chirp":        // Pib the inspector
        tone(1800, t, 0.06, "triangle", 0.1, 2600);
        tone(2100, t + 0.09, 0.07, "triangle", 0.09, 2800);
        break;
      case "nightfall": {  // dusk settles over the city
        [[784, 0], [659, 0.24], [523, 0.5], [392, 0.78]].forEach(([f, d]) =>
          tone(f, t + d, 0.7, "sine", 0.1));
        tone(1568, t + 1.0, 1.2, "sine", 0.05);
        break;
      }
      case "crackle": {    // fireworks
        tone(520, t, 0.1, "triangle", 0.1, 1400);
        for (let i = 0; i < 6; i++) noiseHit(t + 0.06 + i * 0.05 + Math.random() * 0.03, 0.04, 4200, 0.09);
        break;
      }
    }
  } catch (e) { /* sound is optional */ }
}

/* =====================================================================
   DIGIT PLATE — single source of truth, derived from S every frame.
   It may NEVER disagree with the physical lot, in any frame.
   HUNDREDS digit === count of towers in the row, always.
   ===================================================================== */
let shownHund = -1, shownTens = -1, shownOnes = -1;
function syncPlate(pulse) {
  const hund = S.hundreds, tens = S.floors, ones = S.loose;
  const cH = $("cell-hund"), cT = $("cell-tens"), cO = $("cell-ones");
  const showH = !twoDigit && (S.target >= 100 || hund > 0);
  cH.classList.toggle("hidden", !showH);
  $("plate").classList.toggle("three", showH);
  if (hund !== shownHund) {
    $("digit-hund").textContent = hund;
    if (pulse && shownHund !== -1) { cH.classList.remove("pulse"); void cH.offsetWidth; cH.classList.add("pulse"); }
    shownHund = hund;
  }
  if (tens !== shownTens) {
    $("digit-tens").textContent = tens;
    if (pulse && shownTens !== -1) { cT.classList.remove("pulse"); void cT.offsetWidth; cT.classList.add("pulse"); }
    shownTens = tens;
  }
  if (ones !== shownOnes) {
    $("digit-ones").textContent = ones;
    if (pulse && shownOnes !== -1) { cO.classList.remove("pulse"); void cO.offsetWidth; cO.classList.add("pulse"); }
    shownOnes = ones;
  }
  cO.classList.toggle("hot", ones >= 10);                       // the illegal ten
  cT.classList.toggle("hot", tens >= 10 && !cTzeroing());       // the illegal ten-floors -> top-out
}
function cTzeroing() { return $("cell-tens").classList.contains("zeroing"); }
function setZeroing(on) { $("cell-tens").classList.toggle("zeroing", !!on); }

function setBanner(txt, num, mode) {
  $("banner-say").textContent = txt;
  $("banner-num").textContent = num;
  const b = $("banner");
  b.classList.toggle("done", mode === "done");
  b.classList.toggle("blueprint", mode === "blueprint" || mode === "blueprint-still");
  if (mode === "blueprint") { b.classList.remove("arrive"); void b.offsetWidth; b.classList.add("arrive"); }
  else { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
}
function veil(on) {
  $("plate").classList.toggle("veiled", !!on);
  $("tap-hint").classList.toggle("veiled", !!on);
}

/* =====================================================================
   PAYLOAD SEQUENCER — what the truck loads next.
   Manual earn first (crates), then strip-of-ten bundles, then the flatbed
   delivers whole PRE-BUILT TOWERS — a 406 never costs 400 taps.
   ===================================================================== */
let holdTopOut = false;
function girderNeeded() {
  const [hD, tD, oD] = digitsOf(S.target);
  return !twoDigit && hD > 0 && tD === 0 && oD > 0 && S.hundreds === hD && !S.girder;
}
function nextPayload() {
  const rem = S.target - total();
  if (rem <= 0) return "crate";
  const [hD, tD] = digitsOf(S.target);
  if (!twoDigit && !holdTopOut && S.hundreds < hD) {
    if (firstTopOutEarned && S.floors === 0 && S.loose === 0) return "tower";
    if (firstRegroupEarned && S.loose === 0) return "bundle";
    return "crate";
  }
  if (girderNeeded()) return S.refused ? "girder" : "crate";  // 1st attempt gets refused mid-air
  if (firstRegroupEarned && S.loose === 0 && rem >= 10 && (holdTopOut || S.floors < tD)) return "bundle";
  return "crate";
}

/* =====================================================================
   CRANE + FLIGHT
   ===================================================================== */
const swingW = 2 * Math.PI / 2.8;
const trolleyX = () => L.towerX + L.swingR * Math.sin(swingW * gt);
const trolleyVX = () => L.swingR * swingW * Math.cos(swingW * gt);

function heldCrateY() { return L.beamY + 14 + L.cableLen + (crane.state === "payout" ? 14 * clamp((gt - crane.payT0) / (J.payout / 1000), 0, 1) : 0); }

function busy() { return !!(flight || regroup || topOut || refuse || celebrate || towerFly || compare || night); }

function tryDrop() {
  if (S.done || celebrate || towerFly || compare || night) return false;
  if (crane.state !== "held" || flight || regroup || topOut || refuse) {
    pendingDrop = 1;
    return false;
  }
  crane.state = "payout";
  crane.payT0 = gt;
  playSound("release");
  $("tap-hint").classList.add("gone");
  sched.push({ at: gt + J.payout / 1000, fn: releaseCrate });
  return true;
}

function releaseCrate() {
  crane.clawT0 = gt;
  const kind = crane.holds;
  const tx = trolleyX();
  const vx = trolleyVX();
  const y0 = heldCrateY();
  let targetX = L.towerX, targetY, refused = false;

  if (kind === "tower") {
    // a COMPLETE pre-built tower hoists into the next row berth (SCREEN space)
    const lay = rowLayout(S.hundreds + 1);
    const sx = wx2s(tx), sy = wy2s(y0);
    flight = {
      kind, scr: 1, x0: sx, y0: sy + 30, y: sy + 30, vx: vx * camS, vy: 40, t0: gt,
      targetX: rowSlotX(S.hundreds, lay), targetY: lay.baseY,
      spin: (vx >= 0 ? 1 : -1), xB: sx
    };
    crane.state = "empty";
    crane.readyAt = gt + 9e9;
    return;
  }

  if (kind === "bundle") {
    targetY = stackTopY() - L.cellH;
  } else if (kind === "girder") {
    targetY = L.groundY - L.floorH / 2;
    setZeroing(true);
  } else {                                    // crate
    if (girderNeeded() && !S.refused) {
      // the zero-floor set-piece: the crate aims at a level that doesn't exist
      refused = true;
      const p = slotPos(0);
      targetX = p.x; targetY = p.y;
      setZeroing(true);
    } else {
      const p = slotPos(S.loose);
      targetX = p.x; targetY = p.y;
    }
  }
  flight = {
    kind, refused, x0: tx, y0, vx, vy: 40, t0: gt,
    targetX, targetY,
    spin: (vx >= 0 ? 1 : -1),
    xB: tx
  };
  crane.state = "empty";
  crane.readyAt = gt + 9e9;
}

function updateFlight(dt) {
  if (!flight) return;
  const f = flight;
  f.vy += 2300 * dt;
  f.xB += f.vx * dt;
  f.y = (f.y === undefined ? f.y0 : f.y) + f.vy * dt;
  const p = clamp((f.y - f.y0) / (f.targetY - f.y0), 0, 1);
  f.x = lerp(f.xB, f.targetX, Math.pow(smooth(p), 1.25));
  f.rot = f.spin * 2 * Math.PI * easeOutCubic(p) * (f.kind === "crate" ? 1 : 0.1);
  f.p = p;
  if (f.y >= f.targetY) land(f);
}

function land(f) {
  flight = null;
  const offAmt = clamp(Math.abs(f.xB - f.targetX) / 160, 0, 1);
  if (f.refused) {                               // no level to seat into — hover, sag, go back up
    refuse = { t0: gt, x: f.targetX, y: f.targetY, fired: {} };
    playSound("creak");
    return;
  }
  if (f.kind === "tower") {                      // a whole hundred stands at once — in the ROW
    S.hundreds++;
    rowBorn.push(gt);
    syncPlate(true);
    playSound("thunkHuge"); playSound("tick");
    flash = 0.35; shake(8);
    const lay = rowLayout(S.hundreds);
    dustScr(f.targetX, lay.baseY, 10);
    sched.push({ at: gt + J.reload / 1000 + 0.2, fn: reloadCrane });
    sched.push({ at: gt + 0.6, fn: checkWin });
    return;
  }
  if (f.kind === "bundle") {
    playSound("thunkBig");
    shake(5); dust(f.targetX, stackTopY(), 10);
    regroup = { t0: gt, bundle: true, fired: {}, wobble: offAmt };
    return;
  }
  if (f.kind === "girder") {                     // the zero level seats: clank + creak, sign swings
    S.girder = true;
    girderBorn = gt;
    syncPlate(true);
    playSound("clank");
    sched.push({ at: gt + 0.25, fn: () => playSound("creak") });
    shake(5); squashT = 0;
    dust(L.towerX, L.groundY, 10);
    // TENS cell spotlights its 0 for a beat, then releases
    sched.push({ at: gt + 1.6, fn: () => setZeroing(false) });
    sched.push({ at: gt + J.reload / 1000 + 0.25, fn: reloadCrane });
    sched.push({ at: gt + 0.6, fn: checkWin });
    return;
  }
  crates.push({
    slot: S.loose,
    wonkX: (srand(S.floors * 31 + S.loose) - 0.5) * 4,
    wonkY: (srand(S.floors * 17 + S.loose + 5) - 0.5) * 2,
    wonkR: (srand(S.floors * 13 + S.loose + 9) - 0.5) * 0.09,
    landAt: gt, wobble: offAmt
  });
  S.loose++;
  syncPlate(true);
  playSound("thunk"); playSound("tick");
  shake(2 + offAmt * 2);
  dust(f.targetX, f.targetY + L.cellH / 2, 6);
  if (S.loose === 10) {
    regroup = { t0: gt, bundle: false, fired: {} };
  } else {
    sched.push({ at: gt + J.reload / 1000, fn: reloadCrane });
    sched.push({ at: gt + 0.45, fn: checkWin });
  }
}

/* the refusal: the crate wobbles over the void, sags, then rises back to the
   claw — and the truck swaps the load for the girder level */
function updateRefuse() {
  if (!refuse) return;
  const r = refuse, e = (gt - r.t0) * 1000;
  fireOnce(r, "sad", 160, () => playSound("sad"));
  fireOnce(r, "creak2", 700, () => playSound("creak"));
  if (e >= 1400) {
    refuse = null;
    S.refused = true;
    crane.holds = "girder";
    crane.state = "held";
    crane.cratePopT0 = gt;
    if (pendingDrop) { pendingDrop = 0; sched.push({ at: gt + 0.15, fn: tryDrop }); }
  }
}

function reloadCrane() {
  if (S.done || celebrate || towerFly || compare || night) return;
  crane.state = "held";
  crane.holds = nextPayload();
  crane.cratePopT0 = gt;
  crane.readyAt = gt;
  if (pendingDrop) { pendingDrop = 0; sched.push({ at: gt + 0.15, fn: tryDrop }); }
}

/* =====================================================================
   THE REGROUP — chunk-chunk-DING (ones -> a sealed floor)
   ===================================================================== */
function shake(m) { shakeT = 0; shakeMag = m; }
function fireOnce(r, key, atMs, fn) {
  if (!r.fired[key] && (gt - r.t0) * 1000 >= atMs) { r.fired[key] = true; fn(); }
}

function sealFloor() {
  // pick 3 distinct tenant windows — the seed advances EVERY try, so this
  // always terminates (the old fixed-seed loop hard-froze the page on
  // floors 4/6/7/9: the same slot came back forever)
  const tenantCount = 3;
  const slots = [];
  for (let k = 0; slots.length < tenantCount && k < 40; k++) {
    const s = Math.floor(srand(S.floors * 7 + k * 3 + 1) * 10);
    if (!slots.includes(s)) slots.push(s);
  }
  while (slots.length < tenantCount) {
    let sN = (slots[slots.length - 1] + 1) % 10;
    while (slots.includes(sN)) sN = (sN + 1) % 10;
    slots.push(sN);
  }
  sealedFloors.push({
    bornAt: gt,
    tenants: slots.map((s, i) => ({ slot: s, popAt: gt + (J.tenant1 - J.ding) / 1000 + i * 0.12, seed: s * 3 + S.floors }))
  });
  crates = [];
  S.floors++; S.loose = 0;
  firstRegroupEarned = true;
  syncPlate(true);
  playSound("ding"); playSound("tick");
  flash = 0.6; shake(6); squashT = 0;
  confetti(L.towerX, stackTopY() + L.floorH / 2);
}

function updateRegroup() {
  if (!regroup) return;
  const r = regroup, e = (gt - r.t0) * 1000;
  if (r.bundle) {
    fireOnce(r, "row1", J.bRow1, () => { playSound("chunk"); playSound("windowOn"); shake(2); });
    fireOnce(r, "row2", J.bRow2, () => { playSound("chunk"); playSound("windowOn"); shake(3); });
    fireOnce(r, "ding", J.bDing, sealFloor);
    if (e >= J.bEnd) { regroup = null; afterSeal(); }
    return;
  }
  fireOnce(r, "riser", J.gatherStart, () => playSound("riser"));
  fireOnce(r, "chunk1", J.chunk1, () => { playSound("chunk"); shake(3); });
  fireOnce(r, "chunk2", J.chunk2, () => { playSound("chunk"); shake(4); });
  fireOnce(r, "ding", J.ding, sealFloor);
  fireOnce(r, "t1", J.tenant1, () => playSound("pop"));
  fireOnce(r, "t2", J.tenant2, () => playSound("pop"));
  fireOnce(r, "t3", J.tenant3, () => playSound("pop"));
  if (e >= J.end) { regroup = null; afterSeal(); }
}

function afterSeal() {
  if (S.floors >= 10 && !twoDigit) {
    if (holdTopOut && S.floors < 14) {   // bulge allowed to 14, then physics wins
      // two-ways moment: 14 floors can exist; the hot TENS cell fires the
      // top-out on tap (even after a "wrong-shape" win — trade it live)
      syncPlate(true);
      if (total() === S.target) { checkWin(); return; }
      reloadCrane();
      return;
    }
    // ten floors = an illegal ten in the TENS place — the tower TOPS OUT
    sched.push({ at: gt + 0.45, fn: startTopOut });
    return;
  }
  if (total() === S.target) { checkWin(); return; }
  reloadCrane();
}

/* =====================================================================
   THE TOP-OUT — the biggest juice moment in the game.
   The 10-floor working tower gets its roof (boom, banner, every window
   flashes), then the COMPLETE tower slides to the row of finished towers
   and a fresh foundation appears at center. 100 = one whole tower.
   ===================================================================== */
function startTopOut() {
  if (topOut || S.floors < 10) return;
  const heldN = Math.max(0, S.floors - 10);
  topOut = { t0: gt, fired: {}, heldN, slot: S.hundreds };
  crane.state = "empty";   // the crane's hands are off — this moment owns the stage
  if (heldN > 0) {
    // two-ways: the crane lifts the extra floors aside while the roof lands
    sealedFloors = sealedFloors.slice(0, 10);
    S.floors = 10;
    syncPlate(true);
    playSound("release");
  }
}
function updateTopOut() {
  if (!topOut) return;
  const h = topOut, e = (gt - h.t0) * 1000;
  fireOnce(h, "riser", 0, () => playSound("riserDeep"));
  fireOnce(h, "roofland", T.roofLand, () => {
    h.landed = true;
    playSound("boom");
    flash = 1; shake(12); squashT = 0;
    const ty = stackTopY();
    dust(L.towerX - L.towerW / 2 - 8, ty, 12);
    dust(L.towerX + L.towerW / 2 + 8, ty, 12);
    confetti(L.towerX, ty + L.floorH);
    setBanner("TOWER COMPLETE!", "100", "done");
  });
  fireOnce(h, "crackle", T.ribbon, () => playSound("crackle"));
  fireOnce(h, "fly", T.flyStart, () => {
    h.flying = true;
    playSound("release");
  });
  fireOnce(h, "found", T.foundation, () => {
    h.foundAt = gt;
    playSound("clank");
    dust(L.towerX, L.groundY, 8);
  });
  fireOnce(h, "rowland", T.rowLand, () => {
    // the regroup lands: row +1 tower, working tower resets (keeps two-ways extras)
    sealedFloors = [];
    S.hundreds++;
    rowBorn.push(gt);
    S.floors = h.heldN;
    firstTopOutEarned = true;
    if (h.heldN > 0) {
      for (let i = 0; i < h.heldN; i++) {
        sealedFloors.push({
          bornAt: gt + 0.12 + i * 0.09,
          tenants: [{ slot: (i * 3 + 1) % 10, popAt: gt + 0.5 + i * 0.1, seed: i * 5 + 2 }]
        });
        sched.push({ at: gt + 0.12 + i * 0.09, fn: () => playSound("thunkBig") });
      }
    }
    syncPlate(true);
    playSound("thunkHuge"); playSound("tick");
    flash = 0.4; shake(7);
    const lay = rowLayout(S.hundreds);
    dustScr(rowSlotX(S.hundreds - 1, lay), lay.baseY, 12);
  });
  if (e >= T.end) {
    topOut = null;
    if (!S.done) setBanner("BUILD", S.target, "blueprint-still");
    if (S.done) { setBanner("BUILT", S.target + "!", "done"); $("next-btn").classList.add("show"); return; }
    if (total() === S.target) { checkWin(); return; }
    reloadCrane();
  }
}
/* roof world-y during the fall/landed phases */
function roofY() {
  if (!topOut) return 0;
  const e = (gt - topOut.t0) * 1000;
  const top = stackTopY();
  if (e >= T.roofLand) return top;
  const p = clamp(e / T.roofLand, 0, 1);
  return top - 300 * (1 - p * p);
}

function checkWin() {
  if (S.done || flight || regroup || topOut || refuse) return;
  if (total() !== S.target) return;
  if (girderNeeded()) return;
  S.done = true;
  celebrate = { t0: gt, fired: {} };
  crane.state = "empty";
  setBanner("BUILT", S.target + "!", "done");
  playSound("win");
}

function updateCelebrate() {
  if (!celebrate) return;
  const c = celebrate;
  fireOnce(c, "fw1", 100, () => firework(L.towerX - L.towerW * 0.42, stackTopY() - 60));
  fireOnce(c, "fw2", 380, () => firework(L.towerX + L.towerW * 0.45, stackTopY() - 110));
  fireOnce(c, "fw3", 660, () => firework(L.towerX, stackTopY() - 150));
  fireOnce(c, "fw4", 1050, () => firework(L.towerX - L.towerW * 0.2, stackTopY() - 190));
  fireOnce(c, "btn", 850, () => $("next-btn").classList.add("show"));
}

/* =====================================================================
   ORDER FLOW + SKYLINE PERSISTENCE (whole lots join the city)
   ===================================================================== */
const CITY_SLOTS = [0.26, 0.74, 0.12, 0.88, 0.50, 0.34, 0.66, 0.19, 0.81, 0.43, 0.58, 0.30];

function resetTower() {
  crates = []; sealedFloors = []; rowBorn = []; flight = null; regroup = null;
  topOut = null; refuse = null; celebrate = null; pendingDrop = 0; sched = [];
  S.hundreds = 0; S.floors = 0; S.loose = 0; S.girder = false; S.refused = false;
  girderBorn = -99;
  setZeroing(false);
  $("next-btn").classList.remove("show");
}

function beginOrder(n, preload) {
  resetTower();
  S.target = n; S.done = false;
  if (preload) {
    for (let i = 0; i < preload; i++) crates.push({
      slot: i,
      wonkX: (srand(i) - 0.5) * 4, wonkY: (srand(i + 5) - 0.5) * 2,
      wonkR: (srand(i + 9) - 0.5) * 0.09,
      landAt: -9, wobble: 0
    });
    S.loose = preload;
  }
  syncPlate(false);
  setBanner("BUILD", n, "blueprint");
  truckDrive = { t0: gt };
  playSound("truck");
  crane.state = "held";
  crane.holds = nextPayload();
  crane.cratePopT0 = gt;
  if (gt < 0.1) L.beamY = craneTargetY();
}

/* the finished LOT (tower row + working tower) shrinks into the skyline —
   the city grows with the child */
function nextOrder() {
  if (towerFly || compare || night) return;
  $("next-btn").classList.remove("show");
  // normalize a held two-ways build (14 floors) into canonical form for capture
  const comp = { n: S.target, h: S.hundreds + Math.floor(S.floors / 10),
                 f: S.floors % 10, o: S.loose };
  const fx = CITY_SLOTS[city.length % CITY_SLOTS.length];
  towerFly = { t0: gt, comp, fx };
  playSound("release");
  const finishedIdx = orderIdx;
  // commit the semantics NOW — an interrupt mid-fly must never lose the order
  city.push({ n: comp.n, h: comp.h, f: comp.f, o: comp.o, fx, bornAt: gt + 1.15 });
  orderIdx++;
  sched.push({ at: gt + 1.15, fn: () => {
    towerFly = null;
    const deck = twoDigit ? ORDERS_2D : ORDERS;
    const goNext = () => beginOrder(deck[orderIdx % deck.length], 0);
    if (!twoDigit && finishedIdx === 5) startCompare(goNext);          // after deck order #6
    else if (!twoDigit && finishedIdx === 7) {
      // the lot already lives in the city — clear the workbench for the finale
      sealedFloors = []; rowBorn = []; S.hundreds = 0; S.floors = 0; S.loose = 0; S.done = false;
      startNight(goNext);
    }
    else goNext();
  }});
}

/* =====================================================================
   COMPARE BEAT — two LOTS side by side. Compare tower counts first
   ("both have 3 towers... look at the FLOORS"). Child taps the bigger.
   ===================================================================== */
function comparePair() {
  if (city.length >= 2) {
    const a = city[city.length - 2], b = city[city.length - 1];
    if (a.n !== b.n) return [a, b];
  }
  return [{ n: 340, h: 3, f: 4, o: 0 }, { n: 380, h: 3, f: 8, o: 0 }];
}
function startCompare(onDone) {
  const [a, b] = comparePair();
  const more = b.n > a.n ? 1 : 0;
  // deciding digit: first place where they differ
  const da = digitsOf(a.n), db = digitsOf(b.n);
  let dec = 0;
  for (let i = 0; i < 3; i++) if (da[i] !== db[i]) { dec = i; break; }
  compare = { t0: gt, a, b, more, dec, phase: "in", fired: {}, onDone: onDone || null, wrongAt: -9, pickAt: -9 };
  pendingDrop = 0;
  veil(true);
  $("next-btn").classList.remove("show");
  const capNames = ["TOWERS", "FLOORS", "ROOMS"];
  compare.capName = capNames[dec];
  compare.capLine = dec === 0 ? "COUNT THE TOWERS!"
    : dec === 1 ? "BOTH HAVE " + da[0] + " TOWERS… LOOK AT THE FLOORS!"
    : "SAME TOWERS, SAME FLOORS… LOOK AT THE ROOMS!";
  setBanner("WHO HAS", "MORE?", "blueprint");
  sched.push({ at: gt + 1.0, fn: () => { if (compare) compare.phase = "ask"; } });
  sched.push({ at: gt + 1.3, fn: () => playSound("chirp") });
}
function compareTap(x) {
  if (!compare || compare.phase !== "ask") return;
  const pick = x < L.W / 2 ? 0 : 1;
  if (pick === compare.more) {
    compare.phase = "won";
    compare.pickAt = gt;
    setBanner("YES!", (pick === 0 ? compare.a.n : compare.b.n) + " IS MORE", "done");
    playSound("win");
    const cx = pick === 0 ? L.W * 0.28 : L.W * 0.72;
    confettiScr(cx, L.groundY - 180);
    sched.push({ at: gt + 1.7, fn: endCompare });
  } else {
    compare.wrongAt = gt;                       // gentle retry: wobble + look again
    compare.wrongPick = pick;
    playSound("sad");
    setBanner("LOOK AT THE", compare.capName + "!", "blueprint-still");
  }
}
function endCompare() {
  const done = compare && compare.onDone;
  compare = null;
  veil(false);
  if (done) done();
  else if (S.done) { setBanner("BUILT", S.target + "!", "done"); $("next-btn").classList.add("show"); }
  else { setBanner("BUILD", S.target, "blueprint-still"); reloadCrane(); }
}

/* =====================================================================
   NIGHT FINALE + CITY SKYLINE CARD
   ===================================================================== */
let nightP = 0;      // 0 day .. 1 night (eased each frame)
function nightSource() {
  // the finale narrates what is ON STAGE: the current lot if it holds anything,
  // else the last city entry
  if (S.hundreds + S.floors + S.loose > 0 || S.done)
    return { n: S.done ? S.target : (S.hundreds * 100 + S.floors * 10 + S.loose),
             h: S.hundreds, f: S.floors, o: S.loose };
  return city.length ? city[city.length - 1] : { n: 0, h: 0, f: 0, o: 0 };
}
function startNight(onDone) {
  const last = nightSource();
  night = { t0: gt, n: last.n, fired: {}, terms: [], onDone: onDone || null };
  veil(true);
  setBanner("GOOD NIGHT,", "CITY!", "blueprint");
  const [h, t, o] = digitsOf(night.n);
  night.termVals = [h * 100, t * 10, o];
}
function updateNight() {
  if (!night) return;
  const n = night;
  fireOnce(n, "chime", 500, () => playSound("nightfall"));
  fireOnce(n, "t0", 2000, () => nightTerm(0));
  fireOnce(n, "t1", 2900, () => nightTerm(1));
  fireOnce(n, "t2", 3800, () => nightTerm(2));
  fireOnce(n, "eq", 4700, () => { playSound("ding"); n.eqAt = gt; });
  fireOnce(n, "card", 6100, () => showCard());
}
function nightTerm(i) {
  const n = night;
  n.terms.push({ i, at: gt });
  playSound("crackle");
  const xs = [L.W * 0.5 - 90, L.W * 0.5, L.W * 0.5 + 90];
  fireworkScr(xs[i], L.sat + 190);
}
function exitNight() {
  const done = night && night.onDone;
  night = null;
  veil(false);
  $("cardwrap").classList.remove("show");
  if (done) done();
  else if (S.done) { setBanner("BUILT", S.target + "!", "done"); $("next-btn").classList.add("show"); }
  else { setBanner("BUILD", S.target, "blueprint-still"); reloadCrane(); }
}

/* =====================================================================
   SHARED LOT RENDERER — city minis, compare, night card all draw a lot
   the same way: h COMPLETE towers side by side + one partial tower.
   ===================================================================== */
const LOT_U = { w: 26, g: 6, fh: 11, roofH: 5 };
function lotDims(comp) {
  const hasPartial = (comp.f > 0 || comp.o > 0 || comp.h === 0);
  const count = comp.h + (hasPartial ? 1 : 0);
  const w = Math.max(1, count) * LOT_U.w + (Math.max(1, count) - 1) * LOT_U.g;
  const partH = comp.f * LOT_U.fh + (comp.o > 5 ? 2 : comp.o > 0 ? 1 : 0) * LOT_U.fh * 0.62;
  const fullH = 10 * LOT_U.fh + LOT_U.roofH + 6;
  return { count, hasPartial, w, lotH: comp.h > 0 ? fullH : partH };
}

/* one finished tower — 10 visible floors + roof, countable at any size.
   g = target 2d context (main canvas or the card canvas). */
function drawFinishedTower(g, cx, baseY, w, fh, bornAt, opts) {
  opts = opts || {};
  const alpha = opts.alpha === undefined ? 1 : opts.alpha;
  if (alpha <= 0.01) return;
  const np = opts.np || 0;
  const roofH = Math.max(3, w * 0.18);
  const towH = 10 * fh;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(cx, baseY);
  const born = clamp((gt - (bornAt === undefined ? -9 : bornAt)) / 0.38, 0, 1);
  if (born <= 0) { g.restore(); return; }
  if (born < 1) { const s = 1 + 0.22 * (1 - born) * Math.cos(born * 9); g.scale(1, s); }
  const body = opts.style === "night" ? P.nightPlum : mixC(P.clay, P.nightPlum, np * 0.7);
  const side = opts.style === "night" ? P.plumD : mixC(P.clayD, P.plumD, np * 0.7);
  g.fillStyle = body; g.fillRect(-w / 2, -towH, w, towH);
  g.fillStyle = side; g.fillRect(w / 2 - Math.max(2, w * 0.13), -towH, Math.max(2, w * 0.13), towH);
  const slabC = opts.style === "night" ? "#6B5E7E" : mixC(P.cream, "#6B5E7E", np * 0.6);
  for (let f = 0; f < 10; f++) {
    const y = -(f + 1) * fh;
    g.fillStyle = slabC;
    g.fillRect(-w / 2, y, w, Math.max(1, fh * 0.14));   // slab line — 10 countable bands
    const on = opts.flash ? (Math.sin(gt * 12 - f * 0.9) > -0.25) : true;
    g.fillStyle = on ? P.glow : P.mustardD;
    const wh = fh * 0.44, wy = y + fh * 0.36;
    if (w >= 20) {
      g.fillRect(-w / 2 + w * 0.13, wy, w * 0.25, wh);
      g.fillRect(-w / 2 + w * 0.54, wy, w * 0.25, wh);
    } else {
      g.fillRect(-w / 2 + w * 0.16, wy, w * 0.56, wh);
    }
  }
  // roof: cream parapet + pennant — the "this one is FINISHED" cap.
  // The cap NEVER disappears: it is the semantic marker of a complete hundred.
  g.fillStyle = slabC;
  g.fillRect(-w / 2 - Math.max(1.5, w * 0.08), -towH - roofH, w + Math.max(3, w * 0.16), Math.max(2, roofH));
  {
    const px2 = w >= 15 ? w * 0.16 : 0, poleH = Math.max(4, w * 0.32);
    const fy = -towH - roofH - poleH;
    g.fillStyle = P.ink; g.fillRect(px2, fy, w >= 15 ? 1.5 : 1, poleH);
    g.fillStyle = P.mustard;
    g.beginPath();
    g.moveTo(px2 + 1.5, fy); g.lineTo(px2 + 1.5 + Math.max(4, w * 0.3), fy + 2.5); g.lineTo(px2 + 1.5, fy + 5);
    g.fill();
  }
  // per-tower ink separator + alternating shade so 9 towers stay countable
  if (opts.shade) { g.fillStyle = "rgba(43,33,24,0.10)"; g.fillRect(-w / 2, -towH, w, towH); }
  g.fillStyle = "rgba(43,33,24,0.55)";
  g.fillRect(w / 2 - 0.75, -towH, 1.5, towH);
  g.restore();
}

/* the partial (working) tower of a lot: f floors + o rooms on top */
function drawPartialTower(g, cx, baseY, w, fh, comp, opts) {
  opts = opts || {};
  const np = opts.np || 0;
  const fH = comp.f * fh;
  const rh = fh * 0.62;
  const rows = comp.o > 5 ? 2 : comp.o > 0 ? 1 : 0;
  g.save();
  g.translate(cx, baseY);
  const body = opts.style === "night" ? P.nightPlum : mixC(P.clay, P.nightPlum, np * 0.7);
  const side = opts.style === "night" ? P.plumD : mixC(P.clayD, P.plumD, np * 0.7);
  const slabC = opts.style === "night" ? "#6B5E7E" : mixC(P.cream, "#6B5E7E", np * 0.6);
  if (comp.f > 0) {
    g.fillStyle = body; g.fillRect(-w / 2, -fH, w, fH);
    g.fillStyle = side; g.fillRect(w / 2 - Math.max(2, w * 0.13), -fH, Math.max(2, w * 0.13), fH);
    for (let f = 0; f < comp.f; f++) {
      const y = -(f + 1) * fh;
      g.fillStyle = slabC;
      g.fillRect(-w / 2, y, w, Math.max(1, fh * 0.14));
      g.fillStyle = P.glow;
      const wh = fh * 0.44, wy = y + fh * 0.36;
      if (w >= 20) {
        g.fillRect(-w / 2 + w * 0.13, wy, w * 0.25, wh);
        g.fillRect(-w / 2 + w * 0.54, wy, w * 0.25, wh);
      } else {
        g.fillRect(-w / 2 + w * 0.16, wy, w * 0.56, wh);
      }
    }
  }
  // loose rooms: lit cells stacked in rows of five on top
  for (let i = 0; i < comp.o; i++) {
    const col = i % 5, row = i < 5 ? 0 : 1;
    g.fillStyle = P.glow;
    g.fillRect(-w / 2 + w * (0.08 + col * 0.17), -fH - (row + 1) * rh + rh * 0.18, w * 0.13, rh * 0.62);
  }
  g.restore();
}

/* whole lot + number plaque */
function drawLot(g, comp, cx, baseY, sc, opts) {
  opts = opts || {};
  const alpha = opts.alpha === undefined ? 1 : opts.alpha;
  if (alpha <= 0.01) return;
  const d = lotDims(comp);
  g.save();
  g.globalAlpha *= alpha;
  g.translate(cx, baseY);
  if (opts.wobble) g.rotate(opts.wobble);
  g.scale(sc, sc);
  let x = -d.w / 2 + LOT_U.w / 2;
  for (let i = 0; i < comp.h; i++) {
    drawFinishedTower(g, x, 0, LOT_U.w, LOT_U.fh, -9, opts);
    x += LOT_U.w + LOT_U.g;
  }
  if (d.hasPartial) drawPartialTower(g, x, 0, LOT_U.w, LOT_U.fh, comp, opts);
  // plaque with the number, above the lot
  if (opts.plaque !== false) {
    const topY = -(comp.h > 0 ? 10 * LOT_U.fh + LOT_U.roofH + 10 : Math.max(14, d.lotH + 8));
    const pw = Math.max(44, String(comp.n).length * 15 + 18), ph = 24;
    g.fillStyle = P.cream;
    g.fillRect(-pw / 2, topY - ph - 8, pw, ph);
    g.fillStyle = P.creamD;
    g.fillRect(-pw / 2, topY - 8 - 3, pw, 3);
    g.fillStyle = P.ink;
    g.font = "800 15px 'Arial Rounded MT Bold', sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(comp.n), 0, topY - ph / 2 - 8 + 1);
  }
  g.restore();
}
function cityScale(comp) {
  const d = lotDims(comp);
  return clamp(64 / d.w, 0.16, 0.42);
}

/* ---------------- the City Skyline Card (canvas -> savable PNG) ----------- */
function showCard() {
  const cv = $("cardcv");
  const cw = 640, ch = 780;
  cv.width = cw; cv.height = ch;
  const c = cv.getContext("2d");
  // night sky
  c.fillStyle = P.nightSkyD; c.fillRect(0, 0, cw, ch);
  c.fillStyle = P.nightSky; c.fillRect(0, 0, cw, ch * 0.62);
  // stars
  for (let i = 0; i < 60; i++) {
    const sx = srand(i * 3.7) * cw, sy = srand(i * 7.3) * ch * 0.5;
    c.globalAlpha = 0.4 + 0.6 * srand(i);
    c.fillStyle = P.white;
    c.fillRect(sx, sy, srand(i * 1.3) > 0.8 ? 3 : 2, srand(i * 1.3) > 0.8 ? 3 : 2);
  }
  c.globalAlpha = 1;
  // moon
  c.fillStyle = P.cream;
  c.beginPath(); c.arc(cw - 90, 90, 34, 0, Math.PI * 2); c.fill();
  c.fillStyle = P.nightSky;
  c.beginPath(); c.arc(cw - 78, 80, 28, 0, Math.PI * 2); c.fill();
  // title
  c.textAlign = "center";
  c.fillStyle = P.mustard;
  c.font = "800 26px 'Arial Rounded MT Bold', sans-serif";
  c.fillText("★  CITY BUILDER  ★", cw / 2, 74);
  c.fillStyle = P.white;
  c.font = "800 44px 'Arial Rounded MT Bold', sans-serif";
  c.fillText(builderName ? builderName.toUpperCase() : "TINY'S CREW", cw / 2, 126);
  // the child's actual city: every ORDER is a LOT — towers + partial, lit
  const gy = ch * 0.66;
  c.fillStyle = P.nightGround; c.fillRect(0, gy, cw, ch - gy);
  c.fillStyle = P.tealD; c.fillRect(0, gy, cw, 5);
  const list = city.length ? city : [{ n: S.target, h: S.hundreds, f: S.floors, o: S.loose, fx: 0.5 }];
  // scale so all lots fit across the card
  const dims = list.map(lotDims);
  let sumW = 0; dims.forEach(d => sumW += d.w);
  const pad = 14;
  const sc = clamp((cw - 40 - pad * (list.length - 1)) / Math.max(1, sumW), 0.1, 1.45);
  let x = (cw - (sumW * sc + pad * (list.length - 1))) / 2;
  list.forEach((b, i) => {
    const w2 = dims[i].w * sc;
    drawLot(c, b, x + w2 / 2, gy, sc, { style: "night", plaque: true });
    x += w2 + pad;
  });
  // numbers built
  c.textAlign = "center";
  c.fillStyle = P.mint;
  c.font = "800 19px 'Arial Rounded MT Bold', sans-serif";
  c.fillText("I BUILT: " + list.map(b => b.n).join("  ·  "), cw / 2, ch - 92);
  if (misread) {   // the conversion receipt — the before/after the parent shows around
    c.fillStyle = P.mustard;
    c.font = "800 17px 'Arial Rounded MT Bold', sans-serif";
    c.fillText('AT THE START I READ ' + list[list.length - 1].n + ' AS "' + misread.toUpperCase() + '"!', cw / 2, ch - 122);
    c.fillStyle = P.white;
  }
  // expanded form of the last order
  const [h, t, o] = digitsOf(list[list.length - 1].n);
  c.fillStyle = P.glow;
  c.font = "800 26px 'Arial Rounded MT Bold', sans-serif";
  c.fillText(h * 100 + " + " + t * 10 + " + " + o + " = " + list[list.length - 1].n, cw / 2, ch - 52);
  c.fillStyle = P.creamD;
  c.font = "800 13px 'Arial Rounded MT Bold', sans-serif";
  c.fillText("TINY'S TOWER COMPANY", cw / 2, ch - 18);
  try { $("card-save").href = cv.toDataURL("image/png"); } catch (e) {}
  $("cardwrap").classList.add("show");
}

/* =====================================================================
   PARTICLES (world + screen space)
   ===================================================================== */
function dust(x, y, n) {
  for (let i = 0; i < n; i++) particles.push({
    x: x + (Math.random() - 0.5) * L.cellW, y,
    vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 60 - 10,
    life: 0.5 + Math.random() * 0.25, t: 0, size: 3 + Math.random() * 3,
    color: P.creamD, grav: 60
  });
}
function dustScr(x, y, n) {
  for (let i = 0; i < n; i++) particlesScr.push({
    x: x + (Math.random() - 0.5) * 26, y,
    vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 60 - 10,
    life: 0.5 + Math.random() * 0.25, t: 0, size: 3 + Math.random() * 3,
    color: P.creamD, grav: 60
  });
}
function confetti(x, y) { confettiInto(particles, x, y); }
function confettiScr(x, y) { confettiInto(particlesScr, x, y); }
function confettiInto(arr, x, y) {
  const cols = [P.mustard, P.mint, P.clayL, P.plum, P.white];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, sp = 130 + Math.random() * 220;
    arr.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
      life: 0.7 + Math.random() * 0.5, t: 0, size: 3 + Math.random() * 4,
      color: cols[i % cols.length], grav: 420, spin: Math.random() * 8
    });
  }
}
function firework(x, y) { fireworkInto(particles, x, y); }
function fireworkScr(x, y) { fireworkInto(particlesScr, x, y); }
function fireworkInto(arr, x, y) {
  playSound("pop");
  const cols = [P.mustard, P.mint, P.clayL, P.white];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, sp = 130 + (i % 3) * 45;
    arr.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.65 + Math.random() * 0.35, t: 0, size: 4.5,
      color: cols[i % cols.length], grav: 190
    });
  }
}
function updateParticles(dt) {
  for (const arr of [particles, particlesScr]) {
    for (const p of arr) {
      p.t += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += (p.grav || 0) * dt;
    }
  }
  particles = particles.filter(p => p.t < p.life);
  particlesScr = particlesScr.filter(p => p.t < p.life);
}

/* =====================================================================
   DRAW — flat fills only, chunky slightly-wonky shapes
   ===================================================================== */
function mixC(a, b, t) {
  if (t <= 0) return a;
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(lerp(pa >> 16, pb >> 16, t));
  const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, t));
  const bl = Math.round(lerp(pa & 255, pb & 255, t));
  return "rgb(" + r + "," + g + "," + bl + ")";
}

function draw() {
  const W = L.W, H = L.H;
  ctx.clearRect(0, 0, W, H);

  let sx = 0, sy = 0;
  if (shakeT < 0.4) {
    const d = Math.exp(-9 * shakeT) * shakeMag;
    sx = d * Math.sin(shakeT * 55); sy = d * Math.cos(shakeT * 47) * 0.7;
  }
  ctx.save();
  ctx.translate(sx, sy);

  drawSky(W, H);

  if (compare) {
    drawCompare();
    drawParticlesArr(particlesScr);
  } else {
    // the finished-tower ROW — screen space, left band, always visible
    drawRow();
    ctx.save();
    // CAMERA: zoom anchored at (towerX, groundY) so the open floor, the crane
    // and the digit plate always share the screen — floors 8+ never hit the beam
    ctx.translate(L.towerX, L.groundY);
    ctx.scale(camS, camS);
    ctx.translate(-L.towerX, -L.groundY);
    drawTruck();
    drawTower();
    if (!night) drawCrane();
    drawWorldFlight();
    drawRefuse();
    drawParticlesArr(particles);
    ctx.restore();
    // screen-space overlays: whole-tower deliveries + top-out fly ghost
    drawScreenFlight();
    drawRowGhost();
    drawFlyingLot();
    drawParticlesArr(particlesScr);
  }

  if (night) {
    // pull the day-palette workbench into the night: one tint plane over the world
    ctx.fillStyle = "rgba(24, 20, 46, " + (nightP * 0.45).toFixed(3) + ")";
    ctx.fillRect(0, 0, L.W, L.H);
    drawNightText();
  }

  ctx.restore();

  if (flash > 0) {
    ctx.fillStyle = "rgba(255,251,235," + (flash * 0.75) + ")";
    ctx.fillRect(0, 0, W, H);
  }
}

function drawSky(W, H) {
  const np = nightP;
  ctx.fillStyle = mixC(P.sky, P.nightSky, np); ctx.fillRect(0, 0, W, H);
  // stars at night
  if (np > 0.04) {
    for (let i = 0; i < 46; i++) {
      const sx = srand(i * 3.7) * W, sy2 = srand(i * 7.3) * (L.horizonY - 60);
      const tw = 0.5 + 0.5 * Math.sin(gt * 2 + i * 2.7);
      ctx.globalAlpha = np * (0.35 + 0.6 * tw * srand(i));
      ctx.fillStyle = P.white;
      const s = srand(i * 1.3) > 0.82 ? 3 : 2;
      ctx.fillRect(sx, sy2, s, s);
    }
    ctx.globalAlpha = 1;
  }
  // sun by day, moon by night
  const sunX = W * 0.14, sunY = L.sat + 150;
  if (np < 0.98) {
    ctx.globalAlpha = 1 - np;
    ctx.fillStyle = P.mustard;
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2, r = 26 + (srand(i) - 0.5) * 3;
      ctx[i ? "lineTo" : "moveTo"](sunX + Math.cos(a) * r, sunY + Math.sin(a) * r);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (np > 0.02) {
    ctx.globalAlpha = np;
    ctx.fillStyle = P.cream;
    ctx.beginPath(); ctx.arc(W * 0.84, L.sat + 120, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mixC(P.sky, P.nightSky, np);
    ctx.beginPath(); ctx.arc(W * 0.84 + 10, L.sat + 112, 21, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // clouds — drift by day, fade at night
  if (np < 0.9) {
    ctx.globalAlpha = 1 - np;
    ctx.fillStyle = P.white;
    cloud(((gt * 7) % (W + 200)) - 100, L.sat + H * 0.22, 1);
    cloud(((gt * 4.6 + W * 0.55) % (W + 200)) - 100, L.sat + H * 0.33, 0.75);
    cloud(((gt * 5.6 + W * 0.3) % (W + 200)) - 100, L.sat + H * 0.12, 0.6);
    ctx.globalAlpha = 1;
  }
  // backdrop silhouettes — LOW rooflines only: nothing back here may ever
  // compete with (or be miscounted as) the child's towers
  const hy = L.horizonY;
  const ss = clamp(H / 700, 0.9, 1.3);
  const bs = [[0.06, 58 * ss, 46], [0.18, 92 * ss, 58], [0.55, 72 * ss, 52], [0.78, 106 * ss, 64], [0.94, 64 * ss, 42]];
  ctx.fillStyle = mixC(P.plum, P.nightPlum, np);
  for (const [fx, bh, bw] of bs) ctx.fillRect(W * fx - bw / 2, hy - bh, bw, bh);
  ctx.fillStyle = np > 0.45 ? P.glow : P.plumD;
  ctx.globalAlpha = np > 0.45 ? 0.5 + 0.5 * np : 1;
  for (const [fx, bh, bw] of bs)
    for (let wy = hy - bh + 10; wy < hy - 8; wy += 16)
      for (let wx = W * fx - bw / 2 + 8; wx < W * fx + bw / 2 - 8; wx += 15)
        ctx.fillRect(wx, wy, 5, 6);
  ctx.globalAlpha = 1;
  // THE CHILD'S CITY — every finished ORDER stands here as a whole lot
  for (const b of city) {
    const pop = clamp((gt - (b.bornAt || 0)) / 0.4, 0, 1);
    drawLot(ctx, b, W * b.fx, hy, cityScale(b) * (0.7 + 0.3 * easeOutCubic(pop)), { np, plaque: true });
  }
  // ground
  ctx.fillStyle = mixC(P.teal, P.nightGround, np); ctx.fillRect(0, hy, W, H - hy);
  ctx.fillStyle = mixC(P.mint, P.tealD, np); ctx.fillRect(0, hy, W, 5);
  ctx.fillStyle = mixC(P.tealD, "#14201F", np); ctx.fillRect(0, L.groundY + 26, W, H - L.groundY - 26);
}
function cloud(x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 34 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 26 * s, y + 4 * s, 24 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 26 * s, y + 5 * s, 21 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

/* =====================================================================
   THE FINISHED-TOWER ROW — the hundreds, standing side by side.
   Screen space (never zoomed away by the camera). Count them = the digit.
   ===================================================================== */
function drawRow() {
  const n = S.hundreds;
  const flyingTower = flight && flight.kind === "tower";
  const berthWanted = !night && !S.done &&
    ((crane.holds === "tower" && crane.state !== "empty") || flyingTower ||
     (topOut && !topOut.fired.rowland));
  if (n === 0 && !berthWanted) return;

  // eased sizes (the row tightens smoothly when it grows)
  const lay = rowLayout(Math.max(1, n));
  const w = rowCur.w, fh = rowCur.fh, g = lay.g, baseY = lay.baseY;

  // towerFly: the whole lot shrinks into the skyline
  let a = 1;
  ctx.save();
  if (towerFly) {
    const p = smooth(clamp((gt - towerFly.t0) / 1.1, 0, 1));
    a = 1 - smooth(clamp((p - 0.1) / 0.5, 0, 1));
    const cxRow = (L.rowX0 + L.rowX1) / 2;
    const dx = (L.W * towerFly.fx - cxRow) * p;
    const dy = (L.horizonY - baseY) * p;
    const s = lerp(1, 0.3, p);
    ctx.translate(cxRow + dx, baseY + dy);
    ctx.scale(s, s);
    ctx.translate(-cxRow, -baseY);
  }
  if (a > 0.01 && n > 0) {
    // the completed-lot pad the towers stand on
    ctx.globalAlpha = a;
    ctx.fillStyle = P.creamD;
    ctx.fillRect(L.rowX0 - 4, baseY, n * (w + g) - g + 8, 7);
    for (let i = 0; i < n; i++) {
      drawFinishedTower(ctx, L.rowX0 + i * (w + g) + w / 2, baseY, w, fh,
        rowBorn[i], { alpha: 1, shade: i % 2 === 1 });
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // the next berth: a dashed outline where the next tower will stand
  if (berthWanted && !towerFly) {
    const layN = rowLayout(n + 1);
    const bx = rowSlotX(n, layN);
    const bh = 10 * layN.fh + Math.max(3, layN.w * 0.18);
    ctx.strokeStyle = P.mustard;
    ctx.globalAlpha = 0.4 + 0.3 * Math.sin(gt * 5);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 6]);
    ctx.strokeRect(bx - layN.w / 2, layN.baseY - bh, layN.w, bh);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
}

/* the top-out fly ghost: the stylized finished tower crossfades in while the
   real assembly shrinks — same tower, changing scale, landing in the row */
function drawRowGhost() {
  if (!topOut || !topOut.fired.fly || topOut.fired.rowland) return;
  const e = (gt - topOut.t0) * 1000;
  const p = smooth(clamp((e - T.flyStart) / (T.rowLand - T.flyStart), 0, 1));
  if (p <= 0) return;
  const lay = rowLayout(S.hundreds + 1);
  const slotX = rowSlotX(S.hundreds, lay);
  const sx0 = wx2s(L.towerX), sy0 = wy2s(L.groundY);
  const x = lerp(sx0, slotX, p);
  const y = lerp(sy0, lay.baseY, p);
  const w = lerp(L.towerW * camS, lay.w, p);
  const fh = lerp(L.floorH * camS, lay.fh, p);
  drawFinishedTower(ctx, x, y, w, fh, -9, { alpha: smooth(clamp((p - 0.12) / 0.5, 0, 1)) });
}

/* next-order: the whole finished LOT shrinks into its skyline slot */
function drawFlyingLot() {
  if (!towerFly) return;
  const p = smooth(clamp((gt - towerFly.t0) / 1.1, 0, 1));
  const silhA = smooth(clamp((p - 0.35) / 0.5, 0, 1));
  if (silhA <= 0.01) return;
  drawLot(ctx, towerFly.comp, lerp(L.towerX, L.W * towerFly.fx, p),
    lerp(L.groundY, L.horizonY, p),
    lerp(0.8, cityScale(towerFly.comp), p), { np: nightP, alpha: silhA, plaque: true });
}

function drawTruck() {
  if (night) return;
  const drive = truckDrive ? clamp((gt - truckDrive.t0) / 0.7, 0, 1) : 1;
  if (drive >= 1) truckDrive = null;
  // the truck rolls in from the RIGHT (the row owns the left of the lot)
  const x = lerp(L.W + 180, L.W + 46, easeOutCubic(drive));
  const y = L.groundY + 12;
  const rb = crane.cratePopT0 ? Math.max(0, 1 - (gt - crane.cratePopT0) / 0.3) : 0;
  const squish = 1 - 0.12 * Math.sin(rb * Math.PI);
  ctx.save();
  ctx.translate(x - 52, y);
  ctx.scale(-1, squish);
  ctx.fillStyle = P.tealD; ctx.fillRect(-52, -26, 104, 22);
  ctx.fillStyle = P.teal; ctx.fillRect(-52, -30, 76, 22);
  ctx.fillStyle = P.mint; ctx.fillRect(-52, -14, 104, 5);
  ctx.fillStyle = P.teal; ctx.fillRect(28, -44, 26, 38);
  ctx.fillStyle = P.mint; ctx.fillRect(32, -40, 14, 12);
  if (crane.holds === "tower" && crane.state !== "empty") {
    // FLATBED mode: long flat bed — the pre-built tower rides in whole
    ctx.fillStyle = P.mustardD; ctx.fillRect(-52, -34, 76, 6);
  } else {
    wrect(-46, -46, 20, 17, 1, P.clay);
    wrect(-24, -46, 20, 17, 2, P.clayL);
    wrect(-35, -62, 20, 17, 3, P.clay);
  }
  ctx.fillStyle = P.ink;
  ctx.beginPath(); ctx.arc(-30, -2, 9, 0, Math.PI * 2); ctx.arc(34, -2, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.cream;
  ctx.beginPath(); ctx.arc(-30, -2, 3.5, 0, Math.PI * 2); ctx.arc(34, -2, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function towerSquash() {
  if (squashT > 1.2) return 1;
  return 1 - 0.08 * Math.exp(-5 * squashT) * Math.cos(14 * squashT);
}

/* =====================================================================
   THE WORKING TOWER — girder level (zero tens) + sealed floors + open floor
   ===================================================================== */
function drawTower() {
  let realA = 1, cx = L.towerX, baseY = L.groundY, sc = 1;
  if (towerFly) {
    // the working part of the lot fades toward its skyline slot with the row
    const p = smooth(clamp((gt - towerFly.t0) / 1.1, 0, 1));
    sc = lerp(1, 0.3, p);
    cx = lerp(L.towerX, L.towerX + (L.W * towerFly.fx - L.towerX) / Math.max(0.2, camS), p);
    baseY = lerp(L.groundY, L.groundY - (L.groundY - L.horizonY) / Math.max(0.2, camS), p);
    realA = 1 - smooth(clamp((p - 0.15) / 0.5, 0, 1));
    if (realA <= 0.02) return;
  }
  const sq = towerSquash();
  ctx.save();
  ctx.globalAlpha = realA;
  ctx.translate(cx, baseY);
  ctx.scale(sc, sc);
  ctx.translate(-L.towerX, -L.groundY);
  ctx.translate(0, L.groundY); ctx.scale(1, sq); ctx.translate(0, -L.groundY);

  // foundation pad — pops fresh when a topped-out tower leaves for the row
  let padS = 1;
  if (topOut && topOut.fired.fly) {
    padS = topOut.foundAt ? clamp((gt - topOut.foundAt) / 0.3, 0, 1) : 0;
  }
  if (padS > 0.01) {
    ctx.save();
    ctx.translate(L.towerX, L.groundY + 5);
    ctx.scale(1, 0.4 + 0.6 * easeOutCubic(padS));
    ctx.fillStyle = P.creamD;
    ctx.fillRect(-L.towerW / 2 - 12, -5, L.towerW + 24, 10);
    ctx.restore();
  }

  // the zero level (girder) sits on the foundation, holding the TENS place open
  if (S.girder) drawGirderFloor(L.groundY - L.floorH);

  // sealed floors — and during a top-out, the roof + fly-away transform
  const floorsBase = L.groundY - (S.girder ? L.floorH : 0);
  if (sealedFloors.length > 0 || (topOut && !topOut.fired.rowland)) {
    ctx.save();
    let asmA = 1;
    if (topOut) {
      const e = (gt - topOut.t0) * 1000;
      if (!topOut.landed) {
        // pre-roof shiver — something big is about to happen
        ctx.translate(Math.sin(gt * 55) * 1.6, 0);
      }
      if (topOut.fired.fly) {
        const p = smooth(clamp((e - T.flyStart) / (T.rowLand - T.flyStart), 0, 1));
        const lay = rowLayout(S.hundreds + 1);
        const slotWX = L.towerX + (rowSlotX(S.hundreds, lay) - L.towerX) / Math.max(0.2, camS);
        const s = lerp(1, 0.3, p);
        ctx.translate(L.towerX + (slotWX - L.towerX) * p, L.groundY);
        ctx.scale(s, s);
        ctx.translate(-L.towerX, -L.groundY);
        asmA = Math.pow(1 - p, 1.3);
      }
    }
    if (asmA > 0.02) {
      ctx.globalAlpha *= asmA;
      for (let f = 0; f < sealedFloors.length; f++) drawSealedFloor(f, floorsBase);
      if (topOut && !topOut.fired.rowland) drawRoofPiece();
      if (topOut && topOut.landed && !topOut.fired.fly) drawTopOutRibbon();
    }
    ctx.restore();
  }

  // open floor scaffold + loose crates
  if ((!S.done || S.loose > 0) && !topOut && !towerFly) drawOpenFloor();

  ctx.restore();
  ctx.globalAlpha = 1;

  // roof flag when done (order complete, tower stays open on top)
  if (S.done && !towerFly) {
    const rows = S.loose > 5 ? 2 : S.loose > 0 ? 1 : 0;
    const fx = L.towerX + L.towerW / 2 - 14;
    const ty = stackTopY() - rows * L.cellH;
    ctx.fillStyle = P.ink; ctx.fillRect(fx - 1.5, ty - 34, 3, 34);
    ctx.fillStyle = P.clay;
    ctx.beginPath();
    ctx.moveTo(fx + 1.5, ty - 33);
    ctx.lineTo(fx + 30 + Math.sin(gt * 5) * 3, ty - 26);
    ctx.lineTo(fx + 1.5, ty - 19);
    ctx.fill();
  }
}

/* the roof piece — falls, LANDS (boom), rides the tower to the row */
function drawRoofPiece() {
  const y = roofY();
  const w = L.towerW + 16;
  ctx.save();
  ctx.translate(L.towerX, y);
  // parapet slab
  ctx.fillStyle = P.cream;
  ctx.fillRect(-w / 2, -10, w, 10);
  ctx.fillStyle = P.creamD;
  ctx.fillRect(-w / 2, -3, w, 3);
  // roof box + water tank silhouette
  ctx.fillStyle = P.clay;
  ctx.fillRect(-w * 0.3, -24, w * 0.24, 14);
  ctx.fillStyle = P.clayD;
  ctx.fillRect(-w * 0.3 + w * 0.24 - 4, -24, 4, 14);
  ctx.fillStyle = P.teal;
  ctx.fillRect(w * 0.08, -22, w * 0.13, 12);
  // pennant
  ctx.fillStyle = P.ink; ctx.fillRect(w * 0.3, -36, 2.5, 26);
  ctx.fillStyle = P.mustard;
  ctx.beginPath();
  ctx.moveTo(w * 0.3 + 2.5, -36);
  ctx.lineTo(w * 0.3 + 2.5 + 22 + Math.sin(gt * 5) * 3, -30);
  ctx.lineTo(w * 0.3 + 2.5, -24);
  ctx.fill();
  ctx.restore();
}

/* the "100 ROOMS!" ribbon unfurls across the freshly topped-out tower */
function drawTopOutRibbon() {
  const e = (gt - topOut.t0) * 1000;
  const p = smooth(clamp((e - T.ribbon) / 320, 0, 1));
  if (p <= 0.01) return;
  const y = stackTopY() + 10 * L.floorH * 0.38;
  const w = (L.towerW + 34) * p, h2 = 34;
  ctx.save();
  ctx.translate(L.towerX, y);
  ctx.rotate(-0.05);
  ctx.fillStyle = P.mustard;
  ctx.fillRect(-w / 2, -h2 / 2, w, h2);
  ctx.fillStyle = P.mustardD;
  ctx.fillRect(-w / 2, h2 / 2 - 4, w, 4);
  if (p > 0.6) {
    ctx.fillStyle = P.ink;
    ctx.font = "800 19px 'Arial Rounded MT Bold', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("100 ROOMS!", 0, -1);
  }
  ctx.restore();
}

/* ---------------- the ZERO LEVEL — dark girders, "0 FLOORS" sign ----- */
function drawGirderFrame(w, h, signW, signText, swing, seated) {
  // dark hollow recess
  ctx.fillStyle = "rgba(23,16,38," + (seated ? 0.55 : 0.35) + ")";
  ctx.fillRect(-w / 2, -h / 2, w, h);
  // beams + posts
  ctx.fillStyle = P.ink;
  ctx.fillRect(-w / 2, -h / 2, w, 5);
  ctx.fillRect(-w / 2, h / 2 - 5, w, 5);
  ctx.fillRect(-w / 2, -h / 2, 5, h);
  ctx.fillRect(w / 2 - 5, -h / 2, 5, h);
  ctx.fillRect(-2.5, -h / 2, 5, h);
  // X braces
  ctx.strokeStyle = P.ink; ctx.lineWidth = 3.5; ctx.globalAlpha = 0.75; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 4, -h / 2 + 5); ctx.lineTo(-4, h / 2 - 5);
  ctx.moveTo(-4, -h / 2 + 5); ctx.lineTo(-w / 2 + 4, h / 2 - 5);
  ctx.moveTo(4, -h / 2 + 5); ctx.lineTo(w / 2 - 4, h / 2 - 5);
  ctx.moveTo(w / 2 - 4, -h / 2 + 5); ctx.lineTo(4, h / 2 - 5);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // rivets
  ctx.fillStyle = P.mustardD;
  [-w / 2 + 2.5, -0, w / 2 - 2.5].forEach(px => {
    ctx.fillRect(px - 1.5, -h / 2 + 1, 3, 3);
    ctx.fillRect(px - 1.5, h / 2 - 4, 3, 3);
  });
  // the swinging sign, hung from the top beam
  ctx.save();
  ctx.translate(0, -h / 2 + 5);
  ctx.rotate(swing);
  ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-signW * 0.36, 0); ctx.lineTo(-signW * 0.36, 8);
  ctx.moveTo(signW * 0.36, 0); ctx.lineTo(signW * 0.36, 8);
  ctx.stroke();
  const sh = Math.max(22, h * 0.42);
  ctx.fillStyle = P.cream; ctx.fillRect(-signW / 2, 8, signW, sh);
  ctx.fillStyle = P.creamD; ctx.fillRect(-signW / 2, 8 + sh - 3, signW, 3);
  ctx.fillStyle = P.teal;
  ctx.font = "800 " + Math.round(sh * (signText.length > 4 ? 0.4 : 0.55)) + "px 'Arial Rounded MT Bold', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(signText, 0, 8 + sh / 2 + 1);
  ctx.restore();
}
function drawGirderFloor(yTop) {
  const age = gt - girderBorn;
  const amp = 0.3 * Math.exp(-age * 0.9) + 0.045;   // sign swings hard, settles to a sway
  const swing = Math.sin(gt * 2.6) * amp;
  ctx.save();
  const born = clamp(age / 0.35, 0, 1);
  if (born < 1) {   // seat spring
    const s = 1 + 0.16 * (1 - born) * Math.cos(born * 9);
    ctx.translate(0, yTop + L.floorH);
    ctx.scale(1, s);
    ctx.translate(0, -(yTop + L.floorH));
  }
  ctx.translate(L.towerX, yTop + L.floorH / 2);
  drawGirderFrame(L.towerW + 8, L.floorH, Math.min(150, L.towerW * 0.82), "0 FLOORS", swing, true);
  ctx.restore();
}

function drawSealedFloor(f, floorsBase) {
  const fl = sealedFloors[f];
  const base = floorsBase === undefined ? L.groundY : floorsBase;
  const yTop = base - (f + 1) * L.floorH;
  const x0 = L.towerX - L.towerW / 2;
  const born = clamp((gt - fl.bornAt) / 0.35, 0, 1);
  if (born <= 0) return;
  ctx.save();
  if (born < 1) {
    const s = 1 + 0.18 * (1 - born) * Math.cos(born * 9);
    ctx.translate(0, yTop + L.floorH);
    ctx.scale(1, s);
    ctx.translate(0, -(yTop + L.floorH));
  }
  ctx.fillStyle = P.clay;
  ctx.fillRect(x0, yTop + L.slabH, L.towerW, L.floorH - L.slabH);
  ctx.fillStyle = P.clayD;
  ctx.fillRect(x0 + L.towerW - 9, yTop + L.slabH, 9, L.floorH - L.slabH);
  const ov = f % 2 ? 3 : -2;
  wrect(x0 - 6 + ov, yTop, L.towerW + 12, L.slabH, f * 5 + 2, P.cream);
  ctx.fillStyle = P.creamD;
  ctx.fillRect(x0 - 6 + ov, yTop + L.slabH - 2, L.towerW + 12, 2);
  // windows — after the top-out roof lands, every window flashes in a wave
  const flashing = topOut && topOut.landed && !topOut.fired.rowland;
  const glowPulse = S.done ? 0.5 + 0.5 * Math.sin(gt * 6 + f) : 1;
  for (let i = 0; i < 10; i++) {
    const row = i < 5 ? 0 : 1, col = i % 5;
    const wx = x0 + col * L.cellW + L.cellW / 2;
    const wy = yTop + L.floorH - L.cellH * (row + 0.5);
    const ww = L.cellW * 0.52, wh = L.cellH * 0.56;
    ctx.fillStyle = P.mint;
    ctx.fillRect(wx - ww / 2 - 2.5, wy - wh / 2 - 2.5, ww + 5, wh + 5);
    ctx.fillStyle = P.glow;
    ctx.globalAlpha = 0.78 + 0.22 * glowPulse;
    ctx.fillRect(wx - ww / 2, wy - wh / 2, ww, wh);
    ctx.globalAlpha = 1;
    if (flashing && Math.sin(gt * 14 - f * 1.1 - col * 0.3) > 0.45) {
      ctx.fillStyle = P.white;
      ctx.fillRect(wx - ww / 2, wy - wh / 2, ww, wh);
    }
    const ten = fl.tenants.find(t => t.slot === i);
    if (ten && gt >= ten.popAt && !topOut) drawTenant(wx, wy + wh * 0.12, ten, wh * 1.35);
  }
  if (born > 0.4 && !topOut) {
    const pb = clamp((gt - fl.bornAt - 0.14) / 0.3, 0, 1);
    ctx.save();
    ctx.translate(x0 - 15, yTop + L.floorH / 2);
    ctx.scale(0.6 + 0.4 * easeOutCubic(pb), 0.6 + 0.4 * easeOutCubic(pb));
    ctx.rotate(-0.06);
    ctx.fillStyle = P.cream;
    ctx.fillRect(-13, -12, 26, 24);
    ctx.fillStyle = P.creamD; ctx.fillRect(-13, 10, 26, 3);
    ctx.fillStyle = P.teal;
    ctx.font = "bold 15px 'Arial Rounded MT Bold', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(f + 1), 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function drawTenant(x, y, ten, wh) {
  const age = gt - ten.popAt;
  const pop = clamp(age / 0.22, 0, 1);
  const s = (0.7 + 0.3 * easeOutCubic(pop)) * (wh / 22);
  ctx.save();
  ctx.translate(x, y + (1 - pop) * 6);
  ctx.scale(s, s);
  const cols = [P.cream, P.mint, P.mustard];
  ctx.fillStyle = cols[ten.seed % 3];
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.ink;
  ctx.beginPath(); ctx.arc(-3, -1.5, 1.3, 0, Math.PI * 2); ctx.arc(3, -1.5, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = P.ink; ctx.lineWidth = 1.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, 1.2, 3, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  const amp = age < 1.4 ? 0.7 : 0.18;
  const arm = Math.sin(gt * 7 + ten.seed) * amp;
  ctx.beginPath(); ctx.moveTo(6, 3); ctx.lineTo(11, -2 - arm * 6); ctx.stroke();
  ctx.restore();
}

function drawOpenFloor() {
  const topY = stackTopY();
  const x0 = L.towerX - L.towerW / 2;
  const e = regroup && regroup.fired.ding ? -1
    : (regroup && !regroup.bundle ? (gt - regroup.t0) * 1000 : -1);

  if (girderNeeded()) {
    // the tens level is MISSING: a dark ghost gap, no sockets — rooms can't
    // seat here until the girder level arrives to hold the place open
    ctx.fillStyle = "rgba(23,16,38,0.16)";
    ctx.fillRect(x0, topY - L.floorH, L.towerW, L.floorH);
    ctx.strokeStyle = P.ink;
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(gt * 3);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([9, 7]);
    ctx.strokeRect(x0 + 2, topY - L.floorH + 2, L.towerW - 4, L.floorH - 4);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    return;
  }

  if (!S.done) {
    ctx.fillStyle = P.ink;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(x0 - 4, topY - L.floorH - 4, 4, L.floorH + 4);
    ctx.fillRect(x0 + L.towerW, topY - L.floorH - 4, 4, L.floorH + 4);
    ctx.fillRect(x0 - 4, topY - L.floorH - 4, L.towerW + 8, 4);
    ctx.globalAlpha = 1;
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = P.ink;
    for (let i = S.loose + (regroup && regroup.bundle ? 10 : 0); i < 10; i++) {
      const sp = slotPos(i, topY);
      ctx.fillRect(sp.x - L.cellW / 2 + 6, sp.y - L.cellH / 2 + 5, L.cellW - 12, L.cellH - 10);
    }
    ctx.globalAlpha = 1;
    if (!regroup && S.loose < 10 && crane.holds === "crate" && !(flight && flight.kind !== "crate")) {
      const sp = slotPos(S.loose, topY);
      ctx.strokeStyle = P.mustard;
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(gt * 6);
      ctx.lineWidth = 3;
      ctx.strokeRect(sp.x - L.cellW / 2 + 4, sp.y - L.cellH / 2 + 3, L.cellW - 8, L.cellH - 6);
      ctx.globalAlpha = 1;
    }
  }

  if (regroup && regroup.bundle && !regroup.fired.ding) {
    drawBundleOnFloor(topY);
    return;
  }

  const gatherP = e >= J.gatherStart ? clamp((e - J.gatherStart) / (J.chunk1 - J.gatherStart), 0, 1) : 0;
  for (const c of crates) {
    const sp = slotPos(c.slot, topY);
    const row = c.slot < 5 ? 0 : 1;
    let wx = c.wonkX, wy = c.wonkY, wr = c.wonkR;
    let cx = sp.x, cy = sp.y;
    let cw = L.cellW - 5, ch = L.cellH - 4;
    let rowTight = false;
    if (e >= 0) {
      rowTight = (row === 0 && e >= J.chunk1) || (row === 1 && e >= J.chunk2);
      if (rowTight) {
        wx = wy = wr = 0;
        cw = L.cellW + 0.6; ch = L.cellH + 0.5;
      } else {
        const tighten = gatherP * 0.6;
        wx *= (1 - tighten); wy *= (1 - tighten); wr *= (1 - tighten);
        cx = lerp(cx, L.towerX + (cx - L.towerX) * 0.82, gatherP);
        cy -= 7 * gatherP;
        if (gatherP > 0) {
          cx += Math.sin(gt * 60 + c.slot * 3) * 2.2 * gatherP;
          cy += Math.cos(gt * 55 + c.slot * 7) * 1.6 * gatherP;
        }
      }
    }
    const la = gt - c.landAt;
    let sqx = 1, sqy = 1, rot = wr;
    if (la < 0.24) {
      const k = Math.sin(clamp(la / 0.24, 0, 1) * Math.PI);
      sqy = 1 - 0.26 * k; sqx = 1 + 0.2 * k;
    }
    if (c.wobble > 0.05 && la < 0.85 && !rowTight) {
      rot += c.wobble * 0.4 * Math.exp(-4.5 * la) * Math.sin(la * 26);
    }
    drawCrate(cx + wx, cy + wy + (1 - sqy) * L.cellH * 0.5, cw, ch, rot, sqx, sqy, true, c.slot, gatherP > 0 && e < J.ding);
  }
}

function drawBundleOnFloor(topY) {
  const e = (gt - regroup.t0) * 1000;
  const w = L.towerW, h = L.cellH * 2;
  const cx = L.towerX, cy = topY - h / 2;
  const la = (gt - regroup.t0);
  let sqy = 1, sqx = 1;
  if (la < 0.26) { const k = Math.sin(clamp(la / 0.26, 0, 1) * Math.PI); sqy = 1 - 0.2 * k; sqx = 1 + 0.14 * k; }
  ctx.save();
  ctx.translate(cx, cy + (1 - sqy) * h / 2);
  ctx.scale(sqx, sqy);
  ctx.fillStyle = P.clay; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = P.clayD; ctx.fillRect(w / 2 - 8, -h / 2, 8, h);
  ctx.fillStyle = P.mustard; ctx.fillRect(-w / 2, -4, w, 8);
  for (let i = 0; i < 10; i++) {
    const row = i < 5 ? 0 : 1, col = i % 5;
    const on = (row === 0 && e >= J.bRow1) || (row === 1 && e >= J.bRow2);
    const wx = -w / 2 + col * L.cellW + L.cellW / 2;
    const wy = h / 2 - L.cellH * (row + 0.5);
    ctx.fillStyle = on ? P.glow : P.clayD;
    ctx.fillRect(wx - (L.cellW - 16) / 2, wy - (L.cellH - 12) / 2, L.cellW - 16, L.cellH - 12);
  }
  ctx.fillStyle = P.cream;
  ctx.font = "bold " + Math.round(h * 0.5) + "px 'Arial Rounded MT Bold', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (e < J.bRow1) ctx.fillText("10", 0, 0);
  ctx.restore();
}

function drawCrate(x, y, w, h, rot, sqx, sqy, lit, seed, hot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  ctx.scale(sqx || 1, sqy || 1);
  ctx.fillStyle = P.clay;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = P.clayD;
  ctx.fillRect(w / 2 - 5, -h / 2, 5, h);
  ctx.fillStyle = P.clayL;
  ctx.fillRect(-w / 2, -h / 2, w, 3);
  const ww = w * 0.52, wh = h * 0.5;
  ctx.fillStyle = P.mint;
  ctx.fillRect(-ww / 2 - 2, -wh / 2 - 2, ww + 4, wh + 4);
  ctx.fillStyle = lit ? P.glow : P.tealD;
  ctx.fillRect(-ww / 2, -wh / 2, ww, wh);
  if (hot && Math.sin(gt * 30 + (seed || 0) * 2.1) > 0.72) {
    ctx.fillStyle = P.white;
    ctx.fillRect(-ww / 4, -wh / 4, ww / 2, wh / 2);
  }
  ctx.restore();
}

/* ---------------- the strip-of-ten bundle: a visibly strapped 2x5 --------- */
function drawBundleFace(w, h) {
  ctx.fillStyle = P.clay; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = P.clayD; ctx.fillRect(w / 2 - Math.max(5, w * 0.03), -h / 2, Math.max(5, w * 0.03), h);
  // the ten crates are countable even while carried: 2x5 dark windows
  const cw = w / 5;
  ctx.fillStyle = P.tealD;
  for (let i = 0; i < 10; i++) {
    const row = i < 5 ? 0 : 1, col = i % 5;
    const wx = -w / 2 + col * cw + cw / 2;
    const wy = h / 2 - (h / 2) * (row + 0.5);
    ctx.fillRect(wx - cw * 0.3, wy - h * 0.14, cw * 0.6, h * 0.28);
  }
  // strap, labeled with its arithmetic
  ctx.fillStyle = P.mustard; ctx.fillRect(-w / 2, -h * 0.1, w, h * 0.2);
  ctx.fillStyle = P.cream;
  ctx.font = "800 " + Math.round(h * 0.42) + "px 'Arial Rounded MT Bold', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("10", 0, 0);
}

function drawCrane() {
  const by = L.beamY;
  // beam spans the whole (camera-zoomed) view
  const xL = L.towerX - L.W / camS, xR = L.towerX + L.W / camS;
  ctx.fillStyle = P.mustard; ctx.fillRect(xL, by, xR - xL, 11);
  ctx.fillStyle = P.mustardD; ctx.fillRect(xL, by + 8, xR - xL, 3);
  ctx.fillStyle = P.ink;
  for (let x = xL + 10; x < xR; x += 26) ctx.fillRect(x, by + 3, 4, 4);

  const tx = trolleyX();
  ctx.fillStyle = P.teal; ctx.fillRect(tx - 20, by - 4, 40, 20);
  ctx.fillStyle = P.tealD; ctx.fillRect(tx - 20, by + 11, 40, 5);
  ctx.fillStyle = P.ink;
  ctx.beginPath(); ctx.arc(tx - 11, by - 3, 5, 0, Math.PI * 2); ctx.arc(tx + 11, by - 3, 5, 0, Math.PI * 2); ctx.fill();

  const pay = crane.state === "payout" ? 14 * clamp((gt - crane.payT0) / (J.payout / 1000), 0, 1) : 0;
  const hookY = by + 16 + L.cableLen + pay - 12;
  ctx.strokeStyle = P.ink; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(tx, by + 14); ctx.lineTo(tx, hookY); ctx.stroke();
  const clawOpen = clamp((gt - crane.clawT0) / 0.15, 0, 1);
  const open = crane.state === "held" ? 0 : (crane.state === "payout" ? 0 : 1 - clamp((gt - crane.clawT0 - 0.35) / 0.3, 0, 1)) * clawOpen;
  ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.strokeStyle = P.clayD;
  const spread = 7 + open * 9;
  ctx.beginPath(); ctx.moveTo(tx, hookY); ctx.lineTo(tx - spread, hookY + 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx, hookY); ctx.lineTo(tx + spread, hookY + 12); ctx.stroke();

  // two-ways: the extra floors the crane holds aside during a top-out
  if (topOut && topOut.heldN > 0 && !topOut.fired.rowland) {
    const n = topOut.heldN, fw = L.towerW * 0.42, fhh = 11;
    ctx.save();
    ctx.translate(tx, hookY + 18);
    ctx.rotate(Math.sin(gt * 2.4) * 0.05);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = P.clay; ctx.fillRect(-fw / 2, i * (fhh + 2), fw, fhh);
      ctx.fillStyle = P.cream; ctx.fillRect(-fw / 2, i * (fhh + 2), fw, 2.5);
      ctx.fillStyle = P.glow;
      for (let q = 0; q < 5; q++) ctx.fillRect(-fw / 2 + fw * (0.08 + q * 0.18), i * (fhh + 2) + 4.5, fw * 0.1, fhh * 0.45);
    }
    ctx.restore();
    return;
  }

  if (crane.state === "held" || crane.state === "payout") {
    const sway = clamp(-trolleyVX() * 0.00045, -0.16, 0.16) + Math.sin(gt * 3.1) * 0.02;
    const pop = clamp((gt - crane.cratePopT0) / 0.28, 0, 1);
    const ps = 0.5 + 0.5 * (1 + 0.25 * Math.sin(pop * Math.PI)) * easeOutCubic(pop);
    let cy;
    if (crane.holds === "tower") cy = hookY + 14;
    else if (crane.holds === "bundle") cy = hookY + 12 + L.cellH * 0.7;
    else if (crane.holds === "girder") cy = hookY + 12 + L.cellH * 0.75;
    else cy = hookY + 12 + L.cellH * 0.55;
    ctx.save();
    ctx.translate(tx, hookY + 10);
    ctx.rotate(sway);
    ctx.translate(0, cy - hookY - 10);
    ctx.scale(ps, ps);
    if (crane.holds === "bundle") drawBundleFace(L.towerW * 0.62, L.cellH * 1.5);
    else if (crane.holds === "tower") {
      // a COMPLETE pre-built tower hangs whole — 10 floors, roof, countable
      const w = Math.max(44, L.towerW * 0.42), fh = w * 0.5;
      drawFinishedTower(ctx, 0, 10 * fh + Math.max(3, w * 0.18) + 8, w, fh, -9, {});
    }
    else if (crane.holds === "girder") {
      drawGirderFrame(L.towerW * 0.62, L.floorH * 0.62, Math.min(56, L.towerW * 0.24), "0", Math.sin(gt * 3.4) * 0.1, false);
    }
    else drawCrate(0, 0, L.cellW - 5, L.cellH - 4, 0, 1, 1, false, 0, false);
    ctx.restore();
  }
}

function drawWorldFlight() {
  if (!flight || flight.scr) return;
  const f = flight;
  if (f.p < 0.3) {
    ctx.strokeStyle = P.ink; ctx.globalAlpha = 1 - f.p / 0.3; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(f.x, f.y - L.cellH); ctx.lineTo(f.x, f.y - L.cellH - 18); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (f.kind === "bundle") {
    const grow = 0.62 + 0.38 * smooth(f.p);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);
    ctx.scale(grow, grow);
    drawBundleFace(L.towerW, L.cellH * 2);
    ctx.restore();
  } else if (f.kind === "girder") {
    const grow = 0.62 + 0.38 * smooth(f.p);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);
    ctx.scale(grow, grow);
    drawGirderFrame(L.towerW + 8, L.floorH, Math.min(150, L.towerW * 0.82), "0 FLOORS", Math.sin(gt * 3.4) * 0.14, false);
    ctx.restore();
  } else {
    drawCrate(f.x, f.y, L.cellW - 5, L.cellH - 4, f.rot, 1, 1, false, 0, false);
  }
}

/* the whole-tower delivery flies in SCREEN space to its row berth */
function drawScreenFlight() {
  if (!flight || !flight.scr) return;
  const f = flight;
  const lay = rowLayout(S.hundreds + 1);
  const w = lerp(Math.max(44, L.towerW * 0.42) * camS, lay.w, smooth(f.p));
  const fh = w * 0.45;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.rot * 0.5);
  drawFinishedTower(ctx, 0, 0, w, fh, -9, {});
  ctx.restore();
}

/* the refusal: crate hovers over the missing level, sags, rises back up */
function drawRefuse() {
  if (!refuse) return;
  const r = refuse, e = (gt - r.t0) * 1000;
  let x = r.x, y = r.y, rot = 0;
  if (e < 700) {
    const k = e / 700;
    y = r.y + 7 * Math.sin(k * Math.PI * 3) + 5 * k;      // sag + wobble: it can't settle
    rot = 0.12 * Math.sin(e / 55);
  } else {
    const k = smooth(clamp((e - 700) / 700, 0, 1));
    const hx = trolleyX(), hy = heldCrateY() + L.cellH * 0.55;
    x = lerp(r.x, hx, k);
    y = lerp(r.y + 5, hy, k);
    rot = 0.12 * (1 - k) * Math.sin(e / 55);
  }
  drawCrate(x, y, L.cellW - 5, L.cellH - 4, rot, 1, 1, false, 0, false);
  // a puzzled "?" over the gap while it wobbles
  if (e < 900) {
    ctx.fillStyle = P.ink;
    ctx.globalAlpha = 0.75;
    ctx.font = "800 " + Math.round(L.cellH * 0.9) + "px 'Arial Rounded MT Bold', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("?", x + L.cellW * 0.9, y - L.cellH * 0.9);
    ctx.globalAlpha = 1;
  }
}

/* =====================================================================
   COMPARE BEAT DRAW — two LOTS, mini plates, Pib on the winning lot
   ===================================================================== */
function drawMiniPlate(n, cx, cy, dec, showH) {
  const d = digitsOf(n);
  const places = showH ? [0, 1, 2] : [1, 2];
  const cw = 36, chh = 44, gap = 5;
  const tot = places.length * cw + (places.length - 1) * gap;
  ctx.save();
  ctx.translate(cx - tot / 2, cy);
  places.forEach((pi, k) => {
    const x = k * (cw + gap);
    const isDec = pi === dec;
    ctx.fillStyle = isDec ? P.mustard : P.cream;
    ctx.fillRect(x, 0, cw, chh);
    ctx.fillStyle = isDec ? P.mustardD : P.creamD;
    ctx.fillRect(x, chh - 4, cw, 4);
    if (isDec) {
      ctx.strokeStyle = P.white;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(gt * 6);
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1.5, 1.5, cw - 3, chh - 3);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = P.ink;
    ctx.font = "800 24px 'Arial Rounded MT Bold', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(d[pi]), x + cw / 2, chh / 2 - 4);
    ctx.font = "800 8px 'Arial Rounded MT Bold', sans-serif";
    ctx.fillStyle = isDec ? P.ink : P.teal;
    ctx.fillText(["H", "T", "O"][pi], x + cw / 2, chh - 11);
  });
  ctx.restore();
}

function drawBird(x, y, flap, dir) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir || 1, 1);
  // tail
  ctx.fillStyle = P.tealD;
  ctx.beginPath(); ctx.moveTo(-9, -2); ctx.lineTo(-17, -6); ctx.lineTo(-15, 1); ctx.closePath(); ctx.fill();
  // body
  ctx.fillStyle = P.teal;
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 8.5, 0, 0, Math.PI * 2); ctx.fill();
  // belly
  ctx.fillStyle = P.mint;
  ctx.beginPath(); ctx.ellipse(2, 3, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  // wing
  ctx.save();
  ctx.translate(-2, -2);
  ctx.rotate(flap);
  ctx.fillStyle = P.tealD;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-11, -7); ctx.lineTo(-3, 3); ctx.closePath(); ctx.fill();
  ctx.restore();
  // beak
  ctx.fillStyle = P.mustard;
  ctx.beginPath(); ctx.moveTo(10, -2.5); ctx.lineTo(16, -0.5); ctx.lineTo(10, 1.5); ctx.closePath(); ctx.fill();
  // eye
  ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(6, -3, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(6.6, -3, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function lotTopH(comp) {
  const d = lotDims(comp);
  return comp.h > 0 ? 10 * LOT_U.fh + LOT_U.roofH : Math.max(10, d.lotH);
}
function drawCompare() {
  const c = compare;
  const p = smooth(clamp((gt - c.t0) / 0.8, 0, 1));
  const baseY = L.groundY + (1 - p) * 340;
  const maxH = L.groundY - (L.sat + 215);
  const dA = lotDims(c.a), dB = lotDims(c.b);
  const sc = Math.min(
    (L.W * 0.44) / Math.max(dA.w, dB.w),
    maxH / (10 * LOT_U.fh + LOT_U.roofH + 44),
    1.7
  );
  const ax = L.W * 0.27, bx = L.W * 0.73;
  const showH = c.a.n >= 100 || c.b.n >= 100;
  let wobA = 0, wobB = 0;
  if (gt - c.wrongAt < 0.8) {
    const wa = gt - c.wrongAt;
    const w = 0.07 * Math.sin(wa * 26) * Math.exp(-3.5 * wa);
    if (c.wrongPick === 0) wobA = w; else wobB = w;
  }
  const answered = c.phase === "won";
  drawLot(ctx, c.a, ax, baseY, sc, { wobble: wobA, plaque: answered });
  drawLot(ctx, c.b, bx, baseY, sc, { wobble: wobB, plaque: answered });
  // mini plates sit where the big plate lives
  const py = L.groundY + 34;
  const showDec = (c.wrongAt > 0 || c.phase === "won") ? c.dec : -1;
  drawMiniPlate(c.a.n, ax, py, showDec, showH);
  drawMiniPlate(c.b.n, bx, py, showDec, showH);
  // the teaching line: compare tower counts first
  if ((c.phase === "ask" || c.phase === "won") && c.capLine) {
    ctx.font = "800 15px 'Arial Rounded MT Bold', sans-serif";
    const tw = ctx.measureText(c.capLine).width;
    const cy2 = L.sat + 152;
    ctx.fillStyle = P.cream;
    ctx.fillRect(L.W / 2 - tw / 2 - 14, cy2 - 16, tw + 28, 32);
    ctx.fillStyle = P.creamD;
    ctx.fillRect(L.W / 2 - tw / 2 - 14, cy2 + 13, tw + 28, 3);
    ctx.fillStyle = P.teal;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(c.capLine, L.W / 2, cy2);
  }
  // Pib lands on the winning lot's leftmost roof (never on the plaque)
  const birdStart = c.t0 + 1.1;
  if (gt >= birdStart) {
    const win = c.more === 0 ? c.a : c.b;
    const dW = lotDims(win);
    const tx2 = (c.more === 0 ? ax : bx) + (-(dW.w / 2) + LOT_U.w / 2) * sc;
    const roofY2 = baseY - lotTopH(win) * sc - 14;
    const bp = clamp((gt - birdStart) / 1.1, 0, 1);
    const bx0 = -30, by0 = L.sat + 150;
    const mx = lerp(bx0, tx2, bp);
    const my = lerp(by0, roofY2, bp) - Math.sin(bp * Math.PI) * 70;
    const flap = bp < 1 ? Math.sin(gt * 26) * 0.9 : Math.sin(gt * 2.4) * 0.12;
    const bob = bp >= 1 ? Math.abs(Math.sin(gt * 3)) * -3 : 0;
    drawBird(mx, my + bob, flap, 1);
  }
  // won: crown the pick
  if (c.phase === "won") {
    const win = c.more === 0 ? c.a : c.b;
    const tx2 = c.more === 0 ? ax : bx;
    const roofY2 = baseY - lotTopH(win) * sc;
    const k = clamp((gt - c.pickAt) / 0.3, 0, 1);
    ctx.save();
    ctx.translate(tx2, roofY2 - 64 - 10 * easeOutCubic(k));
    ctx.scale(easeOutCubic(k), easeOutCubic(k));
    ctx.fillStyle = P.glow;
    ctx.beginPath();
    ctx.moveTo(-16, 8); ctx.lineTo(-16, -6); ctx.lineTo(-8, 2); ctx.lineTo(0, -10);
    ctx.lineTo(8, 2); ctx.lineTo(16, -6); ctx.lineTo(16, 8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

/* =====================================================================
   NIGHT FINALE DRAW — expanded form writes itself in fireworks
   ===================================================================== */
function drawNightText() {
  const n = night;
  if (!n || !n.terms.length) return;
  const fs = Math.min(46, L.W * 0.105);
  ctx.font = "800 " + fs + "px 'Arial Rounded MT Bold', sans-serif";
  const segs = [];
  n.terms.forEach((t, k) => {
    if (k > 0) segs.push({ t: " + ", c: P.mint, at: t.at });
    segs.push({ t: String(n.termVals[t.i]), c: P.glow, at: t.at });
  });
  if (n.eqAt) segs.push({ t: " = " + n.n, c: P.white, at: n.eqAt });
  let totW = 0;
  for (const s of segs) { s.w = ctx.measureText(s.t).width; totW += s.w; }
  let x = L.W / 2 - totW / 2;
  const y = L.sat + 190;
  const padX = 18, padY = 14;
  ctx.fillStyle = "rgba(18, 15, 36, 0.82)";
  ctx.beginPath();
  ctx.roundRect(L.W / 2 - totW / 2 - padX, y - fs / 2 - padY, totW + padX * 2, fs + padY * 2, 16);
  ctx.fill();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const s of segs) {
    const pop = clamp((gt - s.at) / 0.4, 0, 1);
    const sc2 = 0.3 + 0.7 * easeOutCubic(pop);
    ctx.save();
    ctx.translate(x + s.w / 2, y);
    ctx.scale(sc2, sc2);
    ctx.globalAlpha = pop;
    ctx.fillStyle = s.c;
    ctx.fillText(s.t, 0, 0);
    ctx.restore();
    x += s.w;
  }
  ctx.globalAlpha = 1;
}

function drawParticlesArr(arr) {
  for (const p of arr) {
    const a = 1 - p.t / p.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    if (p.spin !== undefined) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.t * p.spin);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    } else {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
  }
  ctx.globalAlpha = 1;
}

/* =====================================================================
   MAIN LOOP
   ===================================================================== */
let lastT = performance.now();
function frame(now) {
  let dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  const sm = Math.max(0.25, +window.slowmo || 1);
  dt = dt / sm;
  gt += dt;

  if (sched.length) {
    const due = sched.filter(s => gt >= s.at);
    sched = sched.filter(s => gt < s.at);
    for (const s of due) { try { s.fn(); } catch (e) { console.error("sched:", e); } }
  }

  // crane climbs; camera zooms so beam + open floor + plate always share the screen
  L.beamY += (craneTargetY() - L.beamY) * Math.min(1, dt * 2.2);
  const camT = (compare || night) ? 1 : camTargetS();
  camS += (camT - camS) * Math.min(1, dt * 2.6);
  nightP += ((night ? 1 : 0) - nightP) * Math.min(1, dt * 1.4);

  // the row tightens smoothly as it grows
  const layT = rowLayout(Math.max(1, S.hundreds));
  rowCur.w += (layT.w - rowCur.w) * Math.min(1, dt * 6);
  rowCur.fh += (layT.fh - rowCur.fh) * Math.min(1, dt * 6);

  const hint = $("tap-hint");
  if (hint && !hint.classList.contains("gone")) {
    hint.style.top = (wy2s(heldCrateY()) + (34 + L.cellH) * camS) + "px";
    hint.style.left = wx2s(trolleyX()) + "px";
  }

  updateFlight(dt);
  updateRegroup();
  updateTopOut();
  updateRefuse();
  updateCelebrate();
  updateNight();
  updateParticles(dt);
  shakeT += dt; squashT += dt;
  if (flash > 0) flash = Math.max(0, flash - dt * 4.5);

  // plate can never drift: derived from S every frame
  syncPlate(false);

  draw();
}

/* public API — gameplay is literally these calls */
window.startOrder = function (n) {
  n = Math.max(1, Math.min(999, Math.floor(+n || 0)));
  if (twoDigit && n >= 100) window.setTwoDigit(false);   // instructor's tap is the intent
  if (twoDigit) n = Math.min(99, n);
  if (!n) return false;
  // instructor jump into 3-digit land grants the earned shortcuts —
  // a summoned 406 must never cost 400 taps
  if (n >= 100) { firstRegroupEarned = true; firstTopOutEarned = true; }
  compare = null; night = null; towerFly = null;
  veil(false);
  $("cardwrap").classList.remove("show");
  beginOrder(n, 0);
  return true;
};
window.dropCrate = function () { return tryDrop(); };
window.state = function () {
  return { target: S.target, hundreds: S.hundreds, floors: S.floors, loose: S.loose, done: S.done, girder: S.girder };
};
window.compareBeat = function () {
  if (compare || towerFly) return false;
  if (night) { night = null; nightP = 0; $("cardwrap").classList.remove("show"); }
  startCompare(null);
  return true;
};
window.nightFinale = function () {
  if (night || towerFly) return false;
  if (compare) endCompare();
  startNight(null);
  return true;
};
window.setBuilderName = function (s) {
  builderName = String(s || "").trim().slice(0, 24);
  if ($("cardwrap").classList.contains("show")) showCard();
  return builderName;
};
window.setTwoDigit = function (b) {
  twoDigit = !!b;
  $("i-2d").checked = twoDigit;
  if (twoDigit && S.target > 99) { beginOrder(45, 0); }
  syncPlate(false);
  return twoDigit;
};
/* harness helpers */
window.__fill = function (n) {
  n = clamp(Math.floor(+n || 0), 0, 9);
  crates = [];
  for (let i = 0; i < n; i++) crates.push({
    slot: i, wonkX: (srand(i) - 0.5) * 4, wonkY: (srand(i + 5) - 0.5) * 2,
    wonkR: (srand(i + 9) - 0.5) * 0.09, landAt: -9, wobble: 0
  });
  S.loose = n;
  syncPlate(false);
};
window.__ready = function () {
  return crane.state === "held" && !flight && !regroup && !topOut && !refuse &&
    !celebrate && !towerFly && !compare && !night && !S.done;
};
window.__debug = function () {
  return {
    holds: crane.holds, craneState: crane.state, camS, beamY: L.beamY,
    mode: compare ? "compare" : night ? "night" : topOut ? "topout" : towerFly ? "fly"
      : celebrate ? "celebrate" : refuse ? "refuse" : regroup ? "regroup" : flight ? "flight" : "play",
    comparePhase: compare ? compare.phase : null,
    compareMore: compare ? compare.more : null,
    cardShown: $("cardwrap").classList.contains("show"),
    nextShown: $("next-btn").classList.contains("show"),
    earned: { regroup: firstRegroupEarned, topOut: firstTopOutEarned },
    row: S.hundreds, pending: pendingDrop,
    city: city.map(b => b.n), orderIdx
  };
};
window.__compareTap = function (side) { compareTap(side === 0 ? L.W * 0.25 : L.W * 0.75); };

/* staging helpers for harness/screenshots: build lot state instantly */
window.__stage = function (h, f, o) {
  h = clamp(Math.floor(+h || 0), 0, 9); f = clamp(Math.floor(+f || 0), 0, 14); o = clamp(Math.floor(+o || 0), 0, 9);
  crates = []; sealedFloors = []; rowBorn = [];
  S.hundreds = h; S.floors = f; S.loose = o;
  for (let i = 0; i < h; i++) rowBorn.push(-9);
  for (let i = 0; i < f; i++) sealedFloors.push({ bornAt: -9, tenants: [{ slot: (i * 3) % 10, popAt: -9, seed: i }] });
  for (let i = 0; i < o; i++) crates.push({
    slot: i, wonkX: (srand(i) - 0.5) * 4, wonkY: (srand(i + 5) - 0.5) * 2,
    wonkR: (srand(i + 9) - 0.5) * 0.09, landAt: -9, wobble: 0
  });
  const lay = rowLayout(Math.max(1, h));
  rowCur.w = lay.w; rowCur.fh = lay.fh;
  crane.holds = nextPayload();
  L.beamY = craneTargetY();
  camS = camTargetS();
  $("tap-hint").classList.add("gone");
  syncPlate(false);
};
window.__setGirder = function (b) { S.girder = !!b; S.refused = !!b; if (b) girderBorn = -9; crane.holds = nextPayload(); syncPlate(false); };
window.__forceTopOut = function () { if (S.floors >= 10 && !topOut) { startTopOut(); return true; } return false; };
window.__forceTrade = window.__forceTopOut;   // back-compat alias
window.__addCity = function (n) { const d = digitsOf(n); city.push({ n, h: d[0], f: d[1], o: d[2], fx: CITY_SLOTS[city.length % CITY_SLOTS.length], bornAt: -9 }); };

  // ======================= END PORTED TOY BODY =======================

  // ---- engine API (drives the ported body from React) ----
  soundOn = opts.sound !== false;

  function _snapshot(): TowerSnapshot {
    const cT = $("cell-tens");
    return {
      hundreds: S.hundreds, tens: S.floors, ones: S.loose, target: S.target, done: S.done,
      showHund: !twoDigit && (S.target >= 100 || S.hundreds > 0),
      hotOnes: S.loose >= 10,
      hotTens: S.floors >= 10 && !cT.classList.contains("zeroing"),
      zeroingTens: cT.classList.contains("zeroing"),
      bannerSay: String($("banner-say").textContent || ""),
      bannerNum: String($("banner-num").textContent || ""),
      bannerMode: String($("banner").className || ""),
      showNext: $("next-btn").classList.contains("show"),
      tapHintGone: $("tap-hint").classList.contains("gone"),
      mode: compare ? "compare" : night ? "night" : "build",
      awaitingPick: _awaitingPick,
      pickOptions: _pickOptions,
    };
  }

  let _raf = 0;
  function _loop(now: number) {
    try { frame(now); } catch (e) { /* keep the loop alive */ console.error("tower frame:", e); }
    if (S.done && !_won) { _won = true; try { opts.onWin && opts.onWin(); } catch (e) {} }
    _raf = requestAnimationFrame(_loop);
  }

  return {
    resize(w: number, h: number) { _W = Math.max(1, Math.round(w)); _H = Math.max(1, Math.round(h)); layout(); },
    tap(x: number, _y: number) {
      if (compare) { compareTap(x); return; }
      if (night) return;
      $("tap-hint").classList.add("gone");
      tryDrop();
    },
    tapTens() {
      if (holdTopOut && S.floors >= 10 && !topOut && !regroup && !flight && !towerFly && !compare && !night) {
        startTopOut(); if (soundOn) playSound("tick");
      }
    },
    next() { nextOrder(); },
    pick(n: number) {
      if (!_awaitingPick) return;
      _awaitingPick = false;
      _won = false; S.done = false;
      firstRegroupEarned = true; firstTopOutEarned = true;
      beginOrder(Math.max(1, Math.min(999, Math.floor(n || 0))), 0);
    },
    setConfig(cfg: TowerConfig) {
      cfg = cfg || {};
      twoDigit = !!cfg.twoDigit;
      holdTopOut = !!cfg.holdTopOut;
      if (cfg.builderName) builderName = String(cfg.builderName).slice(0, 24);
      _won = false;
      _awaitingPick = false;
      S.done = false;   // never let a prior build's win leak into this step (spurious onWin)
      compare = null; night = null; towerFly = null; nightP = 0;
      $("cardwrap").classList.remove("show");
      if (cfg.mode === "create" && Array.isArray(cfg.chooseFrom) && cfg.chooseFrom.length) {
        // pick-your-own-number capstone (mirrors Candy's create step): wait for a pick.
        _pickOptions = cfg.chooseFrom.map((x) => Math.max(1, Math.min(999, Math.floor(x)))).slice(0, 8);
        _awaitingPick = true;
        firstRegroupEarned = true; firstTopOutEarned = true;
        resetTower(); S.target = 0; syncPlate(false);
      } else if (cfg.mode === "compare") {
        // push straight into THIS engine's closure `city` (not the window.* global,
        // which the second mounted engine clobbers) so compareA/compareB never drop.
        city = [];
        const addCity = (n: number) => { const d = digitsOf(n); city.push({ n, h: d[0], f: d[1], o: d[2], fx: CITY_SLOTS[city.length % CITY_SLOTS.length], bornAt: -9 }); };
        if (cfg.compareA != null) addCity(Math.max(1, Math.min(999, Math.floor(cfg.compareA))));
        if (cfg.compareB != null) addCity(Math.max(1, Math.min(999, Math.floor(cfg.compareB))));
        // a real onDone: a correct answer reports the win to the host (unlocks the step
        // CTA) AND stops endCompare from morphing into a stray BUILD activity.
        startCompare(() => { if (!_won) { _won = true; try { opts.onWin && opts.onWin(); } catch (e) {} } });
      } else {
        let n = Math.max(1, Math.min(999, Math.floor(cfg.target || 14)));
        if (twoDigit) n = Math.min(99, n);
        // For 3-digit builds the flatbed pre-bundles units so it is never 400 taps. But
        // `earnTopOut` lets the child hand-build the FIRST tower's floors and see the real
        // 10-floors → 1-tower top-out (still bundle-delivered floors, ~13 taps).
        if (n >= 100) { firstRegroupEarned = true; if (!cfg.earnTopOut) firstTopOutEarned = true; }
        beginOrder(n, Math.max(0, Math.min(9, Math.floor(cfg.preload || 0))));
      }
    },
    start() {
      if (_raf) return;
      layout();
      lastT = (typeof performance !== "undefined" ? performance.now() : 0);
      _raf = requestAnimationFrame(_loop);
    },
    stop() { if (_raf) cancelAnimationFrame(_raf); _raf = 0; },
    snapshot() { return _snapshot(); },
    saveCard() { try { showCard(); return _cardCanvas ? _cardCanvas.toDataURL("image/png") : null; } catch (e) { return null; } },
    isWon() { return _won; },
    destroy() {
      if (_raf) cancelAnimationFrame(_raf); _raf = 0;
      // the ported toy registers these on window at load; remove them + close the audio
      // context so remounts (the rail remounts every task) don't leak listeners/contexts.
      try { ["pointerdown", "touchstart", "keydown"].forEach((ev) => window.removeEventListener(ev, ensureAudio)); } catch (e) {}
      try { if (audioCtx && audioCtx.close) audioCtx.close(); } catch (e) {}
      audioCtx = null;
    },
  };
}
