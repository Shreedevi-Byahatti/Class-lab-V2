/**
 * Does the Blip survive a change of device?
 *
 * The bug this proves gone: every lesson of Module 7 is its own projectId, and
 * `loadProject` fetches exactly one row — so a child who named their Blip and
 * drew its cards on yesterday's iPad met "Your Blip" and an empty bucket on
 * today's. A classroom is shared iPads, so that was the common case.
 *
 * This runs in the REAL runtime — the real store, the real api module, the real
 * `fetch` call inside `playRequest` — with only the network stubbed, because
 * the store cannot be imported headless (`import.meta.env.VITE_SUPABASE_URL`).
 * The stub REFUSES any URL these paths should not touch, so a regression that
 * reached for prod would fail here rather than quietly succeed.
 *
 * Open /preview-blipcarry.html, or let scripts/blipcarry-check.mjs drive it.
 */
import { resolveBlipCards, BLIP_LESSON_IDS, type BlipCard } from "./lib/blipCarry";

const lines: string[] = [];
let failures = 0;
const out = document.getElementById("out")!;
const check = (name: string, ok: boolean, detail = "") => {
  if (!ok) failures++;
  lines.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  out.textContent = lines.join("\n");
};

const card = (classId: string, n: number): BlipCard => ({ classId, b64: `card-${classId}-${n}` });

/** Every request the page made, so a test can assert on what was NOT called. */
let calls: string[] = [];
/** projectId -> the `extra` blob the server holds for it. */
let serverRows: Record<string, unknown> = {};
/** projectIds whose fetch should fail, to prove one bad row costs nothing. */
let serverFails = new Set<string>();

