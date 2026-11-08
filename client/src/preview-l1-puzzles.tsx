/**
 * Standalone LOCAL preview of the paid Doodle L1 Studio puzzles
 * (DoodleL1Puzzles.tsx): no auth, no DB, no API. It plays the host's part:
 * evidence goes to localStorage the way the Studio slot keeps it in
 * doodleRecords, and comes back as `saved` after a reload, so the restore path
 * is exercised too. The board sits beside a 360px stand-in for the right rail.
 *
 *   open /preview-l1-puzzles.html?puzzle=namer   (namer | inspect | compare | debug | pair)
 *   add &reset to clear that puzzle's saved evidence
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { useState } from "react";
import { DoodleL1Puzzle } from "@/lib/blockly/stages/DoodleL1Puzzles";
import { DoodleL1Recap } from "@/lib/blockly/stages/DoodleL1Recap";

const q = new URLSearchParams(location.search);
const puzzle = (q.get("puzzle") ?? "namer") as "namer" | "inspect" | "compare" | "debug" | "pair";
const KEY = `preview-l1-evidence:${puzzle}`;
if (q.has("reset")) localStorage.removeItem(KEY);
const load = (): unknown[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };

function Harness() {
  const [done, setDone] = useState(false);
  const [mentor, setMentor] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  return <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", height: "100vh" }}>
    <main style={{ background: "#fff", minHeight: 0 }} data-testid="board">
      <DoodleL1Puzzle puzzle={puzzle} projectId="doodle-l1-name-check" taskId={`preview-${puzzle}`} saved={load()}
        onDone={() => setDone(true)} onMentorText={setMentor} onNote={setNotes}
        onEvidence={(e) => { const all = load().filter((x) => (x as { id: string }).id !== (e as { id: string }).id); localStorage.setItem(KEY, JSON.stringify([...all, e])); return null; }} />
    </main>
    <aside style={{ background: "#ede7fb", padding: 16, overflowY: "auto", fontSize: 14 }} data-testid="rail">
      <p><strong>Rail stand-in</strong> · done: <span data-testid="done">{String(done)}</span></p>
      {mentor && <p data-testid="mentor">Concy: {mentor}</p>}
      <ul data-testid="notes">{notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
    </aside>
  </div>;
}
/** ?puzzle=recap: the Summary card over everything the puzzle pages above saved
 *  (play some first), or over nothing with &empty, the honest no-record path. */
function Recap() {
  const all = q.has("empty") ? [] : ["namer", "inspect", "compare", "debug", "pair"].flatMap((p) => { try { return JSON.parse(localStorage.getItem(`preview-l1-evidence:${p}`) ?? "[]"); } catch { return []; } });
  return <div style={{ display: "grid", placeItems: "center", height: "100vh", background: "#f8f5ff" }} data-testid="board"><DoodleL1Recap evidence={all} /></div>;
}
createRoot(document.getElementById("root")!).render((puzzle as string) === "recap" ? <Recap /> : <Harness />);
