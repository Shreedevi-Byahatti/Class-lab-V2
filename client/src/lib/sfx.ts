/**
 * Tiny Web Audio synthesizer for game SFX. Zero asset files, every sound
 * is generated with oscillators on demand. Designed so any component can
 * call `playPaintSfx()` / `playLaunchSfx()` with no setup; the shared
 * AudioContext is lazily created on first call.
 *
 * Why synth instead of audio files:
 *   - No network fetch, no decoding latency, sounds fire instantly even
 *     when called inside a tight loop (like paintPart per slot).
 *   - No assets to ship, no licensing, no missing-file errors.
 *   - Tweakable in code, designers iterate by changing numbers, not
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

/** Helper, schedule a single oscillator note with attack + decay. */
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

/** Helper, frequency sweep over a single oscillator (whoosh / zap). */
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

/** Short bright chirp, fires when an AI-painted sticker lands on a slot.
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
    // never let audio errors bubble, sfx is fire-and-forget
  }
}

/** Big swelling whoosh + ignition rumble, fires on a rocket/launch beat.
 *  ~1.4 s total. */
export function playLaunchSfx(): void {
  const c = getCtx();
  if (!c) return;
  try {
    // Low rumble, the engine spooling up.
    sweep(c, 70, 220, 1400, 0, "sawtooth", 0.18);
    // Whoosh, high sweep down as the rocket accelerates.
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

/** Warm shop doorbell + a soft plate-clink, fires in the pizzeria RAIL when a
 *  fair order seats a guest (the Cross-Over). Cozy, not shrill. ~420 ms. */
export function playServedSfx(): void {
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 1318.51, 120, 0,   "sine", 0.10); // E6, bell ding
    note(c, 1567.98, 150, 90,  "sine", 0.09); // G6, ding-ding
    note(c, 2637.02, 70,  120, "sine", 0.04); // E7, tiny clink sparkle
  } catch {
    /* ignore */
  }
}

/** A short, warm 3-note major settle, fires in the RAIL when a step is won and
 *  Nonna settles from her cheer to a happy idle. Cozy resolve, not a fanfare. */
export function playSettleJingle(): void {
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 523.25, 130, 0,   "triangle", 0.13); // C5
    note(c, 659.25, 130, 110, "triangle", 0.13); // E5
    note(c, 783.99, 240, 220, "triangle", 0.13); // G5, resolve
    note(c, 1046.5, 220, 240, "sine",     0.06); // C6 harmonic
  } catch {
    /* ignore */
  }
}

/** A soft, quiet wood-tick, the peripheral ACK for a correct mid-puzzle action
 *  (a fair cut, a topping placed). Deliberately faint so it never competes with
 *  the child's thinking. ~90 ms. */
export function playRailTick(): void {
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 392.0, 70, 0, "triangle", 0.05); // G4, a gentle tick
  } catch {
    /* ignore */
  }
}

/** A rising warm swell, the once-per-lesson "Tide Turn" beat when Nonna's
 *  window passes SliceBot's crowd. A hopeful upward glow, not a battle cue. */