function installFetchStub() {
  (window as any).fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
    calls.push(`${init?.method ?? "GET"} ${url}`);
    const m = /^\/api\/play\/progress\?projectId=([^&]+)$/.exec(url);
    if (m) {
      const id = decodeURIComponent(m[1]);
      if (serverFails.has(id)) return new Response("boom", { status: 500 });
      const extra = serverRows[id];
      const body = extra === undefined
        ? { progress: null }
        : { progress: { project_id: id, current_task_id: null, completed_task_ids: [], total_elapsed_ms: 0, extra, updated_at: "" } };
      return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (url === "/api/state") {
      // The teacher/account list endpoint: every row this account has, at once.
      const projectStates = Object.entries(serverRows).map(([project_id, state]) => ({
        id: project_id, user_id: "u1", project_id, state, started_at: "", completed_at: null, total_cost_cents: 0,
      }));
      return new Response(JSON.stringify({ projectStates }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (url.startsWith("/api/play/ping")) return new Response(null, { status: 204 });
    throw new Error(`UNEXPECTED REQUEST: ${url}`);
  };
}

async function main() {
  // The persist key is derived from the student token (store.ts:1616), so the
  // session has to exist BEFORE the store module is evaluated.
  window.localStorage.clear();
  window.localStorage.setItem("classlab_student_token", "test-token");
  window.localStorage.setItem(
    "classlab_student_info",
    JSON.stringify({ id: "s1", name: "Test Kid", classId: "c1", projectId: "blip-l2-feed-it" }),
  );
  installFetchStub();

  const { useStore } = await import("./store");
  const st = () => useStore.getState();

  // ── A. The reported bug: a device that has only ever opened lesson two ────
  serverRows = {
    "blip-l1-hatch": {
      characterSheet: { blipName: "Bolt" },
      aiStudioDrawings: [card("rocket", 1), card("robot", 2), card("donut", 3)],
    },
  };
  st().ensureProject("blip-l2-feed-it");
  calls = [];

  const cardsBefore = resolveBlipCards("blip-l2-feed-it", undefined, st().projects, st().blipCarry) ?? [];
  check("before the fetch this device has no cards", cardsBefore.length === 0, `${cardsBefore.length}`);

  await st().loadBlipCarry("blip-l2-feed-it");
  const cardsAfter = resolveBlipCards("blip-l2-feed-it", undefined, st().projects, st().blipCarry) ?? [];
  check("the cards a child drew reach a second device", cardsAfter.length === 3, `${cardsAfter.length} of 3`);
  // Every OTHER lesson of the module, however many there are: the module
  // grows (L6 made it five), and a hardcoded four went red on a correct fetch.
  const siblings = BLIP_LESSON_IDS.filter((id) => id !== "blip-l2-feed-it");
  check(`it asked for the ${siblings.length} siblings and only those`,
    calls.length === siblings.length && siblings.every((id) => calls.some((c) => c.includes(`projectId=${id}`))) && !calls.some((c) => c.includes("blip-l2-feed-it")),
    calls.join(" | "));

  // ── B. Lesson order: this lesson's own cards must survive the cap ────────
  useStore.setState({ blipCarry: {} });
  serverRows = {
    "blip-l1-hatch": { aiStudioDrawings: [card("rocket", 1)] },
    "blip-l3-train-test": { aiStudioDrawings: [card("donut", 9)] },
  };
  await st().loadBlipCarry("blip-l2-feed-it");
  const ordered = resolveBlipCards("blip-l2-feed-it", [card("robot", 5)], st().projects, st().blipCarry) ?? [];
  check("pooled in lesson order, this lesson's own last",
    ordered.map((c) => c.b64).join(",") === "card-rocket-1,card-robot-5,card-donut-9",
    ordered.map((c) => c.b64).join(","));

  // ── C. One bad row must not cost the child the others ────────────────────
  useStore.setState({ blipCarry: {} });
  serverFails = new Set(["blip-l1-hatch"]);
  serverRows = { "blip-l3-train-test": { characterSheet: { blipName: "Zip" }, aiStudioDrawings: [card("robot", 7)] } };
  await st().loadBlipCarry("blip-l2-feed-it");
  const survived = resolveBlipCards("blip-l2-feed-it", undefined, st().projects, st().blipCarry) ?? [];
  check("a failing sibling row loses only itself", survived.length === 1, `${survived.length} card(s) survived`);
  serverFails = new Set();

  // ── D. The other 25 projects pay nothing for this ────────────────────────
  calls = [];
  await st().loadBlipCarry("tiny-l3-loops");
  check("a project outside the module makes no request", calls.length === 0, calls.join(" | "));
  const untouched = resolveBlipCards("tiny-l3-loops", [card("x", 1)], st().projects, st().blipCarry) ?? [];
  check("and resolves to exactly its own cards", untouched.length === 1 && untouched[0].b64 === "card-x-1");

  // ── E. The clobber: local must never discard what the server holds ───────
  // Same child, same lesson, two devices. This one drew one card today; the
  // server holds the six from yesterday. Before the union rule, local won
  // outright and the next save wrote those six away.
  useStore.setState({ blipCarry: {} });
  serverRows = {
    "blip-l2-feed-it": {
      aiStudioDrawings: [card("rocket", 1), card("rocket", 2), card("robot", 3), card("robot", 4), card("donut", 5), card("donut", 6)],
    },
  };
  useStore.setState({
    projects: { ...st().projects, "blip-l2-feed-it": { ...st().projects["blip-l2-feed-it"], aiStudioDrawings: [card("donut", 99)] } },
  });
  await st().loadProject("blip-l2-feed-it");
  const merged = st().projects["blip-l2-feed-it"].aiStudioDrawings ?? [];
  check("yesterday's cards survive today's device", merged.length === 7, `${merged.length} cards (6 server + 1 local)`);
  check("and today's card is the newest", merged[merged.length - 1]?.b64 === "card-donut-99", merged[merged.length - 1]?.b64 ?? "none");

  // ── F. A re-sync must not eat the cap with duplicates ────────────────────
  const deduped = resolveBlipCards("blip-l2-feed-it", merged, { "blip-l2-feed-it": { aiStudioDrawings: merged } }, {}) ?? [];
  check("the same card twice is still one card", deduped.length === 7, `${deduped.length}`);

  // ── G. The branch that actually runs today ───────────────────────────────
  // The blip lessons are status:"teacher-preview", so isStudentVisible gates a
  // student out of them (catalog.ts:103) — every real open right now is a
  // signed-in teacher, on the /api/state path. Verifying only the student path
  // would have proven the fix on a branch this content cannot reach.
  window.localStorage.removeItem("classlab_student_token");
  window.localStorage.removeItem("classlab_student_info");
  useStore.setState({
    blipCarry: {},
    // Scenario E left this lesson holding seven cards; clear it so what the
    // carry contributes is the only thing under test here.
    projects: { ...st().projects, "blip-l2-feed-it": { ...st().projects["blip-l2-feed-it"], aiStudioDrawings: undefined } },
  });
  serverRows = {
    "blip-l1-hatch": { characterSheet: { blipName: "Nova" }, aiStudioDrawings: [card("rocket", 1), card("robot", 2)] },
    "tiny-l3-loops": { characterSheet: { heroName: "not a blip" } },
  };
  calls = [];
  await st().loadBlipCarry("blip-l2-feed-it");
  const teacherCards = resolveBlipCards("blip-l2-feed-it", undefined, st().projects, st().blipCarry) ?? [];
  check("a signed-in teacher gets the carry too", teacherCards.length === 2, `${teacherCards.length} of 2`);
  check("in ONE request, not one per lesson", calls.length === 1 && calls[0] === "GET /api/state", calls.join(" | "));
  check("and no other project leaks into the module", !st().blipCarry["tiny-l3-loops"]);

  // ── H. The rail's confusion report pools the module: the ledger travels too ──
  // The ship-day report reads every lesson's misread cards. On a shared iPad
  // most of those lessons were played elsewhere, so the carry has to bring
  // the ledger along with the drawings, or the report is one device's story.
  useStore.setState({ blipCarry: {} });
  serverRows = {
    "blip-l2-feed-it": {
      aiStudioDrawings: [card("rocket", 1)],
      trainerBest: { "tricky-ones": 7 },
      trainerMisses: { "l2tray-robot-2": { n: 3, gotEmoji: "🚀", expEmoji: "🤖" } },
    },
  };
  calls = [];
  await st().loadBlipCarry("blip-l5-break-it");
  const carriedMisses = st().blipCarry["blip-l2-feed-it"]?.trainerMisses ?? {};
  check("a lesson's misread cards travel with its drawings", carriedMisses["l2tray-robot-2"]?.n === 3, JSON.stringify(carriedMisses));
  check("and so do its best tray scores", st().blipCarry["blip-l2-feed-it"]?.trainerBest?.["tricky-ones"] === 7);

  // L7's Ghost Journal feeds the Ghost Map, and L8 is often played on a
  // different device from L7: the journal has to travel like the misses do.
  useStore.setState({ blipCarry: {} });
  serverRows = {
    "blip-l7-ghosts": {
      aiStudioDrawings: [card("robot", 7)],
      ghostJournal: { "l7shift-else-3": { gotEmoji: "🤖", word: "close", ok: false, childSaidRight: true, ghost: true } },
    },
  };
  await st().loadBlipCarry("blip-l2-feed-it");
  const carriedJournal = st().blipCarry["blip-l7-ghosts"]?.ghostJournal ?? {};
  check("a lesson's Ghost Journal travels to another device", carriedJournal["l7shift-else-3"]?.ghost === true, JSON.stringify(carriedJournal));

  // ── My Hatch (M7 L1-L3 rebuild): the owned ledger travels whole ─────────
  // A device that never opened L1 must fold L1's cards and taught version
  // into L2's world, through the same carry, and the local row must not be
  // touched by it (the carry is reference data, never a projects row).
  useStore.setState({ blipCarry: {} });
  const ledger = {
    v: 1, lessonId: "blip-l1-hatch", seq: 3,
    cards: [{ id: "blip-l1-hatch:c1.x", lessonId: "blip-l1-hatch", createdAt: 1, source: "learner", collection: "my-hatch", intent: "teach", label: "rocket", b64: "A".repeat(1368), originId: "blip-l1-hatch:c1.x", contentHash: "px-1" }],
    edits: [],
    datasets: [{ id: "blip-l1-hatch:d2.x", lessonId: "blip-l1-hatch", createdAt: 2, cardIds: ["blip-l1-hatch:c1.x"], labels: { "blip-l1-hatch:c1.x": "rocket" }, hashes: { "blip-l1-hatch:c1.x": "px-1" }, classOrder: ["rocket", "robot", "donut"], fingerprint: "f", basedOn: null }],
    models: [{ id: "blip-l1-hatch:m3.x", lessonId: "blip-l1-hatch", createdAt: 2, datasetId: "blip-l1-hatch:d2.x", k: 1, engine: "knn-cosine-crop32-v1", classOrder: ["rocket", "robot", "donut"] }],
    testSets: [], runs: [], labs: [],
  };
  serverRows = { "blip-l1-hatch": { hatch: ledger } };
  await st().loadBlipCarry("blip-l2-feed-it");
  const { hatchRows } = await import("./lib/hatch/resolve");
  const { resolveHatchWorld } = await import("./lib/hatch/fold");
  const hw = resolveHatchWorld(hatchRows(st().projects, st().blipCarry), ["rocket", "robot", "donut"]);
  check("My Hatch: Lesson 1's owned cards reach a device that never opened it", hw.cards.has("blip-l1-hatch:c1.x") && hw.latestModel?.id === "blip-l1-hatch:m3.x", `${hw.cards.size} card(s), model ${hw.latestModel?.id ?? "none"}`);
  check("and the carry never becomes a projects row", !st().projects["blip-l1-hatch"]?.hatch, String(!!st().projects["blip-l1-hatch"]?.hatch));

  lines.push("", failures === 0 ? "— logic: all pass —" : `— logic: ${failures} FAILED —`);
  out.textContent = lines.join("\n");
  (window as any).__blipCarryDone = { failures, lines };
}

main().catch((e) => {
  lines.push(`FAIL  harness threw — ${String(e)}`);
  out.textContent = lines.join("\n");
  (window as any).__blipCarryDone = { failures: failures + 1, lines };
});
