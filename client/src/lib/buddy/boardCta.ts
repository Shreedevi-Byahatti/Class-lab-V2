/** What a Studio board tells its frame (LabBoardChrome): its steps, for the
 *  layer under the title, and its forward and back moves, for the bottom
 *  band. The band moves inside the board; the side rail's Next completes the
 *  lesson step, and boards never put anything there (Suneet, 2026-10-29: "Next
 *  is for complete activity completion, you've mixed the interaction").
 *  A forward move that is not ready yet says what to do ("Pick a rule first"). */
import { useEffect, useRef, useSyncExternalStore } from "react";
import type { ChromeStep } from "@/components/workspace/LabBoardChrome";

/** `finish`: this move leaves the board (drawn green, like LabConcepts' last button). */
export type BoardCta = { label: string; disabled?: boolean; onClick: () => void; back?: () => void; finish?: boolean };
export type BoardSteps = { steps: ChromeStep[]; at: number; onBack?: (i: number) => void };
type Entry = { cta?: BoardCta | null; steps?: BoardSteps | null };
const byTask = new Map<string, Entry>();
let version = 0;
const listeners = new Set<() => void>();
const emit = () => { version++; listeners.forEach((l) => l()); };
const patch = (taskId: string, e: Entry) => { byTask.set(taskId, { ...byTask.get(taskId), ...e }); emit(); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function setBoardCta(taskId: string, cta: BoardCta | null) { patch(taskId, { cta }); }
/** The board's current forward move for this step, or null. */
export function useBoardCta(taskId: string | undefined): BoardCta | null {
  useSyncExternalStore(subscribe, () => version, () => 0);
  return (taskId && byTask.get(taskId)?.cta) || null;
}
/** The board's own steps for this step, or null (the frame then shows Look · Do · Check). */
export function useBoardStepsOf(taskId: string | undefined): BoardSteps | null {
  useSyncExternalStore(subscribe, () => version, () => 0);
  return (taskId && byTask.get(taskId)?.steps) || null;
}

/** A board declares its current forward move (and, optionally, its back move).
 *  The handlers may change every render; only the label, the disabled state
 *  and whether back exists re-publish. */
export function useStepCta(taskId: string, cta: { label: string; disabled?: boolean; onClick?: () => void; back?: () => void; finish?: boolean } | null) {
  const click = useRef(cta?.onClick);
  click.current = cta?.onClick;
  const back = useRef(cta?.back);
  back.current = cta?.back;
  const label = cta?.label ?? null;
  const disabled = !!cta?.disabled || !cta?.onClick;
  const hasBack = !!cta?.back;
  const finish = !!cta?.finish;
  useEffect(() => {
    setBoardCta(taskId, label ? { label, disabled, finish, onClick: () => click.current?.(), back: hasBack ? () => back.current?.() : undefined } : null);
  }, [taskId, label, disabled, hasBack, finish]);
  useEffect(() => () => setBoardCta(taskId, null), [taskId]);
}

/** A board declares its steps (shown under the title). */
export function useBoardSteps(taskId: string, steps: ChromeStep[] | null, at: number, onBack?: (i: number) => void) {
  const backRef = useRef(onBack);
  backRef.current = onBack;
  const key = steps ? steps.map((s) => s.label).join("|") : null;
  const hasBack = !!onBack;
  useEffect(() => {
    patch(taskId, { steps: steps ? { steps, at, onBack: hasBack ? (i) => backRef.current?.(i) : undefined } : null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, key, at, hasBack]);
  useEffect(() => () => patch(taskId, { steps: null }), [taskId]);
}
