/**
 * The teacher's doodle peek, rendered against a REAL ledger built by the same
 * reducers the bench uses — so what is on screen here is what a teacher sees
 * when she clicks a child's avatar mid-lesson. Needs no room, no server.
 *
 *   pnpm -F @class-lab/client dev --port 5186
 *   open http://localhost:5186/preview-doodlepeek.html
 */
import { createRoot } from "react-dom/client";
import "./index.css";
import { DoodlePeek } from "@/components/rooms/DoodlePeek";
import { addCard, mintDataset, mintModel, recordTrial } from "@/lib/doodle/ledger";
import { emptyLedger, type DoodleLedger } from "@/lib/doodle/types";
import { packPixels } from "@/lib/trainer/pack64";
import { rasterize, vary } from "@/lib/trainer/raster";
import { DOODLE_SHAPES } from "@/lib/trainer/packs";

const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const px = (d: Parameters<typeof rasterize>[0]) => packPixels(rasterize(d));
const TASK = "four-fair-tries";

function build(): DoodleLedger {
  let l = emptyLedger("doodle-l3-tester");
  const ids: { id: string; cls: string }[] = [];
  for (let i = 0; i < 4; i++) {
    for (const [cls, shape] of [["circle", CIRCLE], ["triangle", TRIANGLE]] as const) {
      const r = addCard(l, { source: "child", drawnAs: "train", intendedClassId: cls, b64: px(vary(shape, 100 + i, KID_HAND)) });
      if (r.ok) { l = r.ledger; ids.push({ id: r.id, cls }); }
    }
  }
  const labels: Record<string, string> = {};
  for (const c of ids) labels[c.id] = c.cls;
  const d = mintDataset(l, { cardIds: ids.map((c) => c.id), labels, classOrder: ["circle", "triangle"], reason: "first-teach", basedOn: null });
  if (!d.ok) return l;
  l = d.ledger;
  const m = mintModel(l, { datasetId: d.id, k: 1, classOrder: ["circle", "triangle"], source: "child" });
  if (!m.ok) return l;
  l = m.ledger;
  // two honest tries: one matched, one the child corrected
  const cases: [string, string, "matches" | "not-what-i-drew"][] = [
    ["circle", "circle", "matches"],
    ["triangle", "circle", "not-what-i-drew"],
  ];
  for (const [drew, got, judgment] of cases) {
    const c = addCard(l, { source: "child", drawnAs: "test", intendedClassId: drew, b64: px(vary(drew === "circle" ? CIRCLE : TRIANGLE, 900, KID_HAND)) });
    if (!c.ok) continue;
    l = c.ledger;
    const t = recordTrial(l, { modelId: m.id, cardId: c.id, inputHash: `h${drew}`, returned: got, judgment, corrected: judgment === "not-what-i-drew" ? drew : null, role: "new-test", taskId: TASK });
    if (t.ok) l = t.ledger;
  }
  return l;
}

const LEDGER = build();

function Case({ title, extra, taskId }: { title: string; extra?: Record<string, unknown> | null; taskId: string | null }) {
  return (
    <div style={{ width: 460 }}>
      <div style={{ color: "#cdd6f4", font: "700 13px system-ui", marginBottom: 8 }}>{title}</div>
      <DoodlePeek extra={extra} taskId={taskId} />
    </div>
  );
}

/** ?project=<id>[&task=<id>]: the teacher's view of a lesson played in THIS
 *  browser (same origin, so the same localStorage), every step that has
 *  puzzle records, from the project row a save would send. Offline QA of the
 *  paid L1 evidence without a room or a server. */
function savedRun(projectId: string, only: string | null) {
  let row: Record<string, unknown> | undefined;
  try { row = JSON.parse(localStorage.getItem("class-lab-v1") ?? "{}")?.state?.projects?.[projectId]; } catch { row = undefined; }
  if (!row) return <div style={{ color: "#f38ba8", font: "700 14px system-ui" }}>No saved run of {projectId} in this browser. Play it on this origin first.</div>;
  const recs = Array.isArray(row.doodleRecords) ? (row.doodleRecords as { taskId?: string }[]) : [];
  const tasks = only ? [only] : [...new Set(recs.map((r) => r.taskId).filter((t): t is string => !!t))];
  if (!tasks.length) return <div style={{ color: "#f9e2af", font: "700 14px system-ui" }}>{projectId} has no puzzle records yet.</div>;
  return tasks.map((t) => <Case key={t} title={`${projectId} · ${t}`} extra={row} taskId={t} />);
}

const params = new URLSearchParams(location.search);
const project = params.get("project");

createRoot(document.getElementById("root")!).render(
  <div style={{ display: "flex", gap: 20, padding: 20, flexWrap: "wrap", background: "#1e1e2e", minHeight: "100vh" }}>
    {project ? savedRun(project, params.get("task")) : (
      <>
        <Case title="Mid-lesson: taught, two tries judged" extra={{ doodle: LEDGER }} taskId={TASK} />
        <Case title="A step the child has not tried yet" extra={{ doodle: LEDGER }} taskId="some-other-step" />
        <Case title="Nothing drawn yet in this lesson" extra={{}} taskId={TASK} />
      </>
    )}
  </div>,
);
