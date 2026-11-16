/** Drawing a template option's contents: the picture (image, pack drawing or ink) and its name. */
import type { ReactNode } from "react";
import { packCardRef } from "@/lib/doodle/liveMatch";
import { Ink } from "@/components/concepts/PlayBoard";
import type { TemplateContent } from "./types";
import { px } from "@/components/concepts/stage";

export function pictureOf(contents: TemplateContent[], size: number): ReactNode {
  for (const c of contents) {
    if (c.type === "image") return <img src={c.value} alt={c.alt ?? ""} draggable={false} style={{ display: "block", width: px(size), height: px(size), objectFit: "contain", borderRadius: 8 }} />;
    if (c.type === "drawing") { const card = packCardRef(c.ref); if (card) return <Ink doodle={card.doodle} size={size} label={c.alt ?? "a drawing"} />; }
    if (c.type === "doodle") return <Ink doodle={c.value} size={size} label={c.alt ?? "a drawing"} />;
  }
  return null;
}
export const textOf = (contents: TemplateContent[]) => contents.find((c): c is Extract<TemplateContent, { type: "text" }> => c.type === "text")?.value ?? "";
/** A name for screen readers: the text, else the picture's alt. */
export const labelOf = (contents: TemplateContent[]) => textOf(contents) || contents.map((c) => ("alt" in c ? c.alt : undefined)).find(Boolean) || "an option";
