// Concept registry helpers. The registry is a static JSON bundled into the
// client; live concept progress is DERIVED from the store's completed-task
// state, no concept progress is persisted on its own. Refresh-project
// resets fall through naturally because resetProject() already clears that
// project's completedTaskIds.
//
// Pedagogical model:
//   • Every task in every project tags ≥ 1 concept (task.conceptIds[]).
//   • A concept's MASTERY = completed-teaching-tasks ÷ total-teaching-tasks
//     across the WHOLE system (global aggregate). So mastery stays honest
//     as more projects come online that teach the same concept.
//   • Status thresholds:
//        locked      , no project yet teaches it (catalog preview)
//        new         , taught, but kid has completed 0 teaching tasks
//        in-progress , completed ≥ 1, < MASTERY_PCT
//        mastered    , completed ÷ total ≥ MASTERY_PCT
//   • Refresh project → resetProject() clears that project's
//     completedTaskIds → the concept's count drops naturally for the
//     student. No extra wiring.

import registry from "@/data/concepts/registry.json";

// DERIVED from the registry, never hand-listed. On 2026-08-16 three maths
// concepts shipped with category "math" while this union still named four
// categories and the registry defined four -- /concepts threw before render for
// every viewer. Typecheck could not see it because the union was written by
// hand and the JSON is imported with an `as` cast, so the two were free to
// disagree. Keyed off the data, a category present in registry.json is legal
// automatically, and one used but never defined cannot compile.
export type ConceptCategory = keyof typeof registry.categories;
export type ConceptLevel = "basic" | "intermediate" | "advanced";

export type Concept = {
  id: string;
  title: string;
  category: ConceptCategory;
  level: ConceptLevel;
  icon: string;
  summary: string;
  body: string;
  /** Common Core standard codes this concept maps to. METADATA ONLY — no UI
   *  reads this field; it is for curriculum audit / reporting, not child- or
   *  teacher-facing. Optional (only tagged where a mapping is confirmed). */
  ccss?: string[];
};

export type CategoryMeta = {
  label: string;
  icon: string;
  tint: string;
};

/** Status used to drive card visuals + ConceptsPage header counters.
 *  Replaces the old MasteryTier (introduced / practiced / mastered) +
 *  ConceptState (locked / new / unlocked) split. */
export type ConceptStatus = "locked" | "new" | "in-progress" | "mastered";

/** Fraction of total teaching tasks completed to count as Mastered. */
export const MASTERY_PCT = 0.8;

// Also derived. The hand-listed version of this array is what caused the SECOND
// crash site on 2026-08-16: categoryProgress built its byCat map from it, so a
// category missing here meant byCat[c.category] was undefined and `slot.total
// += 1` threw. Sourced from the registry it cannot fall behind the data.
export const CATEGORY_ORDER = Object.keys(
  (registry as { categories: Record<string, CategoryMeta> }).categories,
) as ConceptCategory[];
const LEVEL_ORDER: Record<ConceptLevel, number> = { basic: 0, intermediate: 1, advanced: 2 };

const CONCEPTS: Concept[] = (registry as { concepts: Concept[] }).concepts;
const CATEGORIES: Record<ConceptCategory, CategoryMeta> = (registry as { categories: Record<ConceptCategory, CategoryMeta> }).categories;
const BY_ID: Record<string, Concept> = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));

// ── Project → concept index (built at module init) ───────────────────────
// Fed by a build-time-generated thin slice ({id, tasks:[{id, conceptIds}]} for
// each SHIPPED project) written by scripts/gen-concept-index.mjs. We used to
// import.meta.glob every project JSON with { eager: true } here, but that
// inlined ~114 KB gz of FULL lesson JSON into the main bundle (concepts.ts is
// on the TopNav path, so every page paid it) AND defeated the per-lesson
// dynamic import()s. The generator gates to index.json (the shipped catalog),
// so parked/legacy files (magic-pet, robot-home, superhero-comic) can't inflate
// the concept catalog. `pnpm validate:lessons` fails if this file drifts.
import conceptIndex from "@/data/concept-index.generated.json";

