// LOCAL DEMO ONLY: the persona launcher at /demo.html under `pnpm demo`.
// Lists who you can be (teacher, each child) with links, plus reset. It reads
// the personas from the fake server (/api/__demo/personas), so the links
// always carry the current play tokens.
import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";

type Child = { id: string; name: string; grade: number | null; type: "paid" | "demo"; url: string };
type Room = {
  id: string;
  name: string;
  type: "paid" | "demo";
  moduleId: string | null;
  activeLesson: string;
  unlocked: string[];
  teacherUrl: string;
  children: Child[];
};
type Personas = { seededAt: string; teacher: { name: string; url: string }; rooms: Room[] };

const IS_DEMO = import.meta.env.VITE_CLASSLAB_DEMO === "1";

const gradeLabel = (g: number | null) => (g == null ? "no grade set" : g === 0 ? "Kindergarten" : `Grade ${g}`);

const s = {
  page: { maxWidth: 880, margin: "0 auto", padding: "32px 16px 64px" } as CSSProperties,
  h1: { fontSize: 28, margin: "0 0 4px" } as CSSProperties,
  muted: { color: "var(--muted)" } as CSSProperties,
  card: {
    background: "var(--card)",
    border: "1px solid var(--line)",
    borderRadius: 14,
    padding: "16px 18px",
    margin: "14px 0",
  } as CSSProperties,
  h2: { fontSize: 18, margin: "0 0 6px" } as CSSProperties,
  row: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" } as CSSProperties,
  btn: {
    display: "inline-block",
    padding: "8px 14px",
    borderRadius: 10,
    background: "var(--accent)",
    color: "var(--accent-text)",
    textDecoration: "none",
    fontWeight: 600,
    border: 0,
    cursor: "pointer",
    font: "inherit",
  } as CSSProperties,
  ghost: {
    display: "inline-block",
    padding: "7px 13px",
    borderRadius: 10,
    background: "transparent",
    color: "var(--text)",
    textDecoration: "none",
    border: "1px solid var(--line)",
    cursor: "pointer",
    font: "inherit",
  } as CSSProperties,
  tag: {
    display: "inline-block",
    fontSize: 12,
    padding: "1px 8px",
    borderRadius: 999,
    background: "var(--soft)",
    marginLeft: 6,
    verticalAlign: "middle",
  } as CSSProperties,
};

function Card({ children }: { children: ReactNode }) {
  return <section style={s.card}>{children}</section>;
}