export function playTideSwell(): void {
  const c = getCtx();
  if (!c) return;
  try {
    sweep(c, 220, 660, 900, 0, "triangle", 0.10);
    note(c, 659.25, 260, 620, "sine", 0.10);  // E5
    note(c, 987.77, 420, 760, "sine", 0.10);  // B5, lift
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

const SFX_BASE = "/tiny/sfx/";
const SFX_FILES: Record<string, string> = {
  slice: "sfx_slice.mp3", pop: "sfx_pop.mp3", correct: "sfx_correct.mp3",
  ding: "sfx_ding.mp3", coin: "sfx_coin.mp3",
};
// HTMLAudioElement per sound (preloaded); we clone-and-play so sounds can overlap.
// Simpler + more reliable than Web-Audio buffers for "play a clip on a tap".
const audioEls: Record<string, HTMLAudioElement> = {};

function getEl(key: string): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  let el = audioEls[key];
  if (!el) {
    el = new Audio(SFX_BASE + SFX_FILES[key]);
    el.preload = "auto";
    audioEls[key] = el;
  }
  return el;
}

/** Preload the puzzle sounds (call when a puzzle mounts) so the first play isn't silent. */
export function preloadPuzzleSfx(): void {
  for (const k of Object.keys(SFX_FILES)) { const el = getEl(k); el?.load(); }
}

function playFile(key: string, gain: number): void {
  if (isMuted()) return;
  const base = getEl(key);
  if (!base) return;
  try {
    const el = base.cloneNode() as HTMLAudioElement;
    el.volume = Math.max(0, Math.min(1, gain));
    void el.play().catch(() => {});
  } catch { /* ignore */ }
}

/** A knife slicing through the pizza, on each fair cut. */
export function playSlice(): void { playFile("slice", 0.5); }
/** A soft pop, a topping dropped onto the pizza. */
export function playPlaceTopping(): void { playFile("pop", 0.6); }
/** A bright confirming ding, a correct choice / step. */
export function playDing(): void { playFile("ding", 0.5); }
/** The happy "order complete" chime, on a solved puzzle. */
export function playOrderComplete(): void { playFile("correct", 0.6); setTimeout(() => playFile("coin", 0.5), 180); }

/* ── Celebrations for quizzes and boards (2026-11-13): a right answer, and "all done". Synth, soft, mute-aware.
 *    Never a sound for a wrong answer: a buzzer reads as a telling-off at 6. ── */
/** A right answer: two quick rising notes and a soft shimmer (~0.3 s). */
export function playRightChime(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 880, 120, 0, "triangle", 0.12);     // A5
    note(c, 1318.5, 230, 75, "triangle", 0.12); // E6, up
    note(c, 2637, 280, 75, "sine", 0.03);       // E7 shimmer
  } catch { /* audio is a bonus */ }
}
/** A board or quiz finished: a rising four-note run that lands and rings (~0.7 s). */
export function playAllDone(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => note(c, f, k === 3 ? 420 : 150, k * 100, "triangle", 0.12)); // C5 E5 G5 C6
    note(c, 2093, 460, 300, "sine", 0.035); // C7 sparkle on the landing
  } catch { /* audio is a bonus */ }
}

/* ── Shootout (World Cup), the match soundscape. Synth-only, mute-aware. ── */

/** Referee pea-whistle: two short high square chirps. ~270 ms. */
export function playWhistleSfx(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 2350, 110, 0, "square", 0.09);
    note(c, 2100, 60, 40, "square", 0.045);
    note(c, 2350, 150, 150, "square", 0.09);
    note(c, 2100, 80, 190, "square", 0.045);
  } catch { /* fire-and-forget */ }
}

/** The boot meets the ball, a deep thump + leather click. ~100 ms. */
export function playKickThwack(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    sweep(c, 180, 55, 95, 0, "sine", 0.3);
    note(c, 1200, 30, 0, "square", 0.05);
  } catch { /* fire-and-forget */ }
}

/** Stadium ROAR on a goal, three detuned swells + a bright cheer ping. `streak`
 *  bends the whole roar UP in pitch, so goal 5 of a hot streak out-roars goal 1. */
export function playCrowdRoar(streak = 0): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  const k = 1 + Math.min(streak, 6) * 0.05; // rising with the run
  try {
    sweep(c, 190 * k, 850 * k, 700, 0, "sawtooth", 0.07);
    sweep(c, 240 * k, 980 * k, 760, 80, "sawtooth", 0.06);
    sweep(c, 160 * k, 720 * k, 820, 160, "sawtooth", 0.055);
    note(c, 1568 * k, 220, 240, "triangle", 0.05);
  } catch { /* fire-and-forget */ }
}

/** The crowd's falling "awww" on a wide miss (the keeper wasn't involved). */
export function playCrowdAww(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    sweep(c, 520, 210, 620, 0, "triangle", 0.1);
    sweep(c, 640, 260, 620, 60, "triangle", 0.065);
  } catch { /* fire-and-forget */ }
}

/** The keeper's glove-slam DENIAL, a leather snap + a low thud. Distinct from the
 *  crowd's "aww": THIS is the keeper stopping you, and it makes the save feel like
 *  the antagonist won a round, not just the crowd sighing. */
export function playKeeperSave(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 150, 90, 0, "square", 0.14); // the glove slap
    sweep(c, 320, 90, 170, 30, "sawtooth", 0.08); // the denial thud
    note(c, 88, 150, 40, "sine", 0.12); // low weight
  } catch { /* fire-and-forget */ }
}

/** WORLD CHAMPIONS, a brass-y C-E-G-C fanfare over a bass drone. ~1.6 s. */
export function playChampionsFanfare(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 130.81, 1500, 0, "triangle", 0.12);
    note(c, 523.25, 260, 0, "sawtooth", 0.1);
    note(c, 659.25, 260, 220, "sawtooth", 0.1);
    note(c, 783.99, 260, 440, "sawtooth", 0.1);
    note(c, 1046.5, 700, 660, "sawtooth", 0.12);
    note(c, 2093, 240, 900, "sine", 0.06);
    note(c, 1567.98, 500, 1000, "triangle", 0.07);
  } catch { /* fire-and-forget */ }
}