const CONCEPTS_IN_SYSTEM = new Set<string>();
const TEACHING_TASKS_BY_CONCEPT: Record<string, Set<string>> = {};
for (const proj of conceptIndex as { id: string; tasks: { id: string; conceptIds?: string[] }[] }[]) {
  for (const task of proj.tasks ?? []) {
    for (const cid of task.conceptIds ?? []) {
      CONCEPTS_IN_SYSTEM.add(cid);
      // Qualify by project so identically-named tasks in different lessons
      // (e.g. both Tiny L1 and L2 have `quick-check`/`big-check`/`you-did-it`)
      // don't collide, a bare id would leak L2's mastery credit to an L1-only
      // kid and undercount denominators.
      (TEACHING_TASKS_BY_CONCEPT[cid] ??= new Set()).add(`${proj.id}::${task.id}`);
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

/** Shown when a concept names a category the registry does not define. */
const UNKNOWN_CATEGORY: CategoryMeta = { label: "Concept", icon: "•", tint: "currentColor" };

export function categoryMeta(cat: ConceptCategory): CategoryMeta {
  // Never return undefined. /concepts went down in production because three
  // maths concepts shipped with category "math" before that category existed,
  // and ConceptCard read .icon straight off the result. The registry is cast
  // with `as` at import, so the compiler cannot catch that mismatch -- this
  // fallback is the only thing standing between a content typo and a blank page.
  return CATEGORIES[cat] ?? UNKNOWN_CATEGORY;
}

export function isConceptInSystem(id: string): boolean {
  return CONCEPTS_IN_SYSTEM.has(id);
}

// ── Completed-task set, derived from the store's projects slice ──────────

/** Flatten every project's completedTaskIds into one Set, qualified by
 *  projectId (`${projectId}::${taskId}`) to match TEACHING_TASKS_BY_CONCEPT ,
 *  so a completed task only credits the concept in ITS OWN lesson, never a
 *  same-named task in another. Compute once per render (useMemo on
 *  `state.projects`) and pass it to the helpers below. */
export function completedTaskIdSet(
  projects: Record<string, { completedTaskIds?: string[] }>,
): Set<string> {
  const s = new Set<string>();
  for (const [projectId, p] of Object.entries(projects)) {
    for (const tid of p.completedTaskIds ?? []) s.add(`${projectId}::${tid}`);
  }
  return s;
}

// ── Per-concept progress ──────────────────────────────────────────────────

export type ConceptProgress = {
  status: ConceptStatus;
  completed: number; // tasks teaching this concept that the kid has done
  total:     number; // tasks teaching this concept across ALL shipped projects
  pct:       number; // 0..1
};

/** Derive a concept's live progress from the kid's completed-task set.
 *  This is the ONE function the UI should call to render a concept; it
 *  encodes the model end-to-end. */
export function conceptProgress(
  completedTaskIds: Set<string>,
  id: string,
): ConceptProgress {
  const teachers = TEACHING_TASKS_BY_CONCEPT[id];
  const total = teachers?.size ?? 0;
  if (total === 0) {
    // Concept exists in the registry but no project yet teaches it.
    return { status: "locked", completed: 0, total: 0, pct: 0 };
  }
  let completed = 0;
  for (const t of teachers!) if (completedTaskIds.has(t)) completed += 1;
  const pct = completed / total;
  let status: ConceptStatus;
  if (completed === 0)      status = "new";
  else if (pct >= MASTERY_PCT) status = "mastered";
  else                      status = "in-progress";
  return { status, completed, total, pct };
}

/** Back-compat: some call sites only care about the 3-state label without
 *  the count. Thin wrapper. */
export function conceptState(
  completedTaskIds: Set<string>,
  id: string,
): ConceptStatus {
  return conceptProgress(completedTaskIds, id).status;
}

// ── Aggregations for the Concepts page header / TopNav badge ─────────────

type CatSlot = {
  total: number;
  mastered: number;
  inProgress: number;
  newCount: number;
  locked: number;
};

/** Per-category and overall status counters for the Concepts page header. */
export function categoryProgress(completedTaskIds: Set<string>) {
  const empty = (): CatSlot => ({ total: 0, mastered: 0, inProgress: 0, newCount: 0, locked: 0 });
  // Derived from CATEGORY_ORDER, never hand-listed. This was a hardcoded map of
  // four categories, so the first maths concept made byCat["math"] undefined and
  // the `slot.total += 1` below threw before the page rendered a single tile.
  const byCat = Object.fromEntries(
    CATEGORY_ORDER.map((c) => [c, empty()]),
  ) as Record<ConceptCategory, CatSlot>;
  for (const c of CONCEPTS) {
    // A category outside CATEGORY_ORDER still gets counted rather than crashing.
    const slot = (byCat[c.category] ??= empty());
    slot.total += 1;
    switch (conceptProgress(completedTaskIds, c.id).status) {
      case "mastered":    slot.mastered   += 1; break;
      case "in-progress": slot.inProgress += 1; break;
      case "new":         slot.newCount   += 1; break;
      case "locked":      slot.locked     += 1; break;
    }
  }
  const overall = (Object.keys(byCat) as ConceptCategory[]).reduce<CatSlot>(
    (acc, k) => {
      const s = byCat[k];
      return {
        total:      acc.total      + s.total,
        mastered:   acc.mastered   + s.mastered,
        inProgress: acc.inProgress + s.inProgress,
        newCount:   acc.newCount   + s.newCount,
        locked:     acc.locked     + s.locked,
      };
    },
    empty(),
  );
  return { byCat, overall };
}

/** TopNav pulse badge, counts NEW concepts (concept available, kid hasn't
 *  started any teaching task yet). In-progress and mastered don't pulse. */
export function newConceptCount(completedTaskIds: Set<string>): number {
  let n = 0;
  for (const c of CONCEPTS) {
    if (conceptProgress(completedTaskIds, c.id).status === "new") n += 1;
  }
  return n;
}

/** Concepts each shipped lesson teaches (from the same generated index). */
const CONCEPTS_BY_PROJECT: Record<string, Set<string>> = {};
for (const proj of conceptIndex as { id: string; tasks: { id: string; conceptIds?: string[] }[] }[]) {
  const set = (CONCEPTS_BY_PROJECT[proj.id] ??= new Set());
  for (const task of proj.tasks ?? []) for (const cid of task.conceptIds ?? []) set.add(cid);
}

/** The TopNav badge for a CHILD: NEW concepts (the same "new" status as
 *  `newConceptCount`) counted only among the concepts the given lessons teach,
 *  i.e. the lessons the child's room opened. `newConceptCount` counts every
 *  concept in the catalogue (107 for a Grades 3-5 child), which is the
 *  teacher's number, not a child's. Unknown lesson ids count nothing. */
export function newConceptCountFor(completedTaskIds: Set<string>, lessonIds: Iterable<string>): number {
  const ids = new Set<string>();
  for (const pid of lessonIds) for (const cid of CONCEPTS_BY_PROJECT[pid] ?? []) ids.add(cid);
  let n = 0;
  for (const cid of ids) {
    if (BY_ID[cid] && conceptProgress(completedTaskIds, cid).status === "new") n += 1;
  }
  return n;
}

/** Sort order: in-progress (needs attention) → new (just discovered) →
 *  mastered (done) → locked (catalog preview). Within a band: basic level
 *  first, then title. */
export function sortForDisplay(
  completedTaskIds: Set<string>,
  concepts: Concept[],
): Concept[] {
  const STATUS_ORDER: Record<ConceptStatus, number> = {
    "in-progress": 0, new: 1, mastered: 2, locked: 3,
  };
  return [...concepts].sort((a, b) => {
    const sa = STATUS_ORDER[conceptProgress(completedTaskIds, a.id).status];
    const sb = STATUS_ORDER[conceptProgress(completedTaskIds, b.id).status];
    if (sa !== sb) return sa - sb;
    const lv = LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level];
    if (lv !== 0) return lv;
    return a.title.localeCompare(b.title);
  });
}
