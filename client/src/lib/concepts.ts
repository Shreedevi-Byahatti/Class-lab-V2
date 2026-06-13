// Concept registry helpers. The registry is a static JSON bundled into the
// client; the LIVE state of a concept is now derived purely from:
//   - whether ANY project in the system (the project JSONs in data/projects)
//     teaches the concept  → "unlocked"  (else: "locked", catalog-only)
//   - whether the kid has completed ANY task that teaches it → "unlocked"
//     (else: "new")
//
// Pedagogical model the rewrite implements (user-stated):
//   "All concepts that any of our shipped projects teach should be
//    readable by every student, no per-step gating. The NEW badge falls
//    off once the kid completes a task that teaches that concept."
//
// Mastery tiers (introduced/practiced/mastered) were removed — concepts
// are flat: locked / new / unlocked. profile.concepts is no longer the
// source of truth; the store's `projects[*].completedTaskIds` is.

import registry from "@/data/concepts/registry.json";

export type ConceptCategory = "python" | "gen-ai" | "design" | "engineering";
export type ConceptLevel = "basic" | "intermediate" | "advanced";

export type Concept = {
  id: string;
  title: string;
  category: ConceptCategory;
  level: ConceptLevel;
  icon: string;
  summary: string;
  body: string;
};

export type CategoryMeta = {
  label: string;
  icon: string;
  tint: string;
};

/** Card state — the only three states a card can be in.
 *  Mastery tiers were removed; "unlocked" is the only "have it" state. */
export type ConceptState = "locked" | "new" | "unlocked";

// Order categories appear in tabs / grid groupings.
export const CATEGORY_ORDER: ConceptCategory[] = ["python", "gen-ai", "design", "engineering"];
const LEVEL_ORDER: Record<ConceptLevel, number> = { basic: 0, intermediate: 1, advanced: 2 };

const CONCEPTS: Concept[] = (registry as { concepts: Concept[] }).concepts;
const CATEGORIES: Record<ConceptCategory, CategoryMeta> = (registry as { categories: Record<ConceptCategory, CategoryMeta> }).categories;
const BY_ID: Record<string, Concept> = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));

// ── Project → concept index ───────────────────────────────────────────────
// Built once at module init by eagerly importing every project JSON. We
// derive two static maps:
//   CONCEPTS_IN_SYSTEM    : Set<conceptId>          — any concept any project teaches
//   TASKS_TEACHING_CONCEPT: Record<conceptId, Set<taskId>>
// The second is used to answer "has the kid completed any teaching task?"
// without needing per-render lesson loads.
type ProjectShape = {
  id?: string;
  tasks?: { id: string; conceptIds?: string[] }[];
};
const PROJECT_MODULES = import.meta.glob<{ default: ProjectShape }>(
  "@/data/projects/*.json",
  { eager: true },
);

const CONCEPTS_IN_SYSTEM = new Set<string>();
const TASKS_TEACHING_CONCEPT: Record<string, Set<string>> = {};
for (const mod of Object.values(PROJECT_MODULES)) {
  const proj = mod.default;
  for (const task of proj.tasks ?? []) {
    for (const cid of task.conceptIds ?? []) {
      CONCEPTS_IN_SYSTEM.add(cid);
      (TASKS_TEACHING_CONCEPT[cid] ??= new Set()).add(task.id);
    }
  }
}

// ── Public catalog accessors ──────────────────────────────────────────────

export function allConcepts(): Concept[] {
  return CONCEPTS;
}

export function getConcept(id: string): Concept | undefined {
  return BY_ID[id];
}

export function categoryMeta(cat: ConceptCategory): CategoryMeta {
  return CATEGORIES[cat];
}

/** True iff the concept is referenced by ANY project the system currently
 *  ships. Concepts in the registry that no project yet teaches stay "locked"
 *  in the catalog — they're a coming-soon preview. */
export function isConceptInSystem(id: string): boolean {
  return CONCEPTS_IN_SYSTEM.has(id);
}

