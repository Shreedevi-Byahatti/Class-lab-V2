/**
 * localStorage-backed zustand persist storage that DEFERS the expensive
 * JSON.stringify + write behind a trailing debounce (moved out of store.ts so
 * the quota path can be tested headless: throttledStorage.test.ts).
 *
 * Zustand's default runs a full stringify of the partialized state, which
 * includes the whole `projects` map, on EVERY set(). The in-memory store stays
 * synchronous; only the localStorage backup is throttled. A trailing flush on
 * tab hide/close means no writes are lost on normal navigation.
 *
 * QUOTA (D8). When setItem throws (quota full), the PREVIOUS value stays in
 * localStorage, so a reload would restore stale work. Before R0 the one retry
 * slimmed `state.appLabProjects`, but the persisted value is
 * `{ state: { projects: { <id>: { appLabProjects } } } }` (store.ts
 * partialize), so the check never matched and the retry never ran. The ladder
 * below slims what is actually there, most-disposable first, and writes the
 * latest state at the first level that fits:
 *   1. strip every lastPdf dataUrl (MB-scale base64; the bytes already live in
 *      the saved Output asset), keeping the {name, ts} ref;
 *   2. also cap chatMessages at the last 30 (the same cap the server copy
 *      uses) and drop the unused designCanvases;
 * Nothing the child authored for progress (code, completed steps, ledgers) is
 * removed. If even level 2 does not fit, the failure is reported to
 * `onQuotaFailure` so the caller can surface it.
 */
import type { PersistStorage, StorageValue } from "zustand/middleware";

type AnyRecord = Record<string, any>;

function stripPdf(al: AnyRecord | undefined): AnyRecord | undefined {
  return al?.lastPdf?.dataUrl ? { ...al, lastPdf: { name: al.lastPdf.name, ts: al.lastPdf.ts } } : al;
}

function slimAppLab(map: AnyRecord | undefined): AnyRecord | undefined {
  if (!map || typeof map !== "object") return map;
  return Object.fromEntries(Object.entries(map).map(([id, al]) => [id, stripPdf(al as AnyRecord)]));
}

/** Level 1 or 2 slimming of a persisted `{ state, version }` value. Pure. */
export function slimPersistedValue<V>(value: V, level: 1 | 2): V {
  const v = value as AnyRecord;
  const st = v?.state as AnyRecord | undefined;
  if (!st || typeof st !== "object") return value;
  const projects = st.projects && typeof st.projects === "object"
    ? Object.fromEntries(
        Object.entries(st.projects as AnyRecord).map(([id, p]) => {
          if (!p || typeof p !== "object") return [id, p];
          const next: AnyRecord = { ...p, appLabProjects: slimAppLab(p.appLabProjects) };
          if (level >= 2) {
            if (Array.isArray(p.chatMessages)) next.chatMessages = p.chatMessages.slice(-30);
            if (p.designCanvases) next.designCanvases = {};
          }
          return [id, next];
        }),
      )
    : st.projects;
  return {
    ...v,
    state: {
      ...st,
      projects,
      // a flat legacy shape, if any old blob still carries one
      ...(st.appLabProjects ? { appLabProjects: slimAppLab(st.appLabProjects) } : {}),
    },
  } as V;
}

export type ThrottleHooks = {
  /** register the hide/close flush (pagehide + visibilitychange:hidden in the browser) */
  onHide?: (flush: () => void) => void;
  onQuotaFailure?: (name: string) => void;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (t: unknown) => void;
};

export function makeThrottledStorage<S>(
  base: PersistStorage<S>,
  ms = 400,
  hooks: ThrottleHooks = {},
): PersistStorage<S> & { flush(): void } {
  const setTimer = hooks.setTimer ?? ((fn, t) => setTimeout(fn, t));
  const clearTimer = hooks.clearTimer ?? ((t) => clearTimeout(t as ReturnType<typeof setTimeout>));
  let timer: unknown = null;
  let pending: { name: string; value: StorageValue<S> } | null = null;
  const flush = () => {
    if (timer != null) { clearTimer(timer); timer = null; }
    if (!pending) return;
    const { name, value } = pending;
    // Clear BEFORE writing: if setItem throws (quota), a still-set `pending`
    // would re-throw on every later set() and stall the backup forever.
    pending = null;
    const attempts: StorageValue<S>[] = [value, slimPersistedValue(value, 1), slimPersistedValue(value, 2)];
    for (const attempt of attempts) {
      try {
        base.setItem(name, attempt);
        return;
      } catch {
        /* quota: try the next, slimmer copy */
      }
    }
    console.warn("[store] localStorage backup skipped: quota exceeded even after slimming");
    hooks.onQuotaFailure?.(name);
  };
  hooks.onHide?.(flush);
  return {
    getItem: (name) => base.getItem(name),
    setItem: (name, value) => {
      pending = { name, value };
      if (timer != null) clearTimer(timer);
      timer = setTimer(flush, ms);
    },
    removeItem: (name) => {
      if (timer != null) { clearTimer(timer); timer = null; }
      pending = null;
      base.removeItem(name);
    },
    flush,
  };
}
