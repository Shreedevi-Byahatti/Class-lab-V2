// Concept registry helpers. The registry is a static JSON bundled into the
// client. Profile.concepts in the store says which IDs the student has
// unlocked + whether they've been seen yet.

import registry from "@/data/concepts/registry.json";
import type { Profile, ConceptUnlock } from "@/store";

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

export type ConceptState = "locked" | "new" | "unlocked";

// Order categories appear in tabs / grid groupings.
export const CATEGORY_ORDER: ConceptCategory[] = ["python", "gen-ai", "design", "engineering"];
const LEVEL_ORDER: Record<ConceptLevel, number> = { basic: 0, intermediate: 1, advanced: 2 };

const CONCEPTS: Concept[] = (registry as any).concepts;
const CATEGORIES: Record<ConceptCategory, CategoryMeta> = (registry as any).categories;
const BY_ID: Record<string, Concept> = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));

export function allConcepts(): Concept[] {
  return CONCEPTS;
}

export function getConcept(id: string): Concept | undefined {
  return BY_ID[id];
}

export function categoryMeta(cat: ConceptCategory): CategoryMeta {
  return CATEGORIES[cat];
}

export function conceptState(profile: Profile, id: string): ConceptState {
  const c = profile.concepts?.[id];
  if (!c) return "locked";
  return c.seenAt === null ? "new" : "unlocked";
}

export function unlockedConcept(profile: Profile, id: string): ConceptUnlock | undefined {
  return profile.concepts?.[id];
}

/** Counts {unlocked, total} per category, plus overall + new totals. */
export function categoryProgress(profile: Profile) {
  const byCat: Record<ConceptCategory, { unlocked: number; total: number; newCount: number }> = {
    python:      { unlocked: 0, total: 0, newCount: 0 },
    "gen-ai":    { unlocked: 0, total: 0, newCount: 0 },
    design:      { unlocked: 0, total: 0, newCount: 0 },
    engineering: { unlocked: 0, total: 0, newCount: 0 },
  };
  for (const c of CONCEPTS) {
    const slot = byCat[c.category];
    slot.total += 1;
    const state = conceptState(profile, c.id);
    if (state !== "locked") slot.unlocked += 1;
    if (state === "new") slot.newCount += 1;
  }
  const overall = {
    unlocked: Object.values(byCat).reduce((n, s) => n + s.unlocked, 0),
    total:    Object.values(byCat).reduce((n, s) => n + s.total, 0),
    newCount: Object.values(byCat).reduce((n, s) => n + s.newCount, 0),
  };
  return { byCat, overall };
}

/** Count of concepts currently in NEW state — drives the TopNav pulse badge. */
export function newConceptCount(profile: Profile): number {
  if (!profile.concepts) return 0;
  let n = 0;
  for (const c of Object.values(profile.concepts)) if (c.seenAt === null) n += 1;
  return n;
}

/** Sort: locked-or-unlocked together, NEW first, then by level, then title. */
export function sortForDisplay(profile: Profile, concepts: Concept[]): Concept[] {
  return [...concepts].sort((a, b) => {
    const sa = conceptState(profile, a.id);
    const sb = conceptState(profile, b.id);
    const newScore = (s: ConceptState) => (s === "new" ? 0 : s === "unlocked" ? 1 : 2);
    const ns = newScore(sa) - newScore(sb);
    if (ns !== 0) return ns;
    const lv = LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level];
    if (lv !== 0) return lv;
    return a.title.localeCompare(b.title);
  });
}
