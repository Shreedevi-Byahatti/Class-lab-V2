/**
 * Lesson 7 "Be the booth's human checker": the booth's three places and why a
 * place does not fit a picture. Pure, so the rules are pinned by booth.test.ts.
 *
 * A wrong place is explained from the PICTURE (points, bumps, a dip), never
 * from the AI: the AI's real answer is shown separately, as it was given.
 */
import type { Judgment } from "./types";

export type Place = "taught" | "outside" | "ask";
export const PLACE_LABEL: Record<Place, string> = {
  taught: "One of its taught shapes",
  outside: "Not one of its shapes",
  ask: "Too unclear: ask the maker",
};

/** The true place of a prepared delivery card (packs.ts "doodle-l7-delivery"):
 *  a taught class, "unclear" (ask the maker), or anything else (outside). */
export function truePlace(classId: string, classOrder: string[]): Place {
  return classOrder.includes(classId) ? "taught" : classId === "unclear" ? "ask" : "outside";
}

/** Why `place` does not fit this picture, or null when it does. */
export function routeHint(tag: string, classId: string, place: Place, classOrder: string[], emojiOf: (id: string) => string): string | null {
  const truth = truePlace(classId, classOrder);
  if (place === truth) return null;
  const shapes = classOrder.map(emojiOf).join(" and ");
  if (truth === "taught") return place === "outside" ? `This is a ${emojiOf(classId)}. It is one of its taught shapes.` : `You can tell what this is. It is a ${emojiOf(classId)}.`;
  if (truth === "ask") return "Can you tell what it was meant to be? The maker can.";
  const why = tag === "star" ? "A star has 5 points." : tag === "cloud" ? "A cloud is bumpy all round." : tag === "heart" ? "A heart has a dip at the top." : "It is a different shape.";
  return place === "taught" ? `${why} Its shapes are ${shapes}.` : `You can tell this is a ${tag}. It is not one of its shapes.`;
}

/** Where a saved try sits in the booth guide. */
export const JUDGMENT_PLACE: Partial<Record<Judgment, Place>> = { matches: "taught", "not-what-i-drew": "taught", neither: "outside", unclear: "ask" };
