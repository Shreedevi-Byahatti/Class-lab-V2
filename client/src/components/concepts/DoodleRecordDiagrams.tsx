/**
 * Teach the Machine (Grades 1–2): diagrams drawn from the CHILD'S RECORD, not
 * authored (redesign Part A, "Celebrations tell the truth").
 *
 *   doodle-celebrate   a lesson's last slide: their own tries with ✅/❌ and
 *                      their Tricky List count; "Not done yet" when the board
 *                      was never played
 *
 * A diagram, not an interaction: there is nothing to do on a celebration, so
 * it must not count as hands-on time (scripts/hands-on-pacing-check.mjs) or
 * hold the Next button. Every number and picture comes from the folded ledgers.
 */
import { useMemo, type CSSProperties } from "react";
import { L4BridgeDiagram, NotebookDiagram } from "@/lib/blockly/stages/DoodleTestDesigner";
import { GuideDiagram } from "@/lib/blockly/stages/DoodleBoothBoards";
import { useStore } from "@/store";
import { emptyLedger, type Trial } from "@/lib/doodle/types";
import { resolveDoodleWorld, type DoodleWorld } from "@/lib/doodle/fold";
import { DOODLE_LESSON_ORDER, isDoodleProject } from "@/lib/doodleWorld";
import { PixelThumb, cardPixels } from "@/lib/blockly/stages/DoodleBenchKit";
import { trayCards } from "@/lib/doodle/trays";
import { ACTIONS, WORLDS } from "@/lib/blockly/stages/worlds";

const INK = "#2e1065";
const MUTED = "#5b5372";
const CARD: CSSProperties = { background: "#fff", borderRadius: 16, border: "2px solid #e9e2f7", padding: 10 };
const EMOJI: Record<string, string> = { circle: "⭕", triangle: "🔺" };

export function useDoodleWorld(projectId?: string): DoodleWorld {
  const projects = useStore((s) => s.projects);
  return useMemo(() => {
    const rows: Record<string, unknown> = {};
    for (const p of Object.values(projects)) if (isDoodleProject(p.projectId) && p.doodle) rows[p.projectId] = p.doodle;
    if (projectId && !rows[projectId]) rows[projectId] = emptyLedger(projectId);
    return resolveDoodleWorld(rows, DOODLE_LESSON_ORDER);
  }, [projects, projectId]);
}

/** Per lesson: which board's tries to show, whose Tricky List to count, and
 *  whether to show the trays the child's AI was taught with. */
const CELEBRATE: Record<string, { boards: string[]; owner: "concy" | "mine"; trays?: true; newTricky?: true; foolIsWin?: true; fix?: { before: string; after: string }; audit?: string; plan?: string; expo?: true }> = {
  "doodle-l1-two-jobs": { boards: ["try-your-own-drawing"], owner: "concy" },
  "doodle-l2-teach-it": { boards: ["first-guesses"], owner: "mine", trays: true },
  "doodle-l3-tester": { boards: ["four-fair-tries"], owner: "mine" },
  // Lesson 4 is a game: fooling the AI is the win, so a fool reads 🎉, not ❌
  "doodle-l4-which-way-up": { boards: ["trick-cards", "draw-tricks"], owner: "mine", newTricky: true, foolIsWin: true },
  // Lesson 5: each drawing's BEFORE → AFTER, and the ✅ Fixed stamp only where the record says fixed
  "doodle-l5-mixed-up-tray": { boards: ["after"], owner: "mine", fix: { before: "before", after: "after" } },
  // Lesson 6: the tray check's own numbers, and the trays as they are now
  "doodle-l6-mystery": { boards: [], owner: "mine", audit: "check-your-trays" },
  // Lesson 7: their mystery drawings, each with the 🚫 they chose
  "doodle-l7-make-it-do": { boards: ["mystery-drawings"], owner: "mine" },
  // Lesson 8: THEIR two worlds (never a stock ocean, played audit L7-17), and
  // what their live board really did: moved a world, caught a wrong guess
  "doodle-l8-studio-swap": { boards: [], owner: "mine", plan: "draw-check-watch" },
  // Lesson 9: ready for the Expo: their worlds, their whole Tricky List by
  // status, and the one they starred to show the guests
  "doodle-l9-ready-for-guests": { boards: [], owner: "mine", expo: true },
};

const mark = (t: Trial) => (t.judgment === "matches" ? "✅" : t.judgment === "unclear" ? "🤷" : t.judgment === "neither" ? "🚫" : "❌");

