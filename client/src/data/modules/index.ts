import codingFundamentals from "./coding-fundamentals.json";
import howAiWorks from "./how-ai-works.json";
import type { ModuleManifest } from "@/lib/modules";

/** The teaching manifests: a module's lessons in story order, INCLUDING the
 *  ones not written yet (`status: "placeholder"`), which the catalog does not
 *  list. The catalog (`lib/catalog.ts`) stays the source of truth for what a
 *  lesson IS (task count, art, minutes, visibility); the manifest is the
 *  source of truth for what the module PROMISES. */
export const MODULE_MANIFESTS: Record<string, ModuleManifest> = {
  "coding-fundamentals": codingFundamentals as ModuleManifest,
  "how-ai-works": howAiWorks as ModuleManifest,
};

export const getModuleManifest = (id: string): ModuleManifest | undefined => MODULE_MANIFESTS[id];
