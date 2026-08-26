/**
 * TowerCrewGame — a faithful DOM/CSS port of the reference "Tower Crew Canvas.dc.html".
 *
 * This IS the tower game the child plays: tap to drop a room, 10 rooms auto-merge into
 * 1 floor, 10 floors auto-merge into 1 building (parked in the left yard). It builds
 * exactly to `target` and cannot overbuild — non-failable, auto-merge, auto-stop, exactly
 * like the reference. The whole 1200×726 scene is scaled uniformly to fit its panel (that
 * is why it scales cleanly at any size), unlike the old proportional canvas engine.
 *
 * Kept 1:1 with the reference: layout constants, colours (rooms=clay #e8512a, floors=teal
 * #0f8c85, buildings=purple #7a4fb5), the `drop()` timing, every `@keyframes`, and the
 * WebAudio chime. The reference's own state model (`this.setState`) is mirrored with a
 * single mutable state ref + forceUpdate so the port is literally the same logic.
 */
import { useEffect, useReducer, useRef, useState, type CSSProperties } from "react";

// Build plot is CENTERED in the 1200-wide scene (reference had it at 640/right, to leave a
// left "yard"; our lessons are mostly 2-digit with no yard, so centre it). Frame width 344 →
// centred left = 428; slots start at 437 (frame-left + 9, mirroring the reference 640+9=649).
const GY = 560, SLAB_H = 30, SLAB_STEP = 32, SLOT = 30, SLOT_GAP = 3, SLOT_X = 437, HOOK_TOP = 176;
const FRAME_X = 428, BASE_X = 410, MAST_L = 416, MAST_R = 772, PLUS_X = 798, FLAG_L = 354;
const DESIGN_W = 1200, DESIGN_H = 726;

type Merging = null | "floor" | "building";

/** The lit/dark window pattern for a finished building (10×10, row-major, 1 = lit). Copied
 *  verbatim from the reference so a parked tower reads identically. */
const WINDOW_PATTERN =
  "1010010100" + "0001001001" + "1000100010" + "0100010000" + "0010001010" +
  "1001000001" + "0000100100" + "0100010001" + "1010001000" + "0001000100";

export type TowerCrewGameProps = {
  target: number;
  /** = the lesson's `preload` — rooms already on site when the build starts. */
  initialCount?: number;
  interactive?: boolean;   // default true
  sound?: boolean;         // default true
  showHint?: boolean;      // default true
  onWin?: () => void;
  /** When true, a 3-digit build does NOT pre-earn the tower: the child hand-stacks 10
   *  floors and watches the 10th regroup into a tower — the make-a-hundred hero moment. */
  earnTopOut?: boolean;
  /** Standalone/preview only: show the reference win modal + "Build again". Integrated in a
   *  lesson this stays false so ClassLab's own "You did it!" splash owns the celebration. */
  showWinModal?: boolean;
  /** Static-frame props (reference-sheet style; ignored while interactive). */
  phase?: "" | "floor" | "building";
  toast?: string;
  won?: boolean;
};

type FallInfo = { kind: "room" | "floor" | "tower"; x: number; w: number; h: number };
type Place = "ones" | "tens" | "hundreds";
type GState = {
  count: number | null; falling: boolean; fallTop: number; fall: FallInfo | null; merging: Merging;
  toast: string; won: boolean; touched: boolean; puff: { left: number; top: number } | null; beat: number; wrongPlace: Place | null;
};

const INITIAL: GState = { count: null, falling: false, fallTop: HOOK_TOP, fall: null, merging: null, toast: "", won: false, touched: false, puff: null, beat: 0, wrongPlace: null };

// the crane carries the COLOUR of the unit it is about to place: clay room, teal floor,
// purple tower — so a ten never looks like an orange block first.
const UNIT: Record<FallInfo["kind"], { bg: string; bd: string }> = {
  room: { bg: "#e8512a", bd: "#b03a15" },
  floor: { bg: "#0f8c85", bd: "#0a635e" },
  tower: { bg: "#7a4fb5", bd: "#55317f" },
};

const flag = (v: unknown) => v !== undefined && v !== false && v !== "false" && v !== "";

