/**
 * Teach the Machine Lesson 6 ("Can an Example Mislead It?", doodle-l6-wrong-name): the hands-on turns, all in
 * ActivityFrame (title · instruction · display · options · feedback · navigation), like Lessons 1 to 5. One step per
 * screen. Every answer is the real practice picture AI with ONE triangle named Circle (lib/doodle/m8l6Activities, pinned
 * by its test), never a mock.
 *
 *   m8l6-which-wrong      A wobbly circle named Circle, B a neat triangle named Circle: tap the one that teaches it wrong
 *   m8l6-find-it          the practice picture AI's 7 examples with their names: tap the one whose drawing and name disagree
 *   m8l6-predict-flip     (Lab) lock a guess about three new triangles, then run them: each lands with its real answer and
 *                         its most alike example lit; "You guessed 2. 1 flipped."
 *   m8l6-fix-name         (Lab) rename the wrong example (the drawing stays), press Teach again, run the same three again
 *   m8l6-what-went-wrong  a classmate redrew the triangle neater and kept the name Circle: what is still wrong?
 *
 * The fix board writes THIS lesson's ledger (seedPrepared, a relabelled dataset, a new model), so the count-again code step
 * runs on what the child really did. Lesson 1's practice picture AI is never touched.
 */
import { sized } from "./stage";
import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { useStore } from "@/store";
import type { Doodle } from "@/lib/trainer/raster";
import type { BoardNote } from "@/lib/doodle/noteBoardPart";
import type { PictureAI, Shape } from "@/lib/doodle/m8l3Activities";
import { SHAPE_NAME } from "@/lib/doodle/liveMatch";
import { emptyLedger, type DoodleLedger } from "@/lib/doodle/types";
import { FIND_IT, FLIP_INDEX, L6_LESSON, NEW_REFS, WRONG_ID, WOBBLY_REFS, doodleOfRef, guessLine, packAI, redrawnAI, renameWrong, runNew, teachAgain, REDRAWN_REF, WRONG_REF, type FlipRow } from "@/lib/doodle/m8l6Activities";
import { M8L6_TITLES, fixNote, findItNote, predictNote, whatWentWrongNote, whichWrongNote, type PredictRow } from "@/lib/doodle/m8l6Notes";
import { ActivityFrame, Choice, NameTag } from "./ActivityFrame";
import { RailAiBox, RailCta } from "./RailTv";
import { AiScreen, later, tagOf, useHint, useTimer } from "./DoodleM8L3Activities";
import { InkStyleContext } from "./PlayBoard";

type Props = { onDone: () => void; projectId?: string; boardNote?: BoardNote };
/** The teacher note for a board: built by a pure function, never allowed to throw into the child's UI. */
const emit = (note: BoardNote | undefined, title: string, build: () => string[]) => { try { note?.(title, build()); } catch { /* best effort */ } };
const name = (c: string) => SHAPE_NAME[c] ?? c;
const INK = "#1e293b";
const MUTED = "#64748b";
const GREEN = "#15803d";
const RED = "#b91c1c";
const TILE = sized(100);

/** A drawing the child only LOOKS AT: bare ink on the board (no frame, no white card: a box means "tap me"). */
const Bare = ({ doodle, size = TILE, label }: { doodle: Doodle; size?: number | string; label: string }) => (
  <svg viewBox="0 0 100 100" role="img" aria-label={label} style={{ width: sized(size), height: sized(size), border: "3px solid transparent" }}>
    {doodle.map((s, k) => <polyline key={k} points={s.map(([x, y]) => `${10 + x * 80},${10 + y * 80}`).join(" ")} fill="none" stroke="#1e1b4b" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />)}
  </svg>
);
/** A drawing cropped to its ink, so `size` is the size of the drawing itself (the pack drawings carry wide margins and
 *  looked half their size). Look-only, like Bare. */
