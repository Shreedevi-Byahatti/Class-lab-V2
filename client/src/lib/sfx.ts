/**
 * Tiny Web Audio synthesizer for game SFX. Zero asset files — every sound
 * is generated with oscillators on demand. Designed so any component can
 * call `playPaintSfx()` / `playLaunchSfx()` / `playAsteroidWhoosh()` with
 * no setup; the shared AudioContext is lazily created on first call.
 *
 * Why synth instead of audio files:
 *   - No network fetch, no decoding latency — sounds fire instantly even
 *     when called inside a tight loop (like paintPart per slot).
 *   - No assets to ship, no licensing, no missing-file errors.
 *   - Tweakable in code — designers iterate by changing numbers, not
 *     re-exporting WAVs.
 *
 * Browser autoplay rules: AudioContext starts "suspended" until the first
 * user gesture. We resume on every call so the first kid-triggered sound
 * (e.g. clicking Play) unlocks audio for the rest of the session.
 */

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    return ctx;
  }
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

/** Helper — schedule a single oscillator note with attack + decay. */
function note(
  c: AudioContext,
  freq: number,
  durMs: number,
  offsetMs: number,
  type: OscillatorType = "sine",
  vol = 0.18,
): void {
  const t0 = c.currentTime + offsetMs / 1000;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + durMs / 1000);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + durMs / 1000 + 0.05);
}

/** Helper — frequency sweep over a single oscillator (whoosh / zap). */
function sweep(
  c: AudioContext,
  fromHz: number,
  toHz: number,
  durMs: number,
  offsetMs: number,
  type: OscillatorType = "sine",
  vol = 0.16,
): void {
  const t0 = c.currentTime + offsetMs / 1000;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(fromHz, t0);
  osc.frequency.exponentialRampToValueAtTime(toHz, t0 + durMs / 1000);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + durMs / 1000);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + durMs / 1000 + 0.05);
}

/** Short bright chirp — fires when an AI-painted sticker lands on a slot.
 *  Quick rising arpeggio + a sparkle on top. ~280 ms total. */
export function playPaintSfx(): void {
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 587.33, 90, 0,   "triangle", 0.14); // D5
    note(c, 880.0,  90, 80,  "triangle", 0.14); // A5
    note(c, 1174.66, 130, 160, "sine",    0.12); // D6
    note(c, 1760.0,  90, 200,  "sine",    0.07); // A6 sparkle
  } catch {
    // never let audio errors bubble — sfx is fire-and-forget
  }
}

/** Big swelling whoosh + ignition rumble — fires when Robo's rocket
 *  launches at the end of the Cockpit step. ~1.4 s total. */
export function playLaunchSfx(): void {
  const c = getCtx();
  if (!c) return;
  try {
    // Low rumble — the engine spooling up.
    sweep(c, 70, 220, 1400, 0, "sawtooth", 0.18);
    // Whoosh — high sweep down as the rocket accelerates.
    sweep(c, 2800, 320, 900, 100, "sine", 0.14);
    // Mid-range crackle for ignition.
    sweep(c, 600, 180, 700, 50, "square", 0.06);
    // Final triumphant note as the rocket clears the screen.
    note(c, 1046.5, 360, 1000, "triangle", 0.18); // C6
    note(c, 1567.98, 360, 1000, "sine",    0.10); // G6 harmonic
  } catch {
    /* silently ignore */
  }
}

/** Quick low-pitched whoosh — fires when an asteroid passes the rocket.
 *  Used cosmetically in CockpitStage. ~220 ms. */
export function playAsteroidWhoosh(): void {
  const c = getCtx();
  if (!c) return;
  try {
    sweep(c, 320, 80, 220, 0, "sawtooth", 0.09);
  } catch {
    /* ignore */
  }
}

/** Warm shop doorbell + a soft plate-clink — fires in the pizzeria RAIL when a
 *  fair order seats a guest (the Cross-Over). Cozy, not shrill. ~420 ms. */
export function playServedSfx(): void {
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 1318.51, 120, 0,   "sine", 0.10); // E6 — bell ding
    note(c, 1567.98, 150, 90,  "sine", 0.09); // G6 — ding-ding
    note(c, 2637.02, 70,  120, "sine", 0.04); // E7 — tiny clink sparkle
  } catch {
    /* ignore */
  }
}

