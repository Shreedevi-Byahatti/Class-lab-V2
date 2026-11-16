/** The play template library (see types.ts for the set and where each comes from). */
import { createContext, useContext, type ReactNode } from "react";

export { ChoiceTiles } from "./ChoiceTiles";
export { MatchLinks } from "./MatchLinks";
export { RevealTiles } from "./RevealTiles";
export { RoundChoice } from "./RoundChoice";
export { RunStage, Says } from "./RunStage";
export type { TemplateContent, TemplateOption } from "./types";

/** One board id the player knows ("play-template-demo") that draws whatever template its host puts in
 *  this context. The template preview (/preview-templates.html) uses it to run every template inside the
 *  REAL player, with its real feedback strip and band; no lesson uses it. */
export const TemplateDemoContext = createContext<((onDone: () => void) => ReactNode) | null>(null);
export function TemplateDemo({ onDone }: { onDone: () => void }) {
  const render = useContext(TemplateDemoContext);
  return render ? <>{render(onDone)}</> : null;
}
export const TEMPLATE_DEMO_INTERACTIONS = { "play-template-demo": TemplateDemo };