/* ── Archery ("Hawkeye: The Origin"), the rooftop range. Synth-only, mute-aware.
      The stage was silent; every peer stage uses sfx.ts. These deliver the
      "your hawk screams / the crowd roars" the story literally promises. ── */

/** Bow release + the arrow's thunk into the board. Fires on every loosed shot. ~150 ms. */
export function playArrowThwack(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    sweep(c, 900, 240, 85, 0, "triangle", 0.10); // the string's whip
    note(c, 150, 70, 55, "sine", 0.16);          // the thunk
    note(c, 320, 40, 55, "square", 0.03);        // a woody click
  } catch { /* fire-and-forget */ }
}

/** A pitch-TIERED ding so the ear hears which ring you hit — gold rings high &
 *  bright, black low & dull. `streak` bends the pitch up for a hot streak. This
 *  reinforces the if/else "read the target" lesson through sound. ~220 ms. */
export function playArcheryHit(color: string, streak = 0): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  const base: Record<string, number> = { gold: 1046.5, red: 880, blue: 698.46, black: 523.25 };
  const f = (base[color] ?? 660) * (1 + Math.min(streak, 6) * 0.055);
  try {
    note(c, f, 130, 0, "triangle", 0.14);
    note(c, f * 1.5, 170, 55, "sine", 0.09);
    if (color === "gold") note(c, f * 2, 240, 120, "sine", 0.06); // bullseye sparkle
  } catch { /* fire-and-forget */ }
}

/** The dull thud of an arrow that scores nothing. ~260 ms. */
export function playArcheryMiss(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    sweep(c, 300, 110, 260, 0, "sawtooth", 0.06);
  } catch { /* fire-and-forget */ }
}

/** The hawk's cry — the "call your shot" signature + the finale scream the story
 *  promises ("your hawk screams across the sky"). Two rasping down-sweeps. ~250 ms. */
export function playHawkScreech(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    sweep(c, 1850, 900, 90, 0, "sawtooth", 0.05);
    sweep(c, 2300, 1350, 170, 70, "sawtooth", 0.05);
    note(c, 2650, 70, 40, "square", 0.02);
  } catch { /* fire-and-forget */ }
}

/** The Shadow's arrow — a darker, colder cousin of the kid's thwack: a low
 *  descending whoosh + a dull dissonant thud. Fires on each of the Shadow's
 *  random shots in the Duel so the ear hears "theirs, not yours". ~200 ms. */
export function playShadowArrow(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    sweep(c, 520, 150, 150, 0, "sawtooth", 0.07); // cold down-whoosh
    note(c, 98, 180, 60, "sine", 0.14);           // low thud
    note(c, 104, 120, 60, "square", 0.03);         // a touch of menace (dissonant beat)
  } catch { /* fire-and-forget */ }
}

/** The Duel victory — the city relights. A rising warm swell under a bright
 *  C-E-G-C climb, bigger than a single-ring hit: the "dawn breaks" payoff. ~1.7 s. */
export function playDuelWin(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    sweep(c, 220, 660, 1400, 0, "triangle", 0.09); // the relight swell, low → bright
    note(c, 523.25, 240, 120, "sawtooth", 0.10);
    note(c, 659.25, 240, 340, "sawtooth", 0.10);
    note(c, 783.99, 260, 560, "sawtooth", 0.11);
    note(c, 1046.5, 760, 800, "sawtooth", 0.12);
    note(c, 2093, 260, 1040, "sine", 0.06);        // a high sparkle on top
  } catch { /* fire-and-forget */ }
}

/* ── Teach the Machine, the Sorting Yard (stages/YardStage.tsx). All soft; never a sound for a bug (a buzzer reads
 *    as a telling-off at 6), the red ring says it. ── */
/** A drawing lifts out of the tray and flies into the TV: a short soft rising whoosh. */
export function playYardFly(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try { sweep(c, 280, 760, 260, 0, "triangle", 0.1); } catch { /* audio is a bonus */ }
}
/** The TV answers: two quick soft notes as the shape draws itself. */
export function playYardAnswer(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    note(c, 784, 90, 0, "sine", 0.08);
    note(c, 1046.5, 160, 90, "triangle", 0.1);
  } catch { /* audio is a bonus */ }
}
/** The drawing drops into its row: one low soft tap. */
export function playYardDrop(): void {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  try { sweep(c, 220, 90, 140, 0, "sine", 0.16); } catch { /* audio is a bonus */ }
}
