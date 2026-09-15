/**
 * eval-art-review — the rail's AI-picture decisions (lib/artReview.ts), pinned.
 *
 * tasks/todo.md item 103 / report §§4-5: a failure must wait for the learner, a
 * new picture must be checked before its step counts, and a late arrival must
 * never replace a picture the learner already chose. Pure cases, no browser.
 *
 *   pnpm eval:art
 */
import { artCard, artStepComplete, preferredAssetId, type ArtAssetRef, type ArtProjectState, type ArtTask, type FailedGen } from "../client/src/lib/artReview";

const HERO: ArtTask = { id: "summon-hero", filename: "hero.png", check: { checks: ["one hero?"] }, hasSample: true };
const STRIP: ArtTask = { id: "signal-lock", filename: "strip.png", check: { grid: "2x2", checks: ["four panels?"] }, hasSample: true };
const PLAIN: ArtTask = { id: "plain", filename: "plain.png", hasSample: false }; // no check = old rule
const TASKS = [HERO, STRIP];

const A = (id: string, filename: string): ArtAssetRef => ({ id, filename, url: `https://x/${id}` });
const assets = (...xs: ArtAssetRef[]) => Object.fromEntries(xs.map((a) => [a.id, a]));
const proj = (p: Partial<ArtProjectState>): ArtProjectState => ({ assetIds: [], completedTaskIds: [], ...p });
const fail = (filename: string, canRetry = true): FailedGen => ({ id: `g-${filename}`, filename, error: "boom", canRetry });