function Tight({ doodle, size, label, ring }: { doodle: Doodle; size: number | string; label: string; ring?: string }) {
  const pts = doodle.flat();
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const span = Math.max(x1 - x0, y1 - y0) || 1, half = span * 0.58, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return (
    <svg viewBox={`${cx - half} ${cy - half} ${half * 2} ${half * 2}`} role="img" aria-label={label} style={{ width: sized(size), height: sized(size), display: "block", borderRadius: 10, boxShadow: ring ? `0 0 0 3px ${ring}` : undefined }}>
      {doodle.map((s, k) => <polyline key={k} points={s.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke="#1e1b4b" strokeWidth={span * 0.06} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
}
/** A tappable example: the drawing and its name tag in one box (the only boxes on these boards are the ones to tap). */
function ExampleButton({ doodle, tag, label, onClick, ring, testId, size = TILE }: { doodle: Doodle; tag: string; label: string; onClick: () => void; ring?: "wrong" | "right"; testId: string; size?: number | string }) {
  const border = ring === "right" ? "var(--play-right)" : ring === "wrong" ? "var(--play-wrong)" : "var(--play-line, #d9d2ec)";
  const bg = ring === "right" ? "var(--play-right-fill)" : ring === "wrong" ? "var(--play-wrong-fill)" : "#fff";
  return (
    <button type="button" data-testid={testId} aria-label={label} onClick={onClick} className="flex flex-col items-center gap-1 press-bounce"
      style={{ padding: "10px 9px 12px", background: bg, border: `2px solid ${border}`, borderRadius: 16, boxShadow: ring ? "none" : "0 4px 0 #e7e2f3", cursor: "pointer" }}>
      <Tight doodle={doodle} size={size} label={label} />
      <NameTag name={tag} />
    </button>
  );
}
const line = (text: string, color = INK) => <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color }}>{text}</span>;
const Mark = ({ ok, size = 22 }: { ok: boolean; size?: number }) => <span className="font-extrabold" style={{ fontSize: size, color: ok ? GREEN : RED }}>{ok ? "✓" : "✗"}</span>;

/* ── 1 · which one teaches it wrong? ────────────────────────────────────── */
function WhichWrong({ onDone, boardNote }: Props) {
  const wobbly = useMemo(() => doodleOfRef(WOBBLY_REFS[0]), []);
  const neat = useMemo(() => doodleOfRef(WRONG_REF), []);
  const [done, setDone] = useState(false);
  const [hint, setHint] = useHint();
  const picks = useRef<string[]>([]);
  const note = (right: boolean) => emit(boardNote, M8L6_TITLES.whichWrong, () => whichWrongNote({ picks: picks.current, right }));
  useEffect(() => { note(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (k: "A" | "B") => {
    if (done) return;
    picks.current = [...picks.current, k];
    if (k === "A") { note(false); setHint({ tone: "again", text: "A is wobbly, and Circle fits it. Is it a circle? Then the name is right. Wobbly is OK." }); return; }
    note(true); setDone(true); setHint({ tone: "right", text: "B! It is a triangle, and the name says Circle. Check the name, not the neatness." }); onDone();
  };
  const tile = (k: "A" | "B", doodle: Doodle) => (
    <span key={k} className="flex flex-col items-center gap-1">
      <span className="font-extrabold" style={{ fontSize: "var(--play-q, 18px)", color: done && k === "B" ? GREEN : INK }}>{done && k === "B" ? "✓ B" : k}</span>
      <ExampleButton doodle={doodle} tag="Circle" label={k === "A" ? "a wobbly circle named Circle" : "a neat triangle named Circle"} testId={`wrong-${k}`} onClick={() => pick(k)} ring={done ? (k === "B" ? "right" : undefined) : undefined} />
    </span>
  );
  return (
    <ActivityFrame task="Which one teaches it wrong?" step={1} of={1} hint={hint}
      instruction={done ? "A triangle named Circle teaches it wrong." : "Which example teaches it wrong? Point to the drawing, then the name."}
      how={done ? undefined : "tap A or B"} options={null}>
      <div className="flex items-start" style={{ gap: sized(60) }}>{tile("A", wobbly)}{tile("B", neat)}</div>
    </ActivityFrame>
  );
}

/* ── 2 · find the wrong name: the practice picture AI's seven examples ──── */
const FIND_ORDER = [0, 3, 6, 1, 4, 2, 5]; // circle, triangle, THE ONE, circle, triangle, circle, triangle (pack order puts it last)
function FindIt({ onDone, boardNote }: Props) {
  const items = useMemo(() => FIND_ORDER.map((i) => FIND_IT[i]), []);
  const [found, setFound] = useState<string | null>(null);
  const [wrongTap, setWrongTap] = useState<string | null>(null);
  const [hint, setHint] = useHint();
  const picks = useRef<string[]>([]);
  const note = (right: boolean) => emit(boardNote, M8L6_TITLES.findIt, () => findItNote({ picks: picks.current, right }));
  useEffect(() => { note(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (k: number) => {
    if (found) return;
    const it = items[k];
    picks.current = [...picks.current, `Example ${k + 1}`];
    if (!it.wrong) { setWrongTap(it.id); note(false); setHint({ tone: "again", text: `Look again. Is it a ${it.name}? Then ${name(it.name)} fits. Point to the drawing, then the name.` }); return; }
    setWrongTap(null); setFound(it.id); note(true); setHint({ tone: "right", text: "A triangle named Circle. The picture AI can't tell. We can." }); onDone();
  };
  return (
    <ActivityFrame task="Find the wrong name" step={1} of={1} hint={hint}
      instruction={found ? "It can't spot a wrong name. You did." : "One example has a wrong name. Which one? Point first."}
      how={found ? undefined : "tap the one that does not fit"} options={null}>
      <div className="flex flex-col items-center" style={{ gap: sized(14) }}>
        <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>The practice picture AI's examples</span>
        <div className="flex items-start flex-wrap justify-center" style={{ gap: sized(14) }}>
          {items.map((it, k) => (
            <ExampleButton key={it.id} doodle={doodleOfRef(it.ref)} tag={name(it.name)} label={`example ${k + 1}, named ${name(it.name)}`} testId={`find-${k + 1}`} size={sized(64)}
              onClick={() => pick(k)} ring={found === it.id ? "right" : wrongTap === it.id ? "wrong" : undefined} />
          ))}
        </div>
      </div>
    </ActivityFrame>
  );
}

/** The picture AI's seven examples in ONE compact row above the board, at every window height (the shipped side-by-side
 *  grid is three rows tall for seven examples, and on a short window it pushed the answers off the board). `star`: the
 *  example it found most alike. */
function MiniExamples({ ai, star, ring }: { ai: PictureAI; star: string | null; ring?: { id: string; color: string } }) {
  return (
    <div className="flex items-end" style={{ gap: sized(10) }}>
      <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK, alignSelf: "center", maxWidth: 70, lineHeight: 1.2 }}>Its examples</span>
      {ai.examples.map((e) => (
        <span key={e.id} data-testid={`ex-${e.id}`} className="inline-flex flex-col items-center" style={{ gap: 2 }}>
          <span className="font-extrabold" style={{ fontSize: 12, color: "#1d4ed8", height: 16, visibility: star === e.id ? "visible" : "hidden" }}>⭐ most alike</span>
          <span style={{ padding: 4, borderRadius: 12, background: ring?.id === e.id ? `${ring.color}1f` : "transparent" }}><Tight doodle={doodleOfRef(e.packRef!)} size={56} ring={ring?.id === e.id ? ring.color : undefined} label={`an example named ${name(e.name)}`} /></span>
          <span className="rounded-full font-extrabold" style={{ padding: "1px 9px", fontSize: 12, color: "#713f12", background: "#fde68a" }}>{name(e.name)}</span>
        </span>
      ))}
    </div>
  );
}
const Stacked = ({ examples, children }: { examples: ReactNode; children: ReactNode }) => (
  <div className="flex flex-col items-center justify-center" style={{ gap: sized(12) }}>{examples}{children}</div>
);

/** Run the three new triangles one at a time on a picture AI: the TV looks (800 ms), answers, and the next goes on. */
function useRunThree(timer: ReturnType<typeof useTimer>) {
  const [at, setAt] = useState<number | null>(null); // the one being looked at now
  const [rows, setRows] = useState<(FlipRow | null)[]>([null, null, null]);
  const run = (ai: ReturnType<typeof packAI>, onEnd: (rows: FlipRow[]) => void) => {
    const all = runNew(ai);
    const step = (i: number) => {
      setAt(i);
      later(() => {
        setAt(null);
        setRows((cur) => cur.map((r, k) => (k === i ? all[i] : r)));
        if (i + 1 < all.length) later(() => step(i + 1), 450, timer); else later(() => onEnd(all), 450, timer);
      }, 800, timer);
    };
    step(0);
  };
  return { at, rows, run, reset: () => { setRows([null, null, null]); setAt(null); } };
}

/* ── 3 · (Lab) which drawings will the wrong name flip? ─────────────────── */
function PredictFlip({ onDone, boardNote }: Props) {
  const ai = useMemo(() => packAI(), []);
  const drawings = useMemo(() => NEW_REFS.map((r) => doodleOfRef(r)), []);
  const [guess, setGuess] = useState<boolean[]>([false, false, false]);
  const [none, setNone] = useState(false);
  const [locked, setLocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const three = useRunThree(timer);
  const label = (k: number) => `Triangle ${k + 1}`;
  const guessed = guess.filter(Boolean).length;
  const note = (lockedNow: boolean, g: boolean[], noneNow: boolean, rows: (FlipRow | null)[], flipped: number | null) => emit(boardNote, M8L6_TITLES.predict, () => predictNote({
    locked: lockedNow, none: noneNow, guessed: g.filter(Boolean).length, flipped,
    rows: g.map((gf, k): PredictRow => ({ label: label(k), guessedFlip: gf, says: rows[k] ? name(rows[k]!.says) : null, viaWrong: rows[k] ? rows[k]!.viaWrong : null })),
  }));
  useEffect(() => { note(false, guess, false, [null, null, null], null); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = (k: number) => {
    if (locked) return;
    const g = guess.map((v, i) => (i === k ? !v : v));
    setGuess(g); setNone(false); setHint(null); note(false, g, false, [null, null, null], null);
  };
  const pickNone = () => { if (locked) return; const g = [false, false, false]; setGuess(g); setNone(true); setHint(null); note(false, g, true, [null, null, null], null); };
  const lock = () => {
    if (locked) return;
    if (!guessed && !none) { setHint({ tone: "hint", text: "Tap the ones you think it will call Circle, or tap None. Then lock your guess." }); return; }
    setLocked(true); setHint(null); note(true, guess, none, [null, null, null], null);
    three.run(ai, (rows) => {
      const flipped = rows.filter((r) => r.says === "circle").length;
      setFinished(true); setHint({ tone: "right", text: `${guessLine(guessed, flipped)} Only the one most alike to the wrong example flipped.` });
      note(true, guess, none, rows, flipped); onDone();
    });
  };
  // keep the teacher's line current as each answer lands
  useEffect(() => { if (locked) note(true, guess, none, three.rows, finished ? three.rows.filter((r) => r?.says === "circle").length : null); }, [three.rows, finished]); // eslint-disable-line react-hooks/exhaustive-deps
  // while it runs: the drawing just answered. When all three are in: the one that flipped (the lesson's point), if any
  const flippedRow = three.rows.find((r) => r?.says === "circle") ?? null;
  const lastRow = (finished ? flippedRow : null) ?? [...three.rows].reverse().find(Boolean) ?? null;
  const nearestId = three.at == null ? lastRow?.nearestId ?? null : null;
  const options = finished ? null : locked ? null : (
    <>
      <Choice testId="predict-none" on={none} onClick={pickNone}>✋ None will flip</Choice>
      <Choice testId="predict-lock" onClick={lock} wide>🔒 Lock my guess</Choice>
    </>
  );
  return (
    <ActivityFrame task="Which drawings will it flip?" step={!locked ? 1 : 2} of={2} hint={hint}
      instruction={finished ? "You locked your guess before the run." : locked ? "Now we run all three." : "The wrong example says Circle. Which new triangles will it flip to Circle?"}
      how={finished ? undefined : locked ? undefined : "tap the ones, then lock your guess"} options={options}>
      <Stacked examples={<MiniExamples ai={ai} star={nearestId} />}>
        <div className="flex items-center" style={{ gap: sized(34) }}>
          <div className="flex items-start" style={{ gap: sized(16) }}>
            {drawings.map((d, k) => {
              const r = three.rows[k];
              const on = guess[k];
              const tile = (
                <span className="inline-flex flex-col items-center gap-1" style={{ padding: "6px 10px 8px", border: `3px solid ${locked ? "transparent" : on ? "var(--play-pick, #7c3aed)" : "var(--play-line, #d9d2ec)"}`, borderRadius: 16, background: locked ? "transparent" : on ? "var(--play-pick-fill, #f3eefe)" : "#fff", boxShadow: locked || on ? "none" : "0 4px 0 #e7e2f3" }}>
                  <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>{label(k)}</span>
                  <Tight doodle={d} size={60} label={`a new triangle, number ${k + 1}`} />
                  {locked
                    ? (r ? <span data-testid={`predict-says-${k + 1}`} className="inline-flex flex-col items-center font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK, lineHeight: 1.25 }}>{name(r.says)} <span className="inline-flex items-center gap-1 font-bold" style={{ fontSize: 13, color: MUTED }}>your guess <Mark ok={guess[k] === (r.says === "circle")} size={15} /></span></span>
                      : <span className="font-extrabold" style={{ fontSize: 18, color: "#cbd5e1" }}>{three.at === k ? "…" : "?"}</span>)
                    : line(on ? "✓ will flip" : " ", "#1d4ed8")}
                </span>
              );
              return locked ? <span key={k} data-testid={`predict-tile-${k + 1}`} style={{ outline: k === FLIP_INDEX && r?.says === "circle" ? "3px solid #fecaca" : undefined, borderRadius: 18 }}>{tile}</span>
                : <button key={k} type="button" data-testid={`predict-tile-${k + 1}`} aria-pressed={on} onClick={() => toggle(k)} className="rounded-2xl press-bounce">{tile}</button>;
            })}
          </div>
          <RailAiBox width={sized(167)} lit={!!lastRow || three.at != null} tag={tagOf(ai)} screen={locked ? <AiScreen said={lastRow ? (lastRow.says as Shape) : null} looking={three.at != null} /> : null}
            cta={!locked ? <RailCta label="🔒 Lock my guess" can={guessed > 0 || none} onClick={lock} testId="predict-rail-lock" /> : undefined} />
        </div>
      </Stacked>
    </ActivityFrame>
  );
}

/* ── 4 · (Lab) fix the name, Teach again ────────────────────────────────── */
function FixName({ onDone, projectId, boardNote }: Props) {
  const wrong = useMemo(() => doodleOfRef(WRONG_REF), []);
  const [renamed, setRenamed] = useState(false);
  const [taught, setTaught] = useState(false);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const three = useRunThree(timer);
  const shown = useMemo(() => packAI({ fixed: renamed }), [renamed]); // its examples as they read on screen (the name changes at once)
  const tries = useRef<string[]>([]);
  const teachFirst = useRef(0);
  const note = (r: boolean, t: boolean, rows: { label: string; says: string }[]) => emit(boardNote, M8L6_TITLES.fix, () => fixNote({ nameTries: tries.current, renamed: r, teachFirst: teachFirst.current, taught: t, rows }));
  useEffect(() => { note(false, false, []); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const apply = (fn: (l: DoodleLedger) => { ok: true; ledger: DoodleLedger } | { ok: false }) => {
    if (!projectId) return;
    // the child's REAL ledger for this lesson: the rename and the Teach are what count-again reads back
    useStore.getState().doodleApply(projectId, (cur: DoodleLedger) => {
      const r = fn(cur ?? emptyLedger(L6_LESSON));
      return r.ok ? r.ledger : cur;
    });
  };
  const rename = (to: Shape) => {
    if (renamed) return;
    tries.current = [...tries.current, to === "circle" ? "⭕ Circle" : "🔺 Triangle"];
    if (to === "circle") { note(false, false, []); setHint({ tone: "again", text: "That is the name it has now. Does Circle fit a triangle? Fix the name." }); return; }
    apply((l) => renameWrong(l, "triangle"));
    setRenamed(true); note(true, false, []);
    setHint({ tone: "right", text: "The name is fixed. The drawing stays. It is not fixed for the AI until you press Teach again." });
  };
  const teach = () => {
    if (taught || three.at != null) return;
    if (!renamed) { teachFirst.current += 1; note(false, false, []); setHint({ tone: "hint", text: "Fix the name first. Then press Teach again." }); return; }
    apply((l) => teachAgain(l));
    setTaught(true); setHint(null);
    // the same three drawings again, on the picture AI that was just taught
    three.run(packAI({ fixed: true }), (rows) => {
      const lines = rows.map((r, k) => ({ label: `Triangle ${k + 1}`, says: name(r.says) }));
      note(true, true, lines);
      setHint({ tone: "right", text: "Same drawings, only its examples changed. None flipped. Find it. Fix the name. Teach again." }); onDone();
    });
  };
  const finished = taught && three.rows.every(Boolean) && three.at == null;
  const options = finished ? null : !renamed
    ? <><Choice testId="fix-circle" onClick={() => rename("circle")}>⭕ Circle</Choice><Choice testId="fix-triangle" onClick={() => rename("triangle")}>🔺 Triangle</Choice></>
    : !taught ? <Choice testId="fix-teach" onClick={teach} wide>📚 Teach again</Choice> : null;
  const lastRow = [...three.rows].reverse().find(Boolean) ?? null;
  const nearestId = three.at == null ? lastRow?.nearestId ?? null : null;
  return (
    <ActivityFrame task="Fix the name, Teach again" step={!renamed ? 1 : !taught ? 2 : 3} of={3} hint={hint}
      instruction={finished ? "Same drawings. Only its examples changed." : taught ? "Now we run the same three drawings again." : renamed ? "The drawing was fine. Press Teach again." : "This triangle is named Circle. What is its right name?"}
      how={finished || taught ? undefined : renamed ? "tap Teach again" : "tap its right name"} options={options}>
      <Stacked examples={<MiniExamples ai={shown} star={nearestId} ring={taught ? undefined : { id: WRONG_ID, color: renamed ? "#16a34a" : "#dc2626" }} />}>
        <div className="flex items-center" style={{ gap: sized(34) }}>
          {!taught ? (
            <span className="flex flex-col items-center gap-1">
              {line("The one we found", RED)}
              <Tight doodle={wrong} size={70} label="the triangle that was named Circle" />
              <span data-testid="fix-name-tag"><NameTag name={renamed ? "Triangle" : "Circle"} /></span>
            </span>
          ) : (
            <div className="flex items-start" style={{ gap: sized(16) }}>
              {NEW_REFS.map((r, k) => (
                <span key={r} className="inline-flex flex-col items-center gap-1" style={{ padding: "4px 8px" }}>
                  <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>{`Triangle ${k + 1}`}</span>
                  <Tight doodle={doodleOfRef(r)} size={60} label={`a new triangle, number ${k + 1}`} />
                  {three.rows[k] ? <span data-testid={`fix-says-${k + 1}`} className="inline-flex items-center gap-1 font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{name(three.rows[k]!.says)} <Mark ok={three.rows[k]!.says === "triangle"} size={18} /></span>
                    : <span className="font-extrabold" style={{ fontSize: 18, color: "#cbd5e1" }}>{three.at === k ? "…" : "?"}</span>}
                </span>
              ))}
            </div>
          )}
          <RailAiBox width={sized(167)} lit={!!lastRow || three.at != null} tag="Practice" screen={taught ? <AiScreen said={lastRow ? (lastRow.says as Shape) : null} looking={three.at != null} /> : null} />
        </div>
      </Stacked>
    </ActivityFrame>
  );
}

/* ── 5 · a classmate's fix: what is still wrong? ────────────────────────── */
const WENT_WRONG = ["The name", "The drawing", "Teach"] as const;
function WhatWentWrong({ onDone, boardNote }: Props) {
  const ai = useMemo(() => redrawnAI(), []);
  const neater = useMemo(() => doodleOfRef(REDRAWN_REF), []);
  const flipped = useMemo(() => doodleOfRef(NEW_REFS[FLIP_INDEX]), []);
  const says = useMemo(() => runNew(ai)[FLIP_INDEX], [ai]);
  const [done, setDone] = useState(false);
  const [hint, setHint] = useHint();
  const picks = useRef<string[]>([]);
  const note = (right: boolean) => emit(boardNote, M8L6_TITLES.whatWentWrong, () => whatWentWrongNote({ picks: picks.current, right }));
  useEffect(() => { note(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (o: (typeof WENT_WRONG)[number]) => {
    if (done) return;
    picks.current = [...picks.current, o];
    if (o === "The name") { setDone(true); note(true); setHint({ tone: "right", text: "The name! A neater drawing is still named Circle. Fix the name, then Teach again." }); onDone(); return; }
    note(false);
    setHint({ tone: "again", text: o === "The drawing" ? "The drawing is a neat triangle. Does Circle fit it? Look at the name." : "They did press Teach again. Look at the name they taught it." });
  };
  const options = done ? null : <>{WENT_WRONG.map((o) => <Choice key={o} testId={`went-${o.replace(/\W/g, "").toLowerCase()}`} onClick={() => pick(o)}>{o}</Choice>)}</>;
  return (
    <ActivityFrame task="What is still wrong?" step={1} of={1} hint={hint}
      instruction={done ? "A neater drawing with the same wrong name still fools it." : "A classmate redrew the triangle neater and taught again. It still says Circle. What is still wrong?"}
      how={done ? undefined : "tap an answer"} options={options}>
      <div className="flex items-start justify-center" style={{ gap: sized(56) }}>
        <span className="flex flex-col items-center" style={{ gap: sized(10), width: sized(230) }}>
          {line("Their new example")}
          <Tight doodle={neater} size={130} label="the triangle, redrawn neater" />
          <NameTag name="Circle" />
        </span>
        <span aria-hidden className="font-extrabold" style={{ fontSize: 34, color: "#E8731A", alignSelf: "center", marginTop: sized(20) }}>→</span>
        <span className="flex flex-col items-center" style={{ gap: sized(10), width: sized(230) }}>
          {line("The same new triangle")}
          <Tight doodle={flipped} size={130} label="a new triangle" />
          <span data-testid="went-says" className="rounded-full font-extrabold" style={{ padding: "4px 14px", fontSize: "var(--play-a, 14px)", color: RED, background: "#fee2e2" }}>It says {name(says.says)}</span>
        </span>
        <RailAiBox width={sized(167)} lit tag="Practice" screen={<AiScreen said={says.says} />} />
      </div>
    </ActivityFrame>
  );
}

const crayon = (Board: ComponentType<Props>): ComponentType<Props> => (p) => <InkStyleContext.Provider value="crayon"><Board {...p} /></InkStyleContext.Provider>;
export const DOODLE_M8L6_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "m8l6-which-wrong": crayon(WhichWrong),
  "m8l6-find-it": crayon(FindIt),
  "m8l6-predict-flip": crayon(PredictFlip),
  "m8l6-fix-name": crayon(FixName),
  "m8l6-what-went-wrong": crayon(WhatWentWrong),
};
