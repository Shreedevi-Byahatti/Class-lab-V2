import { parseManifest, type ModuleManifest } from "./schema";

/** The teaching manifests: a module's lessons in story order, INCLUDING the
 *  ones not written yet (`status: "placeholder"`), which the catalog does not
 *  list. The catalog (`lib/catalog.ts`) stays the source of truth for what a
 *  lesson IS (task count, art, minutes, visibility); the manifest is the
 *  source of truth for what the module PROMISES.
 *
 *  Globbed, so a manifest dropped in this folder is picked up with no second
 *  list to forget. Every file goes through `parseManifest` (data/modules/
 *  schema.ts), the same function `pnpm validate:lessons` and the unit tests
 *  call, so a malformed manifest fails the gate, not a classroom.
 *
 *  Browser-only (import.meta.glob). Tested modules never import this file;
 *  they import the JSON files directly (SPEC §9 freeze protocol). */
export const MODULE_MANIFESTS: Record<string, ModuleManifest> = Object.fromEntries(
  Object.values(import.meta.glob<{ default: unknown }>("./*.json", { eager: true })).map((m) => {
    const manifest = parseManifest(m.default);
    return [manifest.id, manifest];
  }),
);

export const getModuleManifest = (id: string): ModuleManifest | undefined => MODULE_MANIFESTS[id];