type Case = { id: string; what: string; run: () => boolean; detail?: () => string };
const cases: Case[] = [
  { id: "R1", what: "nothing generated, nothing failed -> no card", run: () => artCard(TASKS, proj({}), {}, []) === null },
  { id: "R2", what: "a failed hero generation -> failed card for that step, retry flag carried", run: () => { const c = artCard(TASKS, proj({}), {}, [fail("hero.png", false)]); return c?.kind === "failed" && c.task.id === "summon-hero" && c.gen.canRetry === false; } },
  { id: "R3", what: "a new hero.png with no verdict -> review, not late", run: () => { const h = A("h1", "hero.png"); const c = artCard(TASKS, proj({ assetIds: ["h1"] }), assets(h), []); return c?.kind === "review" && c.asset.id === "h1" && c.late === false; } },
  { id: "R4", what: "the learner kept it -> no card, step complete", run: () => { const h = A("h1", "hero.png"); const p = proj({ assetIds: ["h1"], acceptedArt: { "hero.png": "h1" }, artDecisions: { h1: "keep" } }); return artCard(TASKS, p, assets(h), []) === null && artStepComplete(HERO, p, assets(h)); } },
  { id: "R5", what: "a picture exists but was never kept -> step NOT complete (the report's false completion)", run: () => { const h = A("h1", "hero.png"); return artStepComplete(HERO, proj({ assetIds: ["h1"] }), assets(h)) === false; } },
  { id: "R6", what: "a step without a check keeps the old rule: file present = complete", run: () => { const x = A("p1", "plain.png"); return artStepComplete(PLAIN, proj({ assetIds: ["p1"] }), assets(x)) === true && artStepComplete(PLAIN, proj({}), {}) === false; } },
  { id: "R7", what: "kept h1, then h2 arrives -> LATE review (asks, never swaps)", run: () => { const h1 = A("h1", "hero.png"), h2 = A("h2", "hero.png"); const p = proj({ assetIds: ["h1", "h2"], acceptedArt: { "hero.png": "h1" }, artDecisions: { h1: "keep" } }); const c = artCard(TASKS, p, assets(h1, h2), []); return c?.kind === "review" && c.asset.id === "h2" && c.late === true && preferredAssetId(p, assets(h1, h2), "hero.png") === "h1"; } },
  { id: "R8", what: "'keep mine' on h2 -> no card, code still gets h1", run: () => { const h1 = A("h1", "hero.png"), h2 = A("h2", "hero.png"); const p = proj({ assetIds: ["h1", "h2"], acceptedArt: { "hero.png": "h1" }, artDecisions: { h1: "keep", h2: "reject" } }); return artCard(TASKS, p, assets(h1, h2), []) === null && preferredAssetId(p, assets(h1, h2), "hero.png") === "h1"; } },
  { id: "R9", what: "'make it again' rejects h1; step stays incomplete until a kept picture", run: () => { const h1 = A("h1", "hero.png"); const p = proj({ assetIds: ["h1"], artDecisions: { h1: "reject" } }); return artCard(TASKS, p, assets(h1), []) === null && !artStepComplete(HERO, p, assets(h1)); } },
  { id: "R10", what: "both steps have unreviewed pictures -> the CURRENT step's card first", run: () => { const h = A("h1", "hero.png"), st = A("s1", "strip.png"); const p = proj({ assetIds: ["h1", "s1"] }); const c = artCard(TASKS, p, assets(h, st), [], "signal-lock"); return c?.kind === "review" && c.task.id === "signal-lock"; } },
  { id: "R11", what: "a failure outranks a pending review", run: () => { const h = A("h1", "hero.png"); const c = artCard(TASKS, proj({ assetIds: ["h1"] }), assets(h), [fail("strip.png")]); return c?.kind === "failed" && c.task.id === "signal-lock"; } },
  { id: "R12", what: "accepted id missing from the asset cache -> falls back to the newest by name", run: () => { const h2 = A("h2", "hero.png"); const p = proj({ assetIds: ["h1", "h2"], acceptedArt: { "hero.png": "h1" } }); return preferredAssetId(p, assets(h2), "hero.png") === "h2"; } },
  { id: "R14", what: "only a set-aside picture exists -> it still stands in for the code, no card, step incomplete", run: () => { const a = A("h1", "hero.png"); const p = proj({ assetIds: ["h1"], artDecisions: { h1: "reject" } }); return preferredAssetId(p, assets(a), "hero.png") === "h1" && artCard(TASKS, p, assets(a), []) === null && !artStepComplete(HERO, p, assets(a)); } },
  { id: "R15", what: "set-aside A, then B arrives -> B is preferred and gets a fresh (not late) review", run: () => { const a = A("h1", "hero.png"), b = A("h2", "hero.png"); const p = proj({ assetIds: ["h1", "h2"], artDecisions: { h1: "reject" } }); const c = artCard(TASKS, p, assets(a, b), []); return preferredAssetId(p, assets(a, b), "hero.png") === "h2" && c?.kind === "review" && c.asset.id === "h2" && c.late === false; } },
  { id: "R16", what: "kept A, set-aside NEWER B -> A stays preferred even though B is newest", run: () => { const a = A("h1", "hero.png"), b = A("h2", "hero.png"); const p = proj({ assetIds: ["h1", "h2"], acceptedArt: { "hero.png": "h1" }, artDecisions: { h1: "keep", h2: "reject" } }); return preferredAssetId(p, assets(a, b), "hero.png") === "h1"; } },
  { id: "R13", what: "the sample (seed-… id) kept -> complete and preferred like any picture", run: () => { const sd = A("seed-hero-comic-studio-hero.png", "hero.png"); const p = proj({ assetIds: [sd.id], acceptedArt: { "hero.png": sd.id }, artDecisions: { [sd.id]: "keep" } }); return artStepComplete(HERO, p, assets(sd)) && preferredAssetId(p, assets(sd), "hero.png") === sd.id && artCard(TASKS, p, assets(sd), []) === null; } },
];

let fails = 0;
console.log("\nart review — rail card + step completion decisions\n");
for (const c of cases) {
  let ok = false, err = "";
  try { ok = c.run(); } catch (e) { err = (e as Error).message; }
  if (!ok) fails++;
  console.log(`  ${(ok ? "pass" : "FAIL").padEnd(4)} ${c.id.padEnd(4)} ${c.what}${err ? `  (${err})` : ""}`);
}
console.log(`\n  ${fails} of ${cases.length} cases fail\n`);
if (fails > 0) { console.error("ART-REVIEW FAILED"); process.exit(1); }
console.log("ALL ART-REVIEW CASES PASS");
