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
import { resolveBlipName, resolveBlipCards, type BlipCard } from "./lib/blipCarry";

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

  const nameBefore = resolveBlipName("blip-l2-feed-it", st().projects, st().blipCarry);
  const cardsBefore = resolveBlipCards("blip-l2-feed-it", undefined, st().projects, st().blipCarry) ?? [];
  check("before the fetch this device knows nothing", nameBefore === "" && cardsBefore.length === 0,
    `name="${nameBefore}" cards=${cardsBefore.length}`);

  await st().loadBlipCarry("blip-l2-feed-it");
  const nameAfter = resolveBlipName("blip-l2-feed-it", st().projects, st().blipCarry);
  const cardsAfter = resolveBlipCards("blip-l2-feed-it", undefined, st().projects, st().blipCarry) ?? [];
  check("the Blip keeps its name on a second device", nameAfter === "Bolt", `got "${nameAfter}"`);
  check("its cards come with it", cardsAfter.length === 3, `${cardsAfter.length} of 3`);
  check("it asked for the four siblings and only those",
    calls.length === 4 && !calls.some((c) => c.includes("blip-l2-feed-it")),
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
  const teacherName = resolveBlipName("blip-l2-feed-it", st().projects, st().blipCarry);
  const teacherCards = resolveBlipCards("blip-l2-feed-it", undefined, st().projects, st().blipCarry) ?? [];
  check("a signed-in teacher gets the carry too", teacherName === "Nova", `got "${teacherName}"`);
  check("with the cards", teacherCards.length === 2, `${teacherCards.length} of 2`);
  check("in ONE request, not one per lesson", calls.length === 1 && calls[0] === "GET /api/state", calls.join(" | "));
  check("and no other project leaks into the module", !st().blipCarry["tiny-l3-loops"]);

  // ── H. The lesson copy speaks the child's name ───────────────────────────
  // The bench already used the name; the PROSE could not, because the
  // workspace's fillTemplate runs over starter code and prompt templates and
  // never over instructions, hints or beat captions. Checked over the real
  // lesson JSON, not a fixture.
  const { fillBlipCopy } = await import("./lib/blipCarry");
  const l2 = (await import("./data/projects/blip-l2-feed-it.json")).default;
  const named = JSON.stringify(fillBlipCopy(l2, "Bolt"));
  const unnamed = JSON.stringify(fillBlipCopy(l2, ""));
  check("named: every token becomes the child's name",
    !/\{[bB]lipName\}/.test(named) && named.includes("Bolt is good at stars"),
    `${(named.match(/Bolt/g) || []).length} uses`);
  check("unnamed: the copy falls back to the words it shipped with",
    !/\{[bB]lipName\}/.test(unnamed) && unnamed.includes("Your Blip is good at stars"));
  check("a name with a quote in it does not break the lesson",
    JSON.stringify(fillBlipCopy(l2, 'Bo"lt')).includes('Bo\\"lt is good at stars'));

  lines.push("", failures === 0 ? "— logic: all pass —" : `— logic: ${failures} FAILED —`);
  out.textContent = lines.join("\n");
  (window as any).__blipCarryDone = { failures, lines };
}

main().catch((e) => {
  lines.push(`FAIL  harness threw — ${String(e)}`);
  out.textContent = lines.join("\n");
  (window as any).__blipCarryDone = { failures: failures + 1, lines };
});
