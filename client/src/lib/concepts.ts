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
/** Mastery progression, orthogonal to NEW/seen state. Drives the visual tier
 *  (silver/gold star, mascot's celebrated variant). */
export type MasteryTier = "locked" | "introduced" | "practiced" | "mastered";

/** Number of distinct projects required to reach each mastery tier. */
export const MASTERY_THRESHOLD = {
  introduced: 1,
  practiced:  2,
  mastered:   3,
} as const;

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
  // Untouched concepts are 'locked' on the global Concepts page so the
  // catalog actually shows progress — kids can SEE the locked stickers
  // they're about to unlock as they ship projects. (Inside a project
  // workspace, LabConcepts / TheoryPopup pass alwaysOpen=true to
  // ConceptDetail so the lock screen never blocks read-ahead within
  // the active lesson — see ConceptDetail.tsx.)
  if (!c) return "locked";
  return c.seenAt === null ? "new" : "unlocked";
}

/** Mastery tier from the count of DISTINCT projects that touched this concept. */
export function masteryTier(profile: Profile, id: string): MasteryTier {
  const c = profile.concepts?.[id];
  if (!c) return "locked";
  const n = c.projectIds.length;
  if (n >= MASTERY_THRESHOLD.mastered)   return "mastered";
  if (n >= MASTERY_THRESHOLD.practiced)  return "practiced";
  return "introduced";
}

export function unlockedConcept(profile: Profile, id: string): ConceptUnlock | undefined {
  return profile.concepts?.[id];
}

type CatSlot = {
  total: number;
  introduced: number;  // tier ≥ introduced (covers practiced + mastered)
  practiced:  number;  // tier ≥ practiced  (covers mastered)
  mastered:   number;
  newCount:   number;
};
/** Per-category and overall mastery counters. introduced/practiced/mastered
 *  are cumulative (mastered cards count toward practiced + introduced too) so
 *  the UI can show "X mastered · Y total touched". */
export function categoryProgress(profile: Profile) {
  const empty = (): CatSlot => ({ total: 0, introduced: 0, practiced: 0, mastered: 0, newCount: 0 });
  const byCat: Record<ConceptCategory, CatSlot> = {
    python: empty(), "gen-ai": empty(), design: empty(), engineering: empty(),
  };
  for (const c of CONCEPTS) {
    const slot = byCat[c.category];
    slot.total += 1;
    const tier = masteryTier(profile, c.id);
    if (tier !== "locked") slot.introduced += 1;
    if (tier === "practiced" || tier === "mastered") slot.practiced += 1;
    if (tier === "mastered") slot.mastered += 1;
    if (conceptState(profile, c.id) === "new") slot.newCount += 1;
  }
  const overall = (Object.keys(byCat) as ConceptCategory[]).reduce<CatSlot>(
    (acc, k) => {
      const s = byCat[k];
      return {
        total:      acc.total + s.total,
        introduced: acc.introduced + s.introduced,
        practiced:  acc.practiced + s.practiced,
        mastered:   acc.mastered + s.mastered,
        newCount:   acc.newCount + s.newCount,
      };
    },
    empty(),
  );
  return { byCat, overall };
}

/** Count of concepts currently in NEW state — drives the TopNav pulse badge. */
export function newConceptCount(profile: Profile): number {
  if (!profile.concepts) return 0;
  let n = 0;
  for (const c of Object.values(profile.concepts)) if (c.seenAt === null) n += 1;
  return n;
}

/** Sort order: NEW → mastered → practiced → introduced → locked.
 *  Within a band, basic-level first, then title. */
export function sortForDisplay(profile: Profile, concepts: Concept[]): Concept[] {
  const TIER_ORDER: Record<MasteryTier, number> = {
    mastered: 1, practiced: 2, introduced: 3, locked: 4,
  };
  return [...concepts].sort((a, b) => {
    const isNewA = conceptState(profile, a.id) === "new" ? 0 : 1;
    const isNewB = conceptState(profile, b.id) === "new" ? 0 : 1;
    if (isNewA !== isNewB) return isNewA - isNewB;
    const tierDelta = TIER_ORDER[masteryTier(profile, a.id)] - TIER_ORDER[masteryTier(profile, b.id)];
    if (tierDelta !== 0) return tierDelta;
    const lv = LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level];
    if (lv !== 0) return lv;
    return a.title.localeCompare(b.title);
  });
}