/** A short, warm 3-note major settle — fires in the RAIL when a step is won and
 *  Nonna settles from her cheer to a happy idle. Cozy resolve, not a fanfare. */
export function playSettleJingle(): void {
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 523.25, 130, 0,   "triangle", 0.13); // C5
    note(c, 659.25, 130, 110, "triangle", 0.13); // E5
    note(c, 783.99, 240, 220, "triangle", 0.13); // G5 — resolve
    note(c, 1046.5, 220, 240, "sine",     0.06); // C6 harmonic
  } catch {
    /* ignore */
  }
}

/** A soft, quiet wood-tick — the peripheral ACK for a correct mid-puzzle action
 *  (a fair cut, a topping placed). Deliberately faint so it never competes with
 *  the child's thinking. ~90 ms. */
export function playRailTick(): void {
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 392.0, 70, 0, "triangle", 0.05); // G4 — a gentle tick
  } catch {
    /* ignore */
  }
}

/** A rising warm swell — the once-per-lesson "Tide Turn" beat when Nonna's
 *  window passes SliceBot's crowd. A hopeful upward glow, not a battle cue. */
export function playTideSwell(): void {
  const c = getCtx();
  if (!c) return;
  try {
    sweep(c, 220, 660, 900, 0, "triangle", 0.10);
    note(c, 659.25, 260, 620, "sine", 0.10);  // E5
    note(c, 987.77, 420, 760, "sine", 0.10);  // B5 — lift
    note(c, 1318.51, 480, 880, "sine", 0.07); // E6 shimmer
  } catch {
    /* ignore */
  }
}

// ── FILE-BASED puzzle SFX (warm recorded sounds from the pizza kitchen) ──────
//   Decoded once into AudioBuffers on the shared ctx, so cuts/pops fire instantly
//   and can overlap. All respect the global MUTE toggle.

const MUTE_KEY = "pizzaAudioMuted";
let muted: boolean | null = null;
export function isMuted(): boolean {
  if (muted === null) { try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch { muted = false; } }
  return muted;
}
export function setMuted(m: boolean): void {
  muted = m;
  try { localStorage.setItem(MUTE_KEY, m ? "1" : "0"); } catch { /* ignore */ }
}
export function toggleMuted(): boolean { setMuted(!isMuted()); return isMuted(); }

const buffers: Record<string, AudioBuffer | null | undefined> = {};
const SFX_BASE = "/tiny/sfx/";
const SFX_FILES: Record<string, string> = {
  slice: "sfx_slice.mp3", pop: "sfx_pop.mp3", correct: "sfx_correct.mp3",
  ding: "sfx_ding.mp3", coin: "sfx_coin.mp3",
};

function loadBuffer(key: string): void {
  const c = getCtx();
  if (!c || buffers[key] !== undefined) return;
  buffers[key] = null; // mark in-flight
  fetch(SFX_BASE + SFX_FILES[key])
    .then((r) => r.arrayBuffer())
    .then((b) => c.decodeAudioData(b))
    .then((buf) => { buffers[key] = buf; })
    .catch(() => { buffers[key] = null; });
}

/** Preload the puzzle sounds (call when a puzzle mounts) so the first play isn't silent. */
export function preloadPuzzleSfx(): void {
  for (const k of Object.keys(SFX_FILES)) loadBuffer(k);
}

function playFile(key: string, gain: number): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  const buf = buffers[key];
  if (!buf) { loadBuffer(key); return; } // not ready yet — loads for next time
  try {
    const src = c.createBufferSource(); src.buffer = buf;
    const g = c.createGain(); g.gain.value = gain;
    src.connect(g).connect(c.destination); src.start();
  } catch { /* ignore */ }
}

/** A knife slicing through the pizza — on each fair cut. */
export function playSlice(): void { playFile("slice", 0.5); }
/** A soft pop — a topping dropped onto the pizza. */
export function playPlaceTopping(): void { playFile("pop", 0.6); }
/** A bright confirming ding — a correct choice / step. */
export function playDing(): void { playFile("ding", 0.5); }
/** The happy "order complete" chime — on a solved puzzle. */
export function playOrderComplete(): void { playFile("correct", 0.6); setTimeout(() => playFile("coin", 0.5), 180); }