function Celebrate({ projectId }: { projectId?: string }) {
  const world = useDoodleWorld(projectId);
  const spec = projectId ? CELEBRATE[projectId] : undefined;
  const tries = useMemo(() => {
    if (!spec) return [];
    const out: Trial[] = [];
    for (const ts of world.trialsByModel.values()) for (const t of ts) if (t.lessonId === projectId && t.taskId && spec.boards.includes(t.taskId)) out.push(t);
    return out.sort((x, y) => x.at - y.at);
  }, [world, spec, projectId]);
  if (!spec) return null;
  if (spec.audit) return <AuditCelebrate world={world} projectId={projectId!} taskId={spec.audit} />;
  if (spec.plan) return <PlanCelebrate world={world} projectId={projectId!} taskId={spec.plan} />;
  if (spec.expo) return <ExpoCelebrate world={world} />;
  if (!tries.length) {
    return (
      <div style={{ ...CARD, textAlign: "center" }} data-testid="doodle-celebrate-empty">
        <div style={{ fontSize: 34 }}>🕒</div>
        <div style={{ fontWeight: 900, fontSize: 19, color: INK }}>Not done yet</div>
        <div style={{ fontWeight: 800, color: MUTED, marginTop: 4 }}>Go back and draw your tries first.</div>
      </div>
    );
  }
  // whose AI was tested: a child who missed Lesson 2 tested Concy's practice
  // AI, and its Tricky List is Concy's, not an empty one of their own
  const testedSource = world.models.find((m) => m.id === tries[0].modelId)?.source;
  const owner = testedSource === "prepared" ? "concy" : testedSource === "child" ? "mine" : spec.owner;
  const trickyCount = world.tricky.filter((e) => e.owner === owner).length;
  if (spec.fix) {
    const fix = spec.fix;
    const inLesson = [...world.trialsByModel.values()].flat().filter((t) => t.lessonId === projectId);
    const last = (cardId: string, task: string) => inLesson.filter((t) => t.cardId === cardId && t.taskId === task).sort((x, y) => y.at - x.at)[0];
    const cards = [...new Set(inLesson.filter((t) => t.taskId === fix.before && t.cardId).map((t) => t.cardId!))];
    const icon = (t?: Trial) => (!t ? "…" : t.judgment === "matches" ? "✅" : "❌");
    return (
      <div className="flex flex-wrap justify-center gap-2" data-testid="doodle-celebrate">
        {cards.map((id) => {
          const cd = world.cards.get(id);
          const fixed = world.tricky.find((e) => e.cardId === id)?.status === "fixed";
          return (
            <div key={id} data-testid="doodle-celebrate-fix" style={{ ...CARD, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, borderColor: fixed ? "#34d399" : "#e9e2f7" }}>
              <PixelThumb pixels={cd ? cardPixels(cd) : null} size={64} />
              <span style={{ fontWeight: 900, fontSize: 15, color: INK }}>{icon(last(id, fix.before))} → {icon(last(id, fix.after))}</span>
              <span style={{ fontWeight: 900, fontSize: 13, color: fixed ? "#065f46" : "#9a3412" }}>{fixed ? "✅ Fixed!" : "🤔 Still tricky"}</span>
            </div>
          );
        })}
      </div>
    );
  }
  const ds = spec.trays ? world.currentDataset : null;
  const taught = (cls: string) => (ds ? ds.cardIds.filter((id) => ds.labels[id] === cls).map((id) => world.cards.get(id)).filter(Boolean) : []);
  return (
    <div className="flex flex-col gap-2" data-testid="doodle-celebrate">
      {ds && (
        <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 6, alignItems: "center" }} data-testid="doodle-celebrate-trays">
          <div style={{ fontWeight: 900, fontSize: 16, color: INK }}>🧠 Your AI remembers {ds.cardIds.length} drawings</div>
          {(["circle", "triangle"] as const).map((cls) => (
            <div key={cls} className="flex items-center gap-1 flex-wrap justify-center">
              <span style={{ fontWeight: 900, fontSize: 18, width: 26 }}>{EMOJI[cls]}</span>
              {taught(cls).map((c) => <PixelThumb key={c!.id} pixels={cardPixels(c!)} size={34} />)}
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {tries.map((t) => {
          const card = t.cardId ? world.cards.get(t.cardId) : undefined;
          return (
            <div key={t.id} data-testid="doodle-celebrate-try" style={{ ...CARD, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <PixelThumb pixels={card ? cardPixels(card) : null} size={64} />
              <span style={{ fontWeight: 900, fontSize: 15, color: INK }}>It said {t.returned ? EMOJI[t.returned] ?? "?" : "?"} {spec.foolIsWin && t.judgment !== "matches" ? "🎉" : t.judgment === "neither" ? "" : mark(t)}</span>
              {/* the 🚫 is the child's answer, not the AI's: say whose */}
              {t.judgment === "neither" && !spec.foolIsWin && <span style={{ fontWeight: 800, fontSize: 13, color: "#065f46" }}>You: 🚫 Neither</span>}
            </div>
          );
        })}
      </div>
      {spec.newTricky && (() => {
        const added = world.tricky.filter((e) => e.owner === owner && e.addedLessonId === projectId);
        return added.length ? (
          <div style={{ ...CARD, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", justifyContent: "center", background: "#fff7ed", borderColor: "#fed7aa" }} data-testid="doodle-celebrate-new-tricky">
            <span style={{ fontWeight: 900, color: "#9a3412" }}>🤔 New on your Tricky List:</span>
            {added.map((e) => { const cd = world.cards.get(e.cardId); return <PixelThumb key={e.id} pixels={cd ? cardPixels(cd) : null} size={40} />; })}
          </div>
        ) : null;
      })()}
      <div style={{ ...CARD, textAlign: "center", fontWeight: 900, fontSize: 16, color: "#9a3412", background: "#fff7ed", borderColor: "#fed7aa" }} data-testid="doodle-celebrate-tricky">
        🤔 {owner === "concy" ? "Concy's Tricky List" : "Your Tricky List"}: {trickyCount} {trickyCount === 1 ? "drawing" : "drawings"}
      </div>
    </div>
  );
}

function NotDone({ what }: { what: string }) {
  return (
    <div style={{ ...CARD, textAlign: "center" }} data-testid="doodle-celebrate-empty">
      <div style={{ fontSize: 34 }}>🕒</div>
      <div style={{ fontWeight: 900, fontSize: 19, color: INK }}>Not done yet</div>
      <div style={{ fontWeight: 800, color: MUTED, marginTop: 4 }}>{what}</div>
    </div>
  );
}

/** "You checked 10 cards and moved 1": the audit record, never a guess. */
function AuditCelebrate({ world, projectId, taskId }: { world: DoodleWorld; projectId: string; taskId: string }) {
  const audit = world.audits.filter((x) => x.lessonId === projectId && x.taskId === taskId).sort((x, y) => y.at - x.at)[0];
  if (!audit) return <NotDone what="Go back and check your trays first." />;
  const moved = audit.moved ?? 0, out = audit.out ?? 0;
  const line = [`You checked ${audit.checked} cards`, moved ? `moved ${moved}` : "", out ? `took out ${out}` : ""].filter(Boolean).join(", ");
  const trays = audit.practice ? [] : trayCards(world);
  return (
    <div className="flex flex-col gap-2" data-testid="doodle-celebrate">
      <div style={{ ...CARD, textAlign: "center", fontWeight: 900, fontSize: 18, color: "#065f46", background: "#ecfdf5", borderColor: "#34d399" }} data-testid="doodle-celebrate-audit">
        ✅ {line}.{!moved && !out ? " All in the right trays!" : ""}{audit.practice ? " (Concy's practice trays)" : ""}
      </div>
      {trays.length > 0 && (
        <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 6, alignItems: "center" }} data-testid="doodle-celebrate-trays">
          <div style={{ fontWeight: 900, fontSize: 16, color: INK }}>🧠 Your trays now</div>
          {(["circle", "triangle"] as const).map((cls) => (
            <div key={cls} className="flex items-center gap-1 flex-wrap justify-center">
              <span style={{ fontWeight: 900, fontSize: 18, width: 26 }}>{EMOJI[cls]}</span>
              {trays.filter((c) => c.intendedClassId === cls).map((c) => <PixelThumb key={c.id} pixels={cardPixels(c)} size={34} />)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** "It moves!": the child's own plan as their painted worlds, and the record
 *  of their live board (a checked guess that moved a world, a wrong one caught). */
function PlanCelebrate({ world, projectId, taskId }: { world: DoodleWorld; projectId: string; taskId: string }) {
  const plan = world.plan;
  if (!plan) return <NotDone what="Go back and pick your worlds first." />;
  const tries = [...world.trialsByModel.values()].flat().filter((t) => t.lessonId === projectId && t.taskId === taskId);
  const moved = tries.filter((t) => t.judgment === "matches").length;
  const caught = tries.filter((t) => t.judgment === "not-what-i-drew" || t.judgment === "neither").length;
  return (
    <div className="flex flex-col gap-2 items-center" data-testid="doodle-celebrate">
      <div className="flex flex-wrap justify-center gap-2" data-testid="doodle-celebrate-plan">
        {[plan.a, plan.b].map((side) => {
          const w = WORLDS[side.world], ac = ACTIONS[side.action];
          return (
            <div key={side.classId} style={{ width: 190, height: 120, borderRadius: 14, overflow: "hidden", position: "relative", border: "3px solid #fff", boxShadow: "0 2px 8px rgba(46,16,101,.18)", background: `linear-gradient(180deg, ${w.sky[0]}, ${w.sky[1]})` }}>
              <img src={`/tiny/doodle/worlds/${w.id}.webp`} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              <span style={{ position: "absolute", left: 8, top: 6, fontWeight: 900, fontSize: 15, background: "rgba(255,255,255,.92)", borderRadius: 999, padding: "2px 8px", color: INK }}>{EMOJI[side.classId] ?? ""} → {w.emoji} {w.label}</span>
              <span aria-hidden style={{ position: "absolute", left: "50%", top: "60%", transform: "translate(-50%,-50%)", fontSize: 40 }}>{ac.emoji}</span>
            </div>
          );
        })}
      </div>
      <div style={{ ...CARD, fontWeight: 900, fontSize: 16, color: moved ? "#065f46" : MUTED }} data-testid="doodle-celebrate-moved">
        {moved ? `✅ You checked a guess and your world moved${moved > 1 ? ` ${moved} times` : ""}!` : "🕒 Your world has not moved yet."}
      </div>
      <div style={{ ...CARD, fontWeight: 900, fontSize: 16, color: caught ? "#065f46" : MUTED }} data-testid="doodle-celebrate-caught">
        {caught ? `🛑 You caught ${caught === 1 ? "a wrong guess" : `${caught} wrong guesses`}. Nothing moved.` : "🕒 No wrong guess caught yet."}
      </div>
    </div>
  );
}

/** "Ready for the Expo!": counts read from the Tricky List, never authored. */
function ExpoCelebrate({ world }: { world: DoodleWorld }) {
  const mine = world.tricky.filter((e) => e.owner === "mine");
  const list = mine.length ? mine : world.tricky;
  const n = (st: string) => list.filter((e) => e.status === st).length;
  const star = list.find((e) => e.starred);
  const starCard = star ? world.cards.get(star.cardId) : undefined;
  const plan = world.plan;
  const parts = [n("fixed") && `${n("fixed")} fixed ✅`, n("outside") && `${n("outside")} it doesn't know 🚫`, n("tricky") && `${n("tricky")} tricky 🤔`].filter(Boolean).join(", ");
  return (
    <div className="flex flex-col gap-2 items-center" data-testid="doodle-celebrate">
      {plan && (
        <div className="flex gap-2" data-testid="doodle-celebrate-worlds">
          {[plan.a, plan.b].map((side) => {
            const w = WORLDS[side.world];
            return (
              <div key={side.classId} style={{ width: 120, height: 72, borderRadius: 12, overflow: "hidden", position: "relative", border: "3px solid #fff", boxShadow: "0 2px 6px rgba(46,16,101,.18)", background: `linear-gradient(180deg, ${w.sky[0]}, ${w.sky[1]})` }}>
                <img src={`/tiny/doodle/worlds/${w.id}.webp`} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                <span style={{ position: "absolute", left: 6, top: 4, fontWeight: 900, fontSize: 13, background: "rgba(255,255,255,.92)", borderRadius: 999, padding: "1px 7px", color: INK }}>{EMOJI[side.classId] ?? ""} → {w.emoji}</span>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ ...CARD, fontWeight: 900, fontSize: 16, color: INK, textAlign: "center" }} data-testid="doodle-celebrate-list">
        🤔 Your Tricky List: {list.length} {list.length === 1 ? "tricky thing" : "tricky things"}{parts ? `: ${parts}` : ""}
      </div>
      {starCard ? (
        <div style={{ ...CARD, display: "flex", alignItems: "center", gap: 10, borderColor: "#f59e0b", background: "#fffbeb" }} data-testid="doodle-celebrate-star">
          <PixelThumb pixels={cardPixels(starCard)} size={64} />
          <span style={{ fontWeight: 900, fontSize: 16, color: "#92400e" }}>⭐ You will show this one at the Expo!</span>
        </div>
      ) : <NotDone what="Go back and star one on your Tricky List." />}
    </div>
  );
}

/** Lesson 3's recap: the child's real notebook page (DoodleTestDesigner).
 *  Referenced at render time only, so the two modules can import each other. */
function L3Notebook(props: { projectId?: string; title?: string }) {
  return <NotebookDiagram {...props} />;
}
/** Lesson 4's opening: the question saved in Lesson 3. */
function L4Bridge(props: { projectId?: string; title?: string }) {
  return <L4BridgeDiagram {...props} />;
}
/** Lesson 7's recap: the child's booth guide (DoodleBoothBoards). */
function L7Guide(props: { projectId?: string; title?: string }) {
  return <GuideDiagram {...props} />;
}

export const DOODLE_RECORD_DIAGRAMS = {
  "doodle-celebrate": Celebrate,
  "doodle-l3-notebook": L3Notebook,
  "doodle-l7-guide": L7Guide,
  "doodle-l4-bridge": L4Bridge,
};
