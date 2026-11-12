/**
 * The celebrations, switched on for a whole lesson (`celebrations: true`, Teach the Machine L1-L5 first; Suneet
 * 2026-11-13). It WATCHES instead of being wired into every part, so every other lesson is untouched:
 *   - a right answer: any tile, quiz answer or answer button that turns "right" (data-tile-state, data-quiz-state,
 *     data-choice-tone) gets the burst where it is + the right chime. Several turning right at once (a board
 *     showing all its answers at the end) celebrate once.
 *   - all done: a board step WON or a quiz step COMPLETED (the store, the one source of "finished") gets the
 *     confetti + the all-done run. A slide step that is only read never celebrates.
 * Only changes AFTER the page opened count: reopening a finished step stays quiet. Wrong answers: never.
 * Sound follows Settings → Sound (lib/sfx MUTE); reduced motion drops the decoration (Burst / DoneConfetti).
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useStore } from "@/store";
import { playAllDone, playRightChime } from "@/lib/sfx";
import { isBoardStep, questionBeats } from "@/lib/stepGate";
import { Burst, DoneConfetti } from "./Celebrate";

type TaskLike = { id: string; stageType?: string; theory?: { beats?: { options?: unknown[] }[] } };
const WATCHED = ["data-tile-state", "data-quiz-state", "data-choice-tone", "data-feedback-strip"];
/** a verdict the watcher celebrates: a tile/answer turning "right", or the player's strip turning "correct" (a board
 *  whose right answer moves it on shows its verdict ONLY in the strip, e.g. Lesson 1's "Does not fit") */
const isRight = (v: string | null) => v === "right" || v === "correct";

export function CelebrateWatcher({ projectId, tasks }: { projectId: string; tasks: TaskLike[] }) {
  const [bursts, setBursts] = useState<{ id: number; rect: DOMRect }[]>([]);
  const [doneFire, setDoneFire] = useState(0);
  const lastRight = useRef(0);
  const seq = useRef(0);

  // 1 · a right answer, wherever it turns right, and only just after the child did something (a tap or a key):
  //     reopening a finished board redraws its green strip and must stay quiet
  useEffect(() => {
    let lastAct = -1e9;
    const act = () => { lastAct = performance.now(); };
    window.addEventListener("pointerdown", act, true);
    window.addEventListener("keydown", act, true);
    const fire = (el: HTMLElement, burst: boolean) => {
      const now = performance.now();
      if (now - lastAct > 1500) return;
      if (now - lastRight.current < 250) return; // a tile and its strip, or several answers at once: one celebration
      lastRight.current = now;
      playRightChime();
      if (!burst) return;
      const id = ++seq.current;
      setBursts((b) => [...b, { id, rect: el.getBoundingClientRect() }]);
      window.setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 900);
    };
    const obs = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "attributes") {
          const el = r.target as HTMLElement;
          if (!isRight(el.getAttribute(r.attributeName!)) || isRight(r.oldValue)) continue;
          fire(el, r.attributeName !== "data-feedback-strip");
        } else {
          for (const n of Array.from(r.addedNodes)) {
            if (!(n instanceof HTMLElement)) continue;
            const strip = n.matches("[data-feedback-strip]") ? n : n.querySelector<HTMLElement>("[data-feedback-strip]");
            if (strip && isRight(strip.getAttribute("data-feedback-strip"))) fire(strip, false);
          }
        }
      }
    });
    obs.observe(document.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: WATCHED });
    return () => { obs.disconnect(); window.removeEventListener("pointerdown", act, true); window.removeEventListener("keydown", act, true); };
  }, []);

  // 2 · all done: a board won or a quiz completed, after the page opened
  const won = useStore((s) => s.projects[projectId]?.wonTaskIds);
  const completed = useStore((s) => s.projects[projectId]?.completedTaskIds);
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const all = new Set([...(won ?? []), ...(completed ?? [])]);
    if (seen.current === null) { seen.current = all; return; }
    const fresh = [...all].filter((id) => !seen.current!.has(id));
    seen.current = all;
    const finished = fresh.some((id) => { const t = tasks.find((x) => x.id === id); return !!t && (isBoardStep(t) || questionBeats(t).length > 0); });
    if (!finished) return;
    // after the last right chime, not over it
    window.setTimeout(() => { playAllDone(); setDoneFire((f) => f + 1); }, 320);
  }, [won, completed, tasks]);

  return createPortal(
    <>
      {bursts.map((b) => (
        <span key={b.id} aria-hidden className="pointer-events-none" style={{ position: "fixed", left: b.rect.left, top: b.rect.top, width: b.rect.width, height: b.rect.height, zIndex: 400 }}>
          <Burst />
        </span>
      ))}
      {doneFire ? <span aria-hidden className="pointer-events-none" style={{ position: "fixed", inset: 0, zIndex: 400 }}><DoneConfetti fire={doneFire} /></span> : null}
    </>,
    document.body,
  );
}