export function TowerCrewGame({
  target, initialCount = 0, interactive = true, sound = true, showHint = true, onWin, earnTopOut = false, showWinModal = false, phase = "", toast: toastProp = "", won: wonProp = false,
}: TowerCrewGameProps) {
  const live = interactive !== false;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  // reference state model: one mutable object + a forceUpdate, so `set()` == `this.setState`.
  const st = useRef<GState>({ ...INITIAL });
  const [, force] = useReducer((x: number) => x + 1, 0);
  const set = (patch: Partial<GState> | ((s: GState) => Partial<GState>)) => {
    Object.assign(st.current, typeof patch === "function" ? patch(st.current) : patch);
    force();
  };

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const after = (ms: number, fn: () => void) => { timers.current.push(setTimeout(fn, ms)); };
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const acRef = useRef<AudioContext | null>(null);
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;
  // the build is FINISHED but onWin has not fired yet (the closing line is on
  // screen). Flushed on unmount so leaving mid-line never loses the completion.
  const winPending = useRef(false);
  const flushWin = () => { if (winPending.current) { winPending.current = false; onWinRef.current?.(); } };

  // ── payload escalation (ported 1:1 from the old towerEngine `nextPayload`): tap a
  //    single room until the first floor is EARNED by hand, then taps auto-deploy whole
  //    floors (+10); once a tower tops out, taps auto-deploy whole towers (+100). Always
  //    largest-fits-first so it lands exactly on target — a 234 costs ~9 taps, not 234.
  //    A 3-digit target pre-earns bundling so the child never hand-taps 100+ rooms. */
  const earnedFloor = useRef(false);
  const earnedTower = useRef(false);
  const digitsOf = (n: number): [number, number, number] => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];

  // ── fit the fixed 1200×726 scene into whatever panel we get ──────────────────
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const fit = () => setScale(Math.min((el.clientWidth || 1) / DESIGN_W, (el.clientHeight || 1) / DESIGN_H));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── reset when the lesson advances to a new build (also covers first mount) ──
  useEffect(() => {
    clearTimers();
    winPending.current = false;
    st.current = { ...INITIAL };
    // a 3-digit build pre-earns bundling + top-out (never 100+ single taps); a 1–2 digit
    // build starts fresh so the child hand-taps 10 rooms to EARN the first floor.
    const t = Math.max(1, Math.min(999, Number(target) || 14));
    earnedFloor.current = t >= 100;
    // `earnTopOut` withholds the pre-earned tower so the child stacks 10 floors by hand and
    // watches the 10th regroup into a tower — the make-a-hundred hero moment.
    earnedTower.current = t >= 100 && !earnTopOut;
    force();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, initialCount, interactive]);

  useEffect(() => () => { clearTimers(); flushWin(); acRef.current?.close().catch(() => {}); }, []);

  const soundOn = sound !== false && live;
  const chime = (kind: "drop" | "floor" | "building") => {
    if (!soundOn) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!acRef.current) acRef.current = new Ctx();
      const ac = acRef.current;
      const notes = kind === "building" ? [523, 659, 784, 1047] : kind === "floor" ? [587, 880] : [392];
      notes.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = "triangle"; o.frequency.value = f;
        const t = ac.currentTime + i * 0.09;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.28);
      });
    } catch { /* no audio */ }
  };

  const curCount = () => Number(st.current.count === null ? (initialCount ?? 0) : st.current.count) || 0;
  const tgt = () => Math.max(1, Math.min(999, Number(target ?? 14) || 14));

  // what a single tap deposits right now: +1 room, +10 (a whole floor), or +100 (a whole
  // tower). Mirrors the old engine's payload sequencer — fill the biggest EARNED unit that
  // still fits, settle ones before bundling, so the build lands exactly on target.
  const stepFrom = (cur: number): number => {
    const t = tgt(), rem = t - cur;
    if (rem <= 0) return 0;
    const [hD, tD] = digitsOf(t);
    const curH = Math.floor(cur / 100), curT = Math.floor(cur / 10) % 10, curO = cur % 10;
    if (curH < hD) {
      if (earnedTower.current && curT === 0 && curO === 0 && rem >= 100) return 100;
      if (earnedFloor.current && curO === 0 && rem >= 10) return 10;
      return 1;
    }
    if (earnedFloor.current && curO === 0 && rem >= 10 && curT < tD) return 10;
    return 1;
  };
  const nextStep = (): number => stepFrom(curCount());

  // ── the message script. Every line names the PLACE the child is looking at
  //    (maths word first, story word in brackets — the cards read the same way),
  //    and says how much is still owed, so the target lives beside the action
  //    instead of only in the banner.
  const PLACE_CAP: Record<Place, string> = { hundreds: "HUNDREDS (towers)", tens: "TENS (floors)", ones: "ONES (rooms)" };
  const STORY: Record<Place, string> = { hundreds: "towers", tens: "floors", ones: "rooms" };
  const placeOf = (step: number): Place => (step >= 100 ? "hundreds" : step >= 10 ? "tens" : "ones");
  const digitAt = (n: number, p: Place) => (p === "hundreds" ? Math.floor(n / 100) : p === "tens" ? Math.floor(n / 10) % 10 : n % 10);
  const plural = (p: Place, n: number) => `${n} ${STORY[p].slice(0, -1)}${n === 1 ? "" : "s"}`;
  /** "Now 4 more rooms to finish 14." Below a full ten the units are still rooms;
   *  above it the crane bundles floors, so the count is left unitless (the review's
   *  own wording: "Now 22 more to finish 32"). */
  const remainderLine = (built: number) => {
    const rem = tgt() - built;
    if (rem <= 0) return "";
    return rem < 10 ? ` Now ${rem} more room${rem === 1 ? "" : "s"} to finish ${tgt()}.` : ` Now ${rem} more to finish ${tgt()}.`;
  };
  /** Said the moment a place is finished: what was just built, what it is worth,
   *  the place that is SKIPPED when the next digit along is 0 (this is the whole
   *  lesson on 406), and the box to tap next. */
  const placedLine = (built: number, justPlaced: Place): string => {
    const wantNext = stepFrom(built);
    if (wantNext <= 0) return "";
    const nextP = placeOf(wantNext);
    // mid-place (room 4 of 14) the next tap is the SAME box, and "tap the ones box"
    // said back at a child already tapping it is noise. Only speak on a handover.
    if (nextP === justPlaced) return "";
    const order: Place[] = ["hundreds", "tens", "ones"];
    const skipped = order.slice(order.indexOf(justPlaced) + 1, order.indexOf(nextP))
      .filter((p) => digitAt(tgt(), p) === 0);
    const skip = skipped.length
      ? ` Now, ${tgt()} has 0 ${STORY[skipped[0]]}, so we skip the ${STORY[skipped[0]]} box.`
      : "";
    return `${plural(justPlaced, digitAt(built, justPlaced))}, that is ${built}!${skip} Tap the ${PLACE_CAP[nextP]} box.`;
  };
  /** The closing line: the build is named in its parts before the splash lands.
   *  Trailing empty places are dropped (100 is "1 tower", not "1 tower, 0 floors
   *  and 0 rooms") but an INTERIOR zero is kept and called out, because that zero
   *  is the whole point of 406. */
  const winLine = (): string => {
    const t = tgt();
    const [hD, tD, oD] = digitsOf(t);
    const order: Place[] = ["hundreds", "tens", "ones"];
    const dig: Record<Place, number> = { hundreds: hD, tens: tD, ones: oD };
    const first = order.findIndex((p) => dig[p] > 0);
    const last = 2 - [...order].reverse().findIndex((p) => dig[p] > 0);
    const named = order.filter((_, i) => i >= first && i <= last);
    const bits = named.map((p) => plural(p, dig[p]));
    if (bits.length === 1 && named[0] === "hundreds") {
      return `You built ${t}! That is ${bits[0]}, ${hD} hundred${hD === 1 ? "" : "s"}.`;
    }
    const listed = bits.length > 1 ? `${bits.slice(0, -1).join(", ")} and ${bits[bits.length - 1]}` : bits[0];
    const interior = named.find((p) => dig[p] === 0);
    // a 2-digit build closes on the maths words as well, where there is room for them
    const maths = t < 100 && tD > 0
      ? ` ${tD} ten${tD === 1 ? "" : "s"} and ${oD} one${oD === 1 ? "" : "s"} make ${t}.`
      : "";
    return `You built ${t}! That is ${listed}.${interior ? ` The 0 shows there are 0 ${interior}.` : maths}`;
  };

  // resolve a landed deposit: fire the right merge/chime, latch the earned flags, and
  // report the win once we hit target. `landing` is non-null only for a single room fall.
  // resolve a landed deposit. A ROOM dropped as the 10th earns a floor (orange rooms
  // collapse into a teal floor); a FLOOR dropped as the 10th earns a tower (teal floors
  // collapse into a purple tower). Every other drop simply PLACES its own coloured unit —
  // the crane already carried that colour, so nothing has to change colour after landing.
  const settle = (cur: number, next: number, step: number) => {
    const floorEarn = step === 1 && next % 10 === 0;    // 10 rooms  -> 1 floor
    const towerEarn = step === 10 && next % 100 === 0;   // 10 floors -> 1 tower
    if (step === 1) {
      chime("drop");
      const landing = GY - (Math.floor(cur / 10) % 10) * SLAB_STEP - 36;
      set((p) => ({ puff: { left: SLOT_X + (cur % 10) * (SLOT + SLOT_GAP) - 12, top: landing + 20 }, beat: p.beat + 1 }));
      after(620, () => set({ puff: null }));
    }
    const done = next === tgt();
    if (towerEarn) {
      earnedFloor.current = true; earnedTower.current = true;
      set({ count: next, falling: false, fall: null, merging: "building", toast: `10 floors make 1 tower! A tower is 1 hundred, worth 100.${remainderLine(next)}` });
      chime("building");
      after(950, () => set({ merging: null }));
      // guarded, like every other clear timer here: an unguarded blank erased whatever
      // toast was on screen 2400ms later — including a wrong-tap explanation the child
      // had only just triggered, leaving it readable for ~100ms.
      const towerLine = `10 floors make 1 tower! A tower is 1 hundred, worth 100.${remainderLine(next)}`;
      if (!done) after(2400, () => set((p) => (p.toast === towerLine ? { toast: "" } : {})));
    } else if (floorEarn) {
      earnedFloor.current = true;
      set({ count: next, falling: false, fall: null, merging: "floor", toast: `10 rooms make 1 floor! A floor is 1 ten, worth 10.${remainderLine(next)}` });
      chime("floor");
      after(720, () => set({ merging: null }));
      const floorLine = `10 rooms make 1 floor! A floor is 1 ten, worth 10.${remainderLine(next)}`;
      if (!done) after(2400, () => set((p) => (p.toast === floorLine ? { toast: "" } : {})));
    } else {
      // a direct place of an already-coloured floor/tower/room (no rebuild-from-rooms)
      if (step === 100) { earnedFloor.current = true; earnedTower.current = true; chime("building"); }
      else if (step === 10) { earnedFloor.current = true; chime("floor"); }
      // A finished PLACE used to pass in silence, so on 406 the child completed
      // 4 towers and was then refused at the floors box with no warning. Say it
      // BEFORE they can get it wrong: what they built, what it is worth, and
      // which box is next (naming the skipped place when the digit is 0).
      const justPlaced = placeOf(step);
      const line = !done && digitAt(next, justPlaced) === digitAt(tgt(), justPlaced) ? placedLine(next, justPlaced) : "";
      set({ count: next, falling: false, fall: null, toast: line || st.current.toast });
      if (line) after(3200, () => set((p) => (p.toast === line ? { toast: "" } : {})));
    }
    if (done) {
      const hold = floorEarn || towerEarn ? 1100 : 320;
      // The lesson runs with showWinModal off, so ClassLab's splash owns the
      // celebration — and it says only "You did it!". Name the parts here, in the
      // game, while the finished build is still on screen, then hand over.
      winPending.current = true;
      after(hold, () => set({ won: true, toast: winLine() }));
      after(hold + 2300, () => { set({ toast: "" }); flushWin(); });
    }
  };

  const PLACE_STEP: Record<Place, number> = { ones: 1, tens: 10, hundreds: 100 };
  const unitName = (v: number) => (v >= 100 ? "tower" : v >= 10 ? "floor" : "room");

  // deposit ONE unit of size `step` (1 room / 10 floor / 100 tower): drop the coloured block
  // where the placed unit will appear, then settle.
  const doDrop = (step: number) => {
    const s = st.current;
    if (!live || s.falling || s.merging || s.won) return;
    const cur = curCount();
    if (step <= 0 || cur >= tgt()) return;
    const next = cur + step;
    if (next > 999) return;
    let fall: FallInfo, land: number;
    if (step === 1) {
      fall = { kind: "room", x: SLOT_X + (cur % 10) * (SLOT + SLOT_GAP), w: SLOT, h: SLOT };
      land = GY - (Math.floor(cur / 10) % 10) * SLAB_STEP - 36;
    } else if (step === 10) {
      fall = { kind: "floor", x: FRAME_X, w: 344, h: SLAB_H };
      land = GY - SLAB_H - (Math.floor(cur / 10) % 10) * SLAB_STEP;
    } else {
      const idx = Math.floor(cur / 100);
      fall = { kind: "tower", x: 26 + (idx % 4) * 96, w: 84, h: 166 };
      land = GY - 166 - Math.floor(idx / 4) * 174;
    }
    set({ count: cur, falling: true, fall, fallTop: HOOK_TOP, touched: true, wrongPlace: null });
    requestAnimationFrame(() => requestAnimationFrame(() => set({ fallTop: land })));
    after(step === 1 ? 300 : 340, () => settle(cur, next, step));
  };

  // the child places a unit by tapping its PLACE tile (ones/tens/hundreds). They must tap the
  // place the crane is carrying — tapping the wrong box shakes it and says what is needed, so
  // every tap is a deliberate place-value choice (and 406 means never tapping the FLOORS box).
  const tapPlace = (place: Place) => {
    const s = st.current;
    if (!live || s.falling || s.merging || s.won) return;
    const want = nextStep();
    if (want <= 0 || curCount() >= tgt()) return;
    if (PLACE_STEP[place] === want) {
      doDrop(want);
    } else {
      // Say WHY the box is closed, in the number's own terms — on 406 the reason
      // IS the lesson (0 tens), and on every other build it is "that place is
      // already full". A bare "Not that box!" spends the child's best guess and
      // teaches nothing back.
      const need = tgt();
      const d = digitAt(need, place);
      // "that box is full" must be checked against what is BUILT, not against the
      // target's digit. Rooms are built first to EARN a floor, so a child can tap
      // HUNDREDS on 234 while the towers box still reads 0 — and be told it is full.
      const cur = curCount();
      const built = digitAt(cur, place);
      const wantPlace: Place = placeOf(want);
      // A COUNT is only honest once that place deposits WHOLE units per tap. While a
      // floor is still being earned from rooms, the taps owed are 10-to-the-floor, not
      // the target's ones digit — quoting the digit there told a child building 14 to
      // "add 4 rooms" when they owed 10. Ones are exact only once the tens are done.
      const exact = wantPlace === "hundreds" ? earnedTower.current
                  : wantPlace === "tens" ? earnedFloor.current
                  : digitAt(cur, "tens") === digitAt(need, "tens");
      const owed = exact ? digitAt(need, wantPlace) - digitAt(cur, wantPlace) : 0;
      const go = owed > 0 ? `Tap the ${PLACE_CAP[wantPlace]} box and add ${plural(wantPlace, owed)}.` : `Tap the ${PLACE_CAP[wantPlace]} box.`;
      // On a place whose digit is 0 the refusal IS the lesson: say that the box
      // stays empty AND what the 0 is doing there, instead of only redirecting.
      const keeps = place === "tens" && Math.floor(need / 100) > 0
        ? ` That 0 keeps the ${Math.floor(need / 100)} in the hundreds place.`
        : "";
      const why = d === 0
        ? `${need} has 0 ${STORY[place]}, so the ${STORY[place]} box stays empty.${keeps}`
        : built >= d
          ? `${need} needs only ${plural(place, d)}, and that box is already full.`
          : `${need} does need ${plural(place, d)}, but not yet.`;
      set({ wrongPlace: place, toast: `${why} ${go}`, touched: true });
      after(550, () => set((p) => (p.wrongPlace === place ? { wrongPlace: null } : {})));
      after(3200, () => set((p) => (p.toast === `${why} ${go}` ? { toast: "" } : {})));
    }
  };

  const reset = () => { clearTimers(); st.current = { ...INITIAL }; force(); };

  // ── derived render model (reference `renderVals`) ───────────────────────────
  const s = st.current;
  const count = curCount();
  const falling = s.falling;
  const merging: Merging = s.merging || (live ? null : (phase || null) as Merging);
  const target_ = tgt();
  const shown = merging ? count - 1 : count;
  // during a floors→tower merge the truth is 10 floors + 0 rooms (not the rooms→floor
  // maths of 9 floors + 10 rooms), so the plate reads an honest 0 towers / 10 floors / 0 rooms.
  const ones = merging === "building" ? 0 : merging ? (shown % 10) + 1 : count % 10;
  const tens = merging === "building" ? 10 : (merging ? Math.floor(shown / 10) % 10 : Math.floor(count / 10) % 10);
  const hundreds = merging ? Math.floor(shown / 100) : Math.floor(count / 100);

  const frameBase = GY - tens * SLAB_STEP;
  const slotTop = frameBase - 36;

  const slotList = Array.from({ length: 10 }, (_, i) => {
    const filled = i < ones;
    return {
      left: SLOT_X + i * (SLOT + SLOT_GAP), top: slotTop,
      bg: filled ? "#e8512a" : "rgba(255,255,255,.34)",
      border: filled ? "3px solid #b03a15" : "3px dashed #b3c4bb",
      win: filled ? "#ffd9c8" : "transparent",
      anim: merging ? "tc-flash .3s ease 2" : (filled && i === ones - 1 && live ? "tc-squash .24s ease both" : "none"),
    };
  });

  const floorsList = Array.from({ length: tens }, (_, i) => ({
    top: GY - SLAB_H - i * SLAB_STEP,
    anim: merging === "building" ? "tc-flash .3s ease 2" : (i === tens - 1 && !merging && live ? "tc-slam .42s cubic-bezier(.3,1.4,.5,1) both" : "none"),
  }));

  const perRow = 4; // keep the yard clear of the now-centred build plot (base starts at x=410)
  const buildingsList = Array.from({ length: hundreds }, (_, i) => ({
    left: 26 + (i % perRow) * 96,
    top: GY - 166 - Math.floor(i / perRow) * 174,
    anim: live && i === hundreds - 1 ? "tc-pop .5s cubic-bezier(.34,1.56,.64,1) both" : "none",
  }));

  const th = Math.floor(target_ / 100), tt = Math.floor(target_ / 10) % 10, to = target_ % 10;
  const parts: string[] = [];
  if (th) parts.push(th + (th === 1 ? " tower" : " towers"));
  if (tt) parts.push(tt + (tt === 1 ? " floor" : " floors"));
  if (to) parts.push(to + (to === 1 ? " room" : " rooms"));

  const puff = s.puff;
  const confColors = ["#f5a623", "#e8512a", "#0f8c85", "#7a4fb5", "#fdf6e8"];
  const confettiList = merging === "building"
    ? Array.from({ length: 14 }, (_, i) => ({ left: 34 + i * 34, top: 356, color: confColors[i % confColors.length], delay: Math.round((i % 5) * 0.09 * 100) / 100 }))
    : [];

  const showHundreds = hundreds > 0 || target_ >= 100;
  // a place the BUILD never touches: its target digit is 0 and the crane never
  // deposits into it, so the card is dashed — the place is there and empty, which
  // is the whole idea on 406. (100 with earnTopOut is the exception: the child
  // stacks 10 floors by hand there, so the tens box is very much in use.)
  const dashTens = tt === 0 && target_ >= 100 && !(earnTopOut && target_ % 100 === 0);
  // A place whose target digit is 0 AND which the build never deposits into. On 100
  // (earnTopOut) `earnedFloor` is pre-set for t >= 100, so the child stacks FLOORS the
  // whole way and the ones box is genuinely never used — dashing it is correct, and
  // mirrors 406 dashing the tens. (An earlier "fix" here excluded 100 on the false
  // premise that the child builds it from rooms up; they do not.)
  const dashOnes = to === 0 && target_ >= 10;
  const showCount = count > 0;
  const showHintNow = live && (showHint ?? true) && !s.touched && !s.won;
  // the hint points at the exact PLACE box to tap next, so a child always knows what to do.
  const firstStep = live ? nextStep() : 1;
  const nextPlace: Place = placeOf(firstStep);
  // The cards read HUNDREDS (towers) etc. on ONE line, so an instruction that says
  // "Tap the TOWERS box" names the word the child is NOT looking at. Name both,
  // maths word first, and say what the tap DOES.
  const hintText = `Tap the ${PLACE_CAP[nextPlace]} box to add a ${STORY[nextPlace].slice(0, -1)} 👇`;
  const canTap = live && !falling && !merging && !s.won && curCount() < target_;
  const toastText = s.toast || toastProp || "";
  const wonNow = s.won || (!live && flag(wonProp));
  const winBreakdown = parts.join(" + ");
  const frameTop = frameBase - 42;
  const mastH = 42 + tens * SLAB_STEP;
  const slotLeft = SLOT_X + Math.min(ones, 9) * (SLOT + SLOT_GAP);
  const trolleyLeft = SLOT_X + Math.min(ones, 9) * (SLOT + SLOT_GAP) - 25;
  const hookLoaded = !falling && !s.won;
  const showShock = merging === "floor" || merging === "building";
  const shockTop = GY - SLAB_H - tens * SLAB_STEP;
  const plusText = merging === "floor" ? "+10" : (merging === "building" ? "+100" : null);
  const plusTop = merging === "building" ? 300 : frameBase - 70;
  const puffAnim = (s.beat % 2 ? "tc-dustA" : "tc-dustB") + " .6s ease-out both";
  const onesAnim = live ? (count % 2 ? "tc-tickA" : "tc-tickB") + " .3s ease both" : "none";
  const tensAnim = live ? (tens % 2 ? "tc-tickA" : "tc-tickB") + " .34s ease both" : "none";
  const hundredsAnim = live ? (hundreds % 2 ? "tc-tickA" : "tc-tickB") + " .34s ease both" : "none";

  const abs = (x: CSSProperties): CSSProperties => ({ position: "absolute", ...x });
  const DISPLAY = "'Baloo 2', Inter, ui-rounded, system-ui, sans-serif";
  const room = (leftBg: string) => ({ width: 12, height: 9, borderRadius: 2, background: leftBg });

  return (
    <div ref={wrapRef} style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(180deg,#c8e6d5 0%,#d3ecdd 46%)", touchAction: "none", userSelect: "none", pointerEvents: live ? undefined : "none" }}>
      <div
        style={{ position: "relative", flex: "0 0 auto", width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})`, transformOrigin: "center center", overflow: "hidden", background: "#d3ecdd", cursor: "default" }}
      >
        {/* sky + sun + clouds */}
        <div style={abs({ left: 0, right: 0, top: 0, height: 320, background: "#c8e6d5" })} />
        <div style={abs({ left: 96, top: 30, width: 112, height: 112, borderRadius: 56, background: "#f5a623", opacity: 0.2 })} />
        <div style={abs({ left: 106, top: 40, width: 92, height: 92, borderRadius: 46, background: "#f5a623" })} />
        <div style={abs({ left: 296, top: 44, width: 130, height: 34, borderRadius: 17, background: "#fdf6e8", animation: "tc-drift 26s ease-in-out infinite alternate" })} />
        <div style={abs({ left: 336, top: 30, width: 72, height: 30, borderRadius: 15, background: "#fdf6e8", animation: "tc-drift 26s ease-in-out infinite alternate" })} />
        <div style={abs({ left: 872, top: 56, width: 104, height: 28, borderRadius: 14, background: "#fdf6e8", animation: "tc-drift 34s ease-in-out infinite alternate-reverse" })} />
        <div style={abs({ left: 24, top: 182, width: 92, height: 24, borderRadius: 12, background: "#fdf6e8", opacity: 0.7 })} />
        <div style={abs({ left: 1040, top: 176, width: 78, height: 22, borderRadius: 11, background: "#fdf6e8", opacity: 0.6 })} />

        {/* hills */}
        <div style={abs({ left: -80, top: 300, width: 560, height: 280, borderRadius: "280px 280px 0 0", background: "#b7dcc8" })} />
        <div style={abs({ left: 660, top: 330, width: 660, height: 250, borderRadius: "250px 250px 0 0", background: "#c1e1cf" })} />

        {/* faint background skyline */}
        <div style={abs({ left: 0, right: 0, top: 462, height: 98, display: "flex", alignItems: "flex-end", gap: 13, padding: "0 18px", opacity: 0.45 })}>
          {[[40, 56, "#96c9ae"], [28, 82, "#8bc2a5"], [52, 42, "#96c9ae"], [24, 68, "#8bc2a5"], [44, 50, "#96c9ae"]].map((b, i) => <div key={"l" + i} style={{ width: b[0] as number, height: b[1] as number, background: b[2] as string }} />)}
          <div style={{ flex: 1 }} />
          {[[32, 48, "#96c9ae"], [46, 76, "#8bc2a5"], [26, 54, "#96c9ae"], [54, 90, "#8bc2a5"], [30, 60, "#96c9ae"]].map((b, i) => <div key={"r" + i} style={{ width: b[0] as number, height: b[1] as number, background: b[2] as string }} />)}
        </div>

        {/* crane rail */}
        <div style={abs({ left: 0, right: 0, top: 120, height: 14, background: "#f5a623" })} />
        <div style={abs({ left: 0, right: 0, top: 122, height: 10, background: "repeating-linear-gradient(90deg, #1f2937 0 7px, transparent 7px 34px)" })} />
        <div style={abs({ left: 0, right: 0, top: 134, height: 5, background: "rgba(0,0,0,.1)" })} />

        {/* trolley */}
        <div style={abs({ left: trolleyLeft, top: 134, width: 80, height: 30, borderRadius: 6, background: "#17494a", transition: "left .3s cubic-bezier(.22,.8,.36,1)" })}>
          <div style={abs({ left: 14, top: -11, width: 15, height: 15, borderRadius: 8, background: "#17494a" })} />
          <div style={abs({ right: 14, top: -11, width: 15, height: 15, borderRadius: 8, background: "#17494a" })} />
          <div style={abs({ left: 38, top: 30, width: 4, height: 12, background: "#17494a" })} />
        </div>

        {/* hook: the crane carries the COLOUR of the NEXT unit (clay room / teal floor / purple tower) */}
        {hookLoaded && (() => {
          const hk: FallInfo["kind"] = firstStep >= 100 ? "tower" : firstStep >= 10 ? "floor" : "room";
          const hw = hk === "tower" ? 26 : hk === "floor" ? 48 : 30, hh = hk === "tower" ? 42 : hk === "floor" ? 18 : 30;
          return (
            <div style={abs({ left: hk === "room" ? slotLeft : slotLeft + 15 - hw / 2, top: 176, width: hw, height: hh, borderRadius: hk === "room" ? 5 : 4, background: UNIT[hk].bg, border: `3px solid ${UNIT[hk].bd}`, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", gap: 2, padding: hk === "room" ? 0 : 3, transition: "left .3s cubic-bezier(.22,.8,.36,1)", animation: "tc-bob 2.4s ease-in-out infinite" })}>
              {hk === "room" && <div style={room("#ffd9c8")} />}
              {hk === "floor" && Array.from({ length: 6 }, (_, j) => <div key={j} style={{ flex: 1, alignSelf: "stretch", background: "#12a89e" }} />)}
              {hk === "tower" && <div style={{ width: "100%", height: "100%", display: "grid", gridTemplateColumns: "repeat(4,1fr)", gridTemplateRows: "repeat(7,1fr)", gap: 1 }}>{Array.from({ length: 28 }, (_, j) => <div key={j} style={{ background: j % 3 ? "#6a41a2" : "#ecd9ff" }} />)}</div>}
            </div>
          );
        })()}

        {/* falling unit — clay room (+1), teal floor (+10) or purple tower (+100) */}
        {falling && s.fall && (
          <div style={abs({ left: s.fall.x, top: s.fallTop, width: s.fall.w, height: s.fall.h, borderRadius: s.fall.kind === "room" ? 5 : 4, background: UNIT[s.fall.kind].bg, border: `3px solid ${UNIT[s.fall.kind].bd}`, boxSizing: "border-box", display: "flex", alignItems: "stretch", justifyContent: "center", gap: 2, padding: s.fall.kind === "room" ? 0 : 3, transition: "top .3s cubic-bezier(.5,0,.9,1)" })}>
            {s.fall.kind === "room" && <div style={{ ...room("#ffd9c8"), alignSelf: "center" }} />}
            {s.fall.kind === "floor" && Array.from({ length: 10 }, (_, j) => <div key={j} style={{ flex: 1, background: "#12a89e" }} />)}
            {s.fall.kind === "tower" && <div style={{ width: "100%", height: "100%", display: "grid", gridTemplateColumns: "repeat(6,1fr)", gridTemplateRows: "repeat(10,1fr)", gap: 1 }}>{Array.from({ length: 60 }, (_, j) => <div key={j} style={{ background: j % 3 ? "#6a41a2" : "#ecd9ff" }} />)}</div>}
          </div>
        )}

        {/* ground */}
        <div style={abs({ left: 0, right: 0, top: 560, height: 166, background: "#0e6f68" })} />
        <div style={abs({ left: 0, right: 0, top: 560, height: 9, background: "#17958a" })} />
        <div style={abs({ left: 0, right: 0, top: 569, height: 22, background: "repeating-linear-gradient(90deg, rgba(255,255,255,.07) 0 44px, transparent 44px 88px)" })} />
        <div style={abs({ left: 0, right: 0, top: 700, height: 5, background: "repeating-linear-gradient(90deg, #f5a623 0 32px, transparent 32px 64px)", opacity: 0.45 })} />

        {/* finished buildings (the yard) */}
        {buildingsList.map((b, i) => (
          <div key={"b" + i} style={abs({ left: b.left, top: b.top, width: 84, height: 166, animation: b.anim })}>
            <div style={abs({ left: 40, top: 0, width: 4, height: 18, background: "#55317f" })} />
            <div style={abs({ left: 37, top: 0, width: 10, height: 10, borderRadius: 5, background: "#e8512a", animation: "tc-blink 2.2s ease-in-out infinite" })} />
            <div style={abs({ left: -4, top: 18, width: 92, height: 10, borderRadius: 3, background: "#55317f" })} />
            <div style={abs({ left: 0, top: 28, width: 84, height: 138, background: "#7a4fb5", border: "2px solid #55317f", boxSizing: "border-box", padding: "5px 4px", display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gridTemplateRows: "repeat(10, 1fr)", gap: 1 })}>
              {WINDOW_PATTERN.split("").map((c, idx) => <div key={idx} style={{ background: c === "1" ? "#ecd9ff" : "#6a41a2" }} />)}
            </div>
          </div>
        ))}
        {hundreds > 0 && (
          <div style={abs({ left: 26, top: 570, width: 360, fontSize: 15, fontWeight: 800, letterSpacing: ".14em", color: "#7fd3c8" })}>FINISHED · 100 ROOMS EACH</div>
        )}

        {/* build-plot baseline */}
        <div style={abs({ left: BASE_X, top: 560, width: 380, height: 12, background: "#d9c9a3", borderBottom: "4px solid #b9a271", boxSizing: "border-box" })} />

        {/* stacked floors */}
        {floorsList.map((f, i) => (
          <div key={"f" + i} style={abs({ left: FRAME_X, top: f.top, width: 344, height: 30, background: "#0f8c85", border: "2px solid #0a635e", boxSizing: "border-box", display: "flex", alignItems: "stretch", gap: 2, padding: 2, animation: f.anim })}>
            {Array.from({ length: 10 }, (_, j) => <div key={j} style={{ flex: 1, background: "#12a89e" }} />)}
          </div>
        ))}

        {/* build frame + masts */}
        <div style={abs({ left: FRAME_X, top: frameTop, width: 344, height: 42, border: "4px solid #2f2a26", boxSizing: "border-box", borderBottom: "none", transition: "top .32s cubic-bezier(.22,.8,.36,1)" })} />
        <div style={abs({ left: MAST_L, top: frameTop, width: 12, height: mastH, background: "repeating-linear-gradient(180deg, #f5a623 0 12px, #2f2a26 12px 24px)", transition: "top .32s cubic-bezier(.22,.8,.36,1)" })} />
        <div style={abs({ left: MAST_R, top: frameTop, width: 12, height: mastH, background: "repeating-linear-gradient(180deg, #f5a623 0 12px, #2f2a26 12px 24px)", transition: "top .32s cubic-bezier(.22,.8,.36,1)" })} />

        {/* room slots (hidden during a floors→tower merge: a tower has no loose rooms) */}
        {merging !== "building" && slotList.map((sl, i) => (
          <div key={"s" + i} style={abs({ left: sl.left, top: sl.top, width: 30, height: 30, borderRadius: 5, background: sl.bg, border: sl.border, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", animation: sl.anim })}>
            <div style={room(sl.win)} />
          </div>
        ))}

        {/* dust puff */}
        {!!puff && (
          <div style={abs({ left: puff.left, top: puff.top, width: 54, height: 20, borderRadius: 10, background: "#fdf6e8", pointerEvents: "none", animation: puffAnim })} />
        )}

        {/* trade shock ring */}
        {showShock && (
          <div style={abs({ left: FRAME_X, top: shockTop, width: 344, height: 30, borderRadius: 8, border: "4px solid #f5a623", boxSizing: "border-box", pointerEvents: "none", animation: "tc-shock .55s cubic-bezier(.2,.7,.4,1) both" })} />
        )}

        {/* +10 / +100 pop */}
        {plusText && (
          <div style={abs({ left: PLUS_X, top: plusTop, pointerEvents: "none", animation: "tc-plus 1.5s cubic-bezier(.3,.7,.4,1) both" })}>
            <div style={{ padding: "5px 16px", borderRadius: 999, background: "#f5a623", color: "#4a3708", fontFamily: DISPLAY, fontSize: 30, fontWeight: 800, boxShadow: "0 4px 0 #cc861a" }}>{plusText}</div>
          </div>
        )}

        {/* confetti */}
        {confettiList.map((c, i) => (
          <div key={"c" + i} style={abs({ left: c.left, top: c.top, width: 12, height: 16, borderRadius: 2, background: c.color, pointerEvents: "none", animation: `tc-conf 1.5s cubic-bezier(.4,.2,.7,1) ${c.delay}s both` })} />
        ))}

        {/* site flags */}
        <div style={abs({ left: FLAG_L, top: 596, width: 26, height: 30 })}>
          <div style={abs({ left: 0, bottom: 0, width: 26, height: 6, borderRadius: 3, background: "#e8512a" })} />
          <div style={abs({ left: 6, bottom: 4, width: 0, height: 0, borderLeft: "7px solid transparent", borderRight: "7px solid transparent", borderBottom: "24px solid #e8512a" })} />
          <div style={abs({ left: 8, bottom: 12, width: 10, height: 5, background: "#fff" })} />
        </div>
        <div style={abs({ left: 1014, top: 602, width: 22, height: 26 })}>
          <div style={abs({ left: 0, bottom: 0, width: 22, height: 5, borderRadius: 3, background: "#e8512a" })} />
          <div style={abs({ left: 5, bottom: 3, width: 0, height: 0, borderLeft: "6px solid transparent", borderRight: "6px solid transparent", borderBottom: "20px solid #e8512a" })} />
        </div>

        {/* caution barrier */}
        <div style={abs({ left: 1046, top: 596, width: 128, height: 42 })}>
          <div style={abs({ left: 0, top: 0, width: 128, height: 24, background: "repeating-linear-gradient(135deg, #f5a623 0 12px, #2f2a26 12px 24px)", borderRadius: 3 })} />
          <div style={abs({ left: 6, top: 24, width: 8, height: 18, background: "#2f2a26" })} />
          <div style={abs({ right: 6, top: 24, width: 8, height: 18, background: "#2f2a26" })} />
        </div>

        {/* cement mixer */}
        <div style={abs({ left: 1024, top: 486, width: 168, height: 68 })}>
          <div style={abs({ left: 0, top: 26, width: 114, height: 30, borderRadius: 4, background: "#f5a623" })} />
          <div style={abs({ left: 106, top: 8, width: 52, height: 48, borderRadius: 6, background: "#17494a" })} />
          <div style={abs({ left: 116, top: 16, width: 34, height: 16, borderRadius: 3, background: "#8fd6cd" })} />
          <div style={abs({ left: 16, top: 48, width: 24, height: 24, borderRadius: 12, background: "#2f2a26", animation: "tc-spin 3.5s linear infinite" })} />
          <div style={abs({ left: 116, top: 48, width: 24, height: 24, borderRadius: 12, background: "#2f2a26", animation: "tc-spin 3.5s linear infinite" })} />
        </div>

        {/* BANNER — the order */}
        <div style={abs({ left: 0, right: 0, top: 16, display: "flex", flexDirection: "column", alignItems: "center", pointerEvents: "none" })}>
          <div style={{ padding: 7, borderRadius: 18, background: "#0f6b63", boxShadow: "0 6px 0 rgba(9,63,58,.55)" }}>
            <div style={{ border: "3px dashed rgba(255,255,255,.5)", borderRadius: 12, padding: "4px 24px", display: "flex", alignItems: "baseline", gap: 13 }}>
              <span style={{ fontFamily: DISPLAY, fontSize: 26, fontWeight: 700, color: "#d7f0e9" }}>Build</span>
              <span style={{ fontFamily: DISPLAY, fontSize: 40, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{target_}</span>
            </div>
            {showCount && (
              <div style={{ marginTop: 6, textAlign: "center", fontSize: 18, fontWeight: 800, letterSpacing: ".04em", color: "#9fd6cb" }}>built so far: {count}</div>
            )}
          </div>
        </div>

        {/* toast */}
        {toastText && (
          <div style={abs({ left: 0, right: 0, top: 232, display: "flex", justifyContent: "center", pointerEvents: "none" })}>
            <div style={{ padding: "13px 30px", borderRadius: 28, maxWidth: 1000, background: "#fff", boxShadow: "0 10px 24px rgba(15,40,35,.18)", fontSize: toastText.length > 64 ? 21 : 26, lineHeight: 1.28, fontWeight: 800, color: "#2f3b36", textAlign: "center", animation: "tc-pop .34s cubic-bezier(.34,1.56,.64,1) both" }}>{toastText}</div>
          </div>
        )}

        {/* tap hint */}
        {showHintNow && (
          <div style={abs({ left: 0, right: 0, top: 320, display: "flex", justifyContent: "center", pointerEvents: "none" })}>
            <div style={{ padding: "14px 32px", borderRadius: 999, background: "#fff", boxShadow: "0 10px 22px rgba(15,40,35,.16)", fontSize: 27, fontWeight: 800, color: "#2f3b36", animation: "tc-bob 2.6s ease-in-out infinite" }}>{hintText}</div>
          </div>
        )}

        {/* PLATE — place-value readout AND the controls: tap a box to place that unit */}
        <div style={abs({ left: 0, right: 0, bottom: 18, display: "flex", justifyContent: "center", gap: 16 })}>
          {showHundreds && (
            <PlateCard value={hundreds} cap="HUNDREDS" sub="towers" color="#7a4fb5" capColor="#7a4fb5" anim={hundredsAnim} onTap={live ? () => tapPlace("hundreds") : undefined} active={canTap && nextPlace === "hundreds"} wrong={s.wrongPlace === "hundreds"} />
          )}
          <PlateCard value={tens} cap="TENS" sub="floors" color="#0f8c85" capColor="#0f8c85" anim={tensAnim} onTap={live ? () => tapPlace("tens") : undefined} active={canTap && nextPlace === "tens"} wrong={s.wrongPlace === "tens"} empty={dashTens} />
          <PlateCard value={ones} cap="ONES" sub="rooms" color="#e8512a" capColor="#c2451c" anim={onesAnim} onTap={live ? () => tapPlace("ones") : undefined} active={canTap && nextPlace === "ones"} wrong={s.wrongPlace === "ones"} empty={dashOnes} />
        </div>

        {/* WIN modal — standalone only (integrated, ClassLab's splash celebrates) */}
        {showWinModal && wonNow && (
          <div style={abs({ inset: 0, background: "rgba(12,42,38,.45)", display: "flex", alignItems: "center", justifyContent: "center" })}>
            <div style={{ width: 540, borderRadius: 24, background: "#fdf6e8", border: "5px solid #e6d7bb", padding: 30, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, boxShadow: "0 22px 48px rgba(8,30,26,.35)", animation: "tc-pop .4s cubic-bezier(.34,1.56,.64,1) both" }}>
              <div style={{ fontFamily: DISPLAY, fontSize: 46, fontWeight: 800, color: "#0f6b63", lineHeight: 1.15, whiteSpace: "nowrap" }}>You built {target_}!</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#6f6455", textAlign: "center" }}>{winBreakdown}</div>
              <button type="button" onPointerDown={(e) => { e.stopPropagation(); reset(); }} style={{ marginTop: 8, height: 66, padding: "0 38px", border: "none", borderRadius: 18, background: "#f5a623", color: "#4a3708", fontFamily: DISPLAY, fontSize: 28, fontWeight: 800, boxShadow: "0 5px 0 #cc861a", cursor: "pointer" }}>Build again</button>
            </div>
          </div>
        )}
      </div>

      <style>{KEYFRAMES}</style>
    </div>
  );
}

/** One place box. The label is ONE line, maths word first and the story word in
 *  brackets — TENS above FLOORS made the child read twice to find one box, and
 *  every instruction in the lesson names the maths word. `empty` dashes the border
 *  for a place the target never uses (406's floors), so the place reads as present
 *  and empty rather than missing. */
function PlateCard({ value, cap, sub, color, capColor, anim, onTap, active, wrong, empty }: { value: number; cap: string; sub: string; color: string; capColor: string; anim: string; onTap?: () => void; active?: boolean; wrong?: boolean; empty?: boolean }) {
  const clickable = !!onTap;
  return (
    <div
      onPointerDown={onTap ? (e) => { e.stopPropagation(); onTap(); } : undefined}
      style={{
        width: 152, borderRadius: 14, background: active ? "#fffdf3" : "#fdf6e8",
        border: `${active ? 5 : 4}px ${empty && !active ? "dashed" : "solid"} ${color}`,
        boxShadow: active ? `0 5px 0 rgba(0,0,0,.14), 0 0 0 5px ${color}40` : "0 5px 0 rgba(0,0,0,.14)",
        padding: "5px 0 9px", display: "flex", flexDirection: "column", alignItems: "center",
        cursor: clickable ? "pointer" : "default",
        pointerEvents: clickable ? "auto" : "none",
        opacity: clickable && !active && !wrong ? 0.8 : 1,
        transition: "opacity .16s ease, background .16s ease, border-color .16s ease",
        animation: wrong ? "tc-shake .5s ease both" : active ? "tc-glow 1.3s ease-in-out infinite" : anim,
      }}
    >
      <div style={{ fontFamily: "'Baloo 2', Inter, ui-rounded, system-ui, sans-serif", fontSize: 48, fontWeight: 800, color: "#2f3b36", lineHeight: 1 }}>{value}</div>
      {/* Stacked, not inline. Inline, "HUNDREDS (towers)" measures 144px in Baloo 2
       *  against an inner width of exactly 144 (152 card - 4px border each side), so it
       *  sat flush on the border and any font-metric rounding pushed it outside the
       *  card. TENS and ONES are short enough to have hidden it. Stacking keeps the
       *  type size (HUNDREDS alone is 89px) and cannot overflow whatever the metrics. */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1.05, maxWidth: "100%", padding: "0 6px" }}>
        <span style={{ fontSize: 15, fontWeight: 900, letterSpacing: ".04em", color: capColor, whiteSpace: "nowrap" }}>{cap}</span>
        <span style={{ fontSize: 12.5, fontWeight: 700, color: "#9a8f7e", whiteSpace: "nowrap" }}>({sub})</span>
      </div>
    </div>
  );
}

const KEYFRAMES = `
@keyframes tc-pop {0%{transform:scale(.35);opacity:0}70%{transform:scale(1.12);opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes tc-flash {0%,100%{filter:none}50%{filter:brightness(1.5)}}
@keyframes tc-squash {0%{transform:scaleY(1)}45%{transform:scaleY(.72)}100%{transform:scaleY(1)}}
@keyframes tc-bob {0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes tc-drift {from{transform:translateX(-36px)}to{transform:translateX(36px)}}
@keyframes tc-spin {from{transform:rotate(0)}to{transform:rotate(360deg)}}
@keyframes tc-blink {0%,45%{opacity:1}50%,95%{opacity:.25}}
@keyframes tc-dustA {0%{opacity:.8;transform:scale(.35)}100%{opacity:0;transform:scale(1.6) translateY(-16px)}}
@keyframes tc-dustB {0%{opacity:.8;transform:scale(.35)}100%{opacity:0;transform:scale(1.6) translateY(-16px)}}
@keyframes tc-slam {0%{transform:translateY(-18px);opacity:.35}62%{transform:translateY(3px) scaleY(.84)}100%{transform:none}}
@keyframes tc-shock {0%{opacity:.95;transform:scaleX(.15) scaleY(1)}100%{opacity:0;transform:scaleX(1.12) scaleY(3.4)}}
@keyframes tc-plus {0%{opacity:0;transform:translateY(10px) scale(.7)}22%{opacity:1;transform:translateY(-2px) scale(1.06)}78%{opacity:1}100%{opacity:0;transform:translateY(-64px) scale(1)}}
@keyframes tc-glow {0%,100%{transform:translateY(-4px) scale(1)}50%{transform:translateY(-8px) scale(1.045)}}
@keyframes tc-shake {0%,100%{transform:translateX(0)}18%{transform:translateX(-8px)}38%{transform:translateX(8px)}58%{transform:translateX(-6px)}78%{transform:translateX(6px)}}
@keyframes tc-conf {0%{opacity:1;transform:translateY(-16px) rotate(0)}100%{opacity:0;transform:translateY(150px) rotate(340deg)}}
@keyframes tc-tickA {0%{transform:scale(1)}38%{transform:scale(1.17)}100%{transform:scale(1)}}
@keyframes tc-tickB {0%{transform:scale(1)}38%{transform:scale(1.17)}100%{transform:scale(1)}}
@keyframes tc-hoist {0%{transform:translateY(0)}100%{transform:translateY(-6px)}}
`;