// ── Per-student progress ──────────────────────────────────────────────────
//
// The signature changes vs the old API: helpers now take a `completedTaskIds`
// Set (a flat union of every task the kid has completed across every project).
// Build it once per render with `completedTaskIdSet(state.projects)` and pass
// it in — cheaper than recomputing inside each helper and keeps the helpers
// pure.

/** Flatten projects → one Set of every taskId the kid has completed. Memoize
 *  at the call site to avoid recomputing each card. */
export function completedTaskIdSet(
  projects: Record<string, { completedTaskIds?: string[] }>,
): Set<string> {
  const s = new Set<string>();
  for (const p of Object.values(projects)) {
    for (const tid of p.completedTaskIds ?? []) s.add(tid);
  }
  return s;
}

/** True iff at least one completed task teaches this concept. Drives the
 *  "is the NEW badge gone" question. */
export function hasMasteredConcept(
  completedTaskIds: Set<string>,
  conceptId: string,
): boolean {
  const teachers = TASKS_TEACHING_CONCEPT[conceptId];
  if (!teachers) return false;
  for (const t of teachers) if (completedTaskIds.has(t)) return true;
  return false;
}

/** Three-state card label.
 *    locked   — no project teaches it yet (catalog preview)
 *    new      — taught by a project, but no completed task has covered it
 *    unlocked — taught + the kid has completed at least one teaching task
 */
export function conceptState(
  completedTaskIds: Set<string>,
  id: string,
): ConceptState {
  if (!isConceptInSystem(id)) return "locked";
  return hasMasteredConcept(completedTaskIds, id) ? "unlocked" : "new";
}

// ── Aggregations for the Concepts page header / TopNav badge ─────────────

type CatSlot = {
  total: number;
  unlocked: number; // unlocked OR new (i.e. taught by some project)
  newCount: number; // new ONLY
};

/** Per-category and overall counters for the Concepts page header. */
export function categoryProgress(completedTaskIds: Set<string>) {
  const empty = (): CatSlot => ({ total: 0, unlocked: 0, newCount: 0 });
  const byCat: Record<ConceptCategory, CatSlot> = {
    python: empty(), "gen-ai": empty(), design: empty(), engineering: empty(),
  };
  for (const c of CONCEPTS) {
    const slot = byCat[c.category];
    slot.total += 1;
    const st = conceptState(completedTaskIds, c.id);
    if (st !== "locked") slot.unlocked += 1;
    if (st === "new")    slot.newCount += 1;
  }
  const overall = (Object.keys(byCat) as ConceptCategory[]).reduce<CatSlot>(
    (acc, k) => {
      const s = byCat[k];
      return {
        total:    acc.total + s.total,
        unlocked: acc.unlocked + s.unlocked,
        newCount: acc.newCount + s.newCount,
      };
    },
    empty(),
  );
  return { byCat, overall };
}

/** Count of concepts currently in NEW state — drives the TopNav pulse badge.
 *  Only NEW (unlocked + uncompleted), not locked-catalog entries. */
export function newConceptCount(completedTaskIds: Set<string>): number {
  let n = 0;
  for (const c of CONCEPTS) {
    if (conceptState(completedTaskIds, c.id) === "new") n += 1;
  }
  return n;
}

/** Sort order: NEW first → unlocked → locked (still-to-unlock catalog).
 *  Within a band, basic-level first, then title. */
export function sortForDisplay(
  completedTaskIds: Set<string>,
  concepts: Concept[],
): Concept[] {
  const STATE_ORDER: Record<ConceptState, number> = { new: 0, unlocked: 1, locked: 2 };
  return [...concepts].sort((a, b) => {
    const sa = STATE_ORDER[conceptState(completedTaskIds, a.id)];
    const sb = STATE_ORDER[conceptState(completedTaskIds, b.id)];
    if (sa !== sb) return sa - sb;
    const lv = LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level];
    if (lv !== 0) return lv;
    return a.title.localeCompare(b.title);
  });
}