export function Launcher() {
  const [data, setData] = useState<Personas | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/__demo/personas")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
      .then((j: Personas) => {
        setData(j);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    // /demo.html?clear=1 empties THIS address's browser storage (the child
    // address 127.0.0.1 cannot be cleared from localhost, so it has its own link).
    const params = new URLSearchParams(window.location.search);
    if (params.get("clear") === "1") {
      try {
        window.localStorage.clear();
        window.sessionStorage.clear();
        setNote(`Cleared the saved browser data for ${window.location.host}.`);
      } catch {
        setNote("Could not clear browser data here.");
      }
      window.history.replaceState(null, "", window.location.pathname);
    }
    load();
  }, [load]);

  const reset = async () => {
    if (!window.confirm("Reset the demo data to the starting seed? Rooms, students, progress and files go back to the start.")) return;
    const r = await fetch("/api/__demo/reset");
    setNote(r.ok ? "Demo data reset to the seed." : `Reset failed (${r.status}).`);
    load();
  };

  if (!IS_DEMO) {
    return (
      <main style={s.page}>
        <h1 style={s.h1}>ClassLab local demo</h1>
        <p>This page only works under <code>pnpm demo</code>.</p>
      </main>
    );
  }

  const childOrigin = data?.rooms.flatMap((r) => r.children)[0]?.url.replace(/\/play\/.*$/, "") ?? "http://127.0.0.1:5174";
  const teacherOrigin = data?.teacher.url.replace(/\/rooms$/, "") ?? "http://localhost:5174";

  return (
    <main style={s.page}>
      <h1 style={s.h1}>ClassLab local demo</h1>
      <p style={{ ...s.muted, margin: "0 0 8px" }}>
        The real app on your computer with pretend data. No real classrooms, no AI calls, no money.
        {data && <> Data seeded {new Date(data.seededAt).toLocaleString()}.</>}
      </p>
      {note && <p role="status" style={{ color: "var(--warn)", margin: "8px 0" }}>{note}</p>}
      {error && (
        <p role="alert" style={{ color: "var(--warn)" }}>
          Could not reach the demo server ({error}). Is <code>pnpm demo</code> running?
        </p>
      )}

      <Card>
        <h2 style={s.h2}>Teacher: {data?.teacher.name ?? "Ms. Rao"}</h2>
        <p style={{ ...s.muted, margin: "0 0 10px" }}>Opens on localhost.</p>
        <div style={s.row}>
          <a style={s.btn} href={data?.teacher.url ?? `${teacherOrigin}/rooms`} target="_blank" rel="noreferrer">
            Open teacher view
          </a>
        </div>
      </Card>

      <p style={{ ...s.muted, margin: "18px 0 0" }}>
        Children open on 127.0.0.1, a different address, so a teacher tab and a child tab can be open side by side.
        Opening another child's link on 127.0.0.1 switches that browser to the new child.
      </p>

      {data?.rooms.map((room) => (
        <Card key={room.id}>
          <h2 style={s.h2}>
            {room.name}
            <span style={s.tag}>{room.type === "paid" ? "paid" : "demo"}</span>
          </h2>
          <p style={{ ...s.muted, margin: "0 0 10px", fontSize: 14 }}>
            {room.moduleId ? `Module ${room.moduleId}. ` : room.type === "paid" ? "No single module (mixed room). " : ""}
            {room.type === "paid" ? `${room.unlocked.length} lesson${room.unlocked.length === 1 ? "" : "s"} open. ` : ""}
            Current lesson {room.activeLesson}.{" "}
            <a href={room.teacherUrl} target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>
              Open this room as the teacher
            </a>
            {" · "}
            <a href={`${teacherOrigin}/rooms/${encodeURIComponent(room.id)}?tab=check`} target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>
              Portfolio
            </a>
          </p>
          <div style={s.row}>
            {room.children.length === 0 && <span style={s.muted}>No students.</span>}
            {room.children.map((c) => (
              <a key={c.id} style={s.btn} href={c.url} target="_blank" rel="noreferrer" title={c.url}>
                {c.name} <span style={{ fontWeight: 400, opacity: 0.85 }}>({gradeLabel(c.grade)})</span>
              </a>
            ))}
          </div>
        </Card>
      ))}

      <Card>
        <h2 style={s.h2}>Portfolio</h2>
        <ol style={{ margin: "0 0 0 18px", padding: 0, fontSize: 14, lineHeight: 1.6 }}>
          <li>
            A child finishes a portfolio lesson (Aanya: Robo&apos;s Rocket; Meera: the Agent Card is ready now) and taps
            &quot;Send to my teacher&quot;. Their own site is <code>/portfolio</code> on 127.0.0.1.
          </li>
          <li>
            The teacher opens the room&apos;s <b>Portfolio</b> link above (Work to check), ticks the check and approves.
          </li>
          <li>
            <b>Parent link:</b> the teacher makes it in the room&apos;s Portfolio tab, under <b>Walls</b>{" "}
            (&quot;Make parent link&quot;), and copies it. Open it in a private window: the grown-up approves each piece there.
          </li>
          <li>
            <b>Public link:</b> it appears once something is published (after the grown-up says yes). The child sees
            &quot;See it as others will&quot; on their <code>/portfolio</code>; hiding a piece takes it off at once.
          </li>
        </ol>
      </Card>

      <Card>
        <h2 style={s.h2}>Start again</h2>
        <p style={{ ...s.muted, margin: "0 0 10px", fontSize: 14 }}>
          Reset puts the shared demo data back to the seed. Each browser address also keeps its own saved state; clear it too for a completely fresh start.
        </p>
        <div style={s.row}>
          <button type="button" style={s.btn} onClick={() => void reset()}>
            Reset demo data
          </button>
          <a style={s.ghost} href={`${teacherOrigin}/demo.html?clear=1`}>
            Clear teacher browser data
          </a>
          <a style={s.ghost} href={`${childOrigin}/demo.html?clear=1`}>
            Clear child browser data
          </a>
        </div>
      </Card>

      <p style={{ ...s.muted, margin: "18px 0 0", fontSize: 14 }}>
        How to run this on a Mac, the 10-minute team demo and the known limitations:{" "}
        <code>client/demo/RUN-ON-MAC.md</code> in the repo.
      </p>
    </main>
  );
}
