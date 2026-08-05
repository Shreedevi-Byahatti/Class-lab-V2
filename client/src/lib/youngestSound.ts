/**
 * youngestSound — a tiny, self-contained Web-Audio SFX layer for the youngest
 * (experience:"youngest") tap-coding demo. Everything is SYNTHESIZED with
 * oscillators + gain envelopes, so there are ZERO audio asset files to ship or
 * load. A silent tap-coding app for 5-year-olds leaves the biggest delight
 * lever on the floor; this adds it responsibly:
 *   • the AudioContext is created lazily on the FIRST call (which always follows
 *     a user tap), satisfying the browser autoplay policy — no sound before a
 *     gesture, no console warnings;
 *   • a persistent mute toggle (localStorage) for the classroom;
 *   • gentle peak levels; short one-shots that never overlap into noise.
 * No imports, no deps, no React — just call rjSound.tap()/go()/win()/…
 */

let ctx: AudioContext | null = null;
let muted = false;
try { muted = localStorage.getItem("rj-muted") === "1"; } catch { /* SSR / privacy mode */ }

function ac(): AudioContext | null {
  if (muted) return null;
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try { ctx = new Ctor(); } catch { return null; }
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => { /* ignore */ });
  return ctx;
}

/** One enveloped oscillator note. `glideTo` sweeps the pitch over the note. */
function tone(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.14, when = 0, glideTo?: number) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, glideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0006, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

// A gentle C-major-ish run so a stack of taps sounds like a little melody rising.
const TAP_SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];

export const rjSound = {
  /** Arrow tap — pitch steps up with the program length so building reads as a rising melody. */
  tap(stepIndex = 0) { tone(TAP_SCALE[stepIndex % TAP_SCALE.length], 0.12, "triangle", 0.12); },
  /** Repeat/loop block added — a brighter double-blip. */
  loop() { tone(659, 0.1, "triangle", 0.11); tone(988, 0.14, "triangle", 0.11, 0.07); },
  /** One executed move as Robo walks (synced to the chip highlight). */
  step() { tone(300, 0.075, "sine", 0.09); },
  /** Undo — a soft downward blip. */
  undo() { tone(380, 0.14, "sine", 0.11, 0, 210); },
  /** GO pressed — a rising three-note "here we go". */
  go() { tone(392, 0.1, "square", 0.08); tone(523, 0.12, "square", 0.08, 0.08); tone(659, 0.18, "square", 0.09, 0.16); },
  /** Win — a triumphant little arpeggio + a sparkle on top. */
  win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => tone(f, 0.34, "triangle", 0.14, k * 0.1)); tone(1568, 0.5, "sine", 0.07, 0.42); },
  isMuted() { return muted; },
  setMuted(m: boolean) {
    muted = m;
    try { localStorage.setItem("rj-muted", m ? "1" : "0"); } catch { /* ignore */ }
    if (m && ctx) { try { ctx.suspend(); } catch { /* ignore */ } }
  },
};
