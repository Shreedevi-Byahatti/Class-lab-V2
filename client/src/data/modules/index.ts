import type { ModuleManifest } from "@/lib/modules";

/** The teaching manifests: a module's lessons in story order, INCLUDING the
 *  ones not written yet (`status: "placeholder"`), which the catalog does not
 *  list. The catalog (`lib/catalog.ts`) stays the source of truth for what a
 *  lesson IS (task count, art, minutes, visibility); the manifest is the
 *  source of truth for what the module PROMISES.
 *
 *  Globbed, the same way ModulePage loads them, so a manifest dropped in this
 *  folder is picked up here too and the two can never disagree. */
export const MODULE_MANIFESTS: Record<string, ModuleManifest> = Object.fromEntries(
  Object.values(
    import.meta.glob<{ default: ModuleManifest }>("./*.json", { eager: true }),
  ).map((m) => [m.default.id, m.default]),
);

export const getModuleManifest = (id: string): ModuleManifest | undefined => MODULE_MANIFESTS[id];
