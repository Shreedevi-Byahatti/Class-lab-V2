// Concept registry helpers. The registry is a static JSON bundled into the
// client; live concept progress is DERIVED from the store's completed-task
// state — no concept progress is persisted on its own. Refresh-project
// resets fall through naturally because resetProject() already clears that
// project's completedTaskIds.
//
// Pedagogical model:
//   • Every task in every project tags ≥ 1 concept (task.conceptIds[]).
//   • A concept's MASTERY = completed-teaching-tasks ÷ total-teaching-tasks
//     across the WHOLE system (global aggregate). So mastery stays honest
//     as more projects come online that teach the same concept.
//   • Status thresholds:
//        locked       — no project yet teaches it (catalog preview)
//        new          — taught, but kid has completed 0 teaching tasks
//        in-progress  — completed ≥ 1, < MASTERY_PCT
//        mastered     — completed ÷ total ≥ MASTERY_PCT
//   • Refresh project → resetProject() clears that project's
//     completedTaskIds → the concept's count drops naturally for the
//     student. No extra wiring.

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

/** Status used to drive card visuals + ConceptsPage header counters.
 *  Replaces the old MasteryTier (introduced / practiced / mastered) +
 *  ConceptState (locked / new / unlocked) split. */
export type ConceptStatus = "locked" | "new" | "in-progress" | "mastered";

/** Fraction of total teaching tasks completed to count as Mastered. */
export const MASTERY_PCT = 0.8;

export const CATEGORY_ORDER: ConceptCategory[] = ["python", "gen-ai", "design", "engineering"];
const LEVEL_ORDER: Record<ConceptLevel, number> = { basic: 0, intermediate: 1, advanced: 2 };

const CONCEPTS: Concept[] = (registry as { concepts: Concept[] }).concepts;
const CATEGORIES: Record<ConceptCategory, CategoryMeta> = (registry as { categories: Record<ConceptCategory, CategoryMeta> }).categories;
const BY_ID: Record<string, Concept> = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));

// ── Project → concept index (built at module init) ───────────────────────
// Eagerly imports every project JSON in data/projects/, then keeps ONLY the
// ones listed in index.json (the SHIPPED catalog). Parked/legacy/future
// project files (magic-pet, robot-home, the v1 robo-big-day-out, the WIP
// superhero-comic) live in the repo but are NOT visible to students — they
// must not inflate the concept catalog either, or kids see NEW badges for
// concepts no shipped project actually teaches.
type ProjectShape = {
  id?: string;
  tasks?: { id: string; conceptIds?: string[] }[];
};
const PROJECT_MODULES = import.meta.glob<{ default: ProjectShape }>(
  "@/data/projects/*.json",
  { eager: true },
);
import projectIndex from "@/data/projects/index.json";
const SHIPPED_PROJECT_IDS = new Set(projectIndex as string[]);

const CONCEPTS_IN_SYSTEM = new Set<string>();
const TEACHING_TASKS_BY_CONCEPT: Record<string, Set<string>> = {};
for (const [path, mod] of Object.entries(PROJECT_MODULES)) {
  const proj = mod.default;
  // index.json is itself globbed (it ends in .json) but isn't a project —
  // skip it. Otherwise gate on the project's id matching the shipped list,
  // falling back to the filename when the JSON omits an id field.
  if (path.endsWith("/index.json")) continue;
  const idFromFile = path.split("/").pop()?.replace(/\.json$/, "");
  const projectId = proj.id ?? idFromFile ?? "";
  if (!SHIPPED_PROJECT_IDS.has(projectId)) continue;

  for (const task of proj.tasks ?? []) {
    for (const cid of task.conceptIds ?? []) {
      CONCEPTS_IN_SYSTEM.add(cid);
      // Qualify by project so identically-named tasks in different lessons
      // (e.g. both Tiny L1 and L2 have `quick-check`/`big-check`/`you-did-it`)
      // don't collide — a bare id would leak L2's mastery credit to an L1-only
      // kid and undercount denominators.
      (TEACHING_TASKS_BY_CONCEPT[cid] ??= new Set()).add(`${projectId}::${task.id}`);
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

export function isConceptInSystem(id: string): boolean {
  return CONCEPTS_IN_SYSTEM.has(id);
}

// ── Completed-task set, derived from the store's projects slice ──────────

/** Flatten every project's completedTaskIds into one Set, qualified by
 *  projectId (`${projectId}::${taskId}`) to match TEACHING_TASKS_BY_CONCEPT —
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
  const byCat: Record<ConceptCategory, CatSlot> = {
    python: empty(), "gen-ai": empty(), design: empty(), engineering: empty(),
  };
  for (const c of CONCEPTS) {
    const slot = byCat[c.category];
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

/** TopNav pulse badge — counts NEW concepts (concept available, kid hasn't
 *  started any teaching task yet). In-progress and mastered don't pulse. */
export function newConceptCount(completedTaskIds: Set<string>): number {
  let n = 0;
  for (const c of CONCEPTS) {
    if (conceptProgress(completedTaskIds, c.id).status === "new") n += 1;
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
