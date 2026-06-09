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
