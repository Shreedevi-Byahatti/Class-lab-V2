import React, { useEffect, useState } from "react";
import { BeatCaptionContext } from "./tinyScenes";

/**
 * Build Your Planner (planner-app), Grade 7-8 beat scenes — CODED + ANIMATED,
 * NOT images (they reflow to any panel size, unlike a fixed-aspect PNG). A
 * `beat.scene` id maps here via ConceptBeats' SCENES; caption comes from the
 * lesson JSON via BeatCaptionContext.
 *
 * Fit rule (learned from ConceptBeats' fitter): content is authored to ~420px
 * TALL and the card CLIPS overflow, so keep each scene portrait-ish (aspect
 * w/h ≲ 4:3). House style: ClassLab purple #8839ef + teal #0ea5e9 + amber
 * #f59e0b on white; motion is a small phase loop + a couple of keyframes.
 */

const PURPLE = "#8839ef", TEAL = "#0ea5e9", AMBER = "#f59e0b", INK = "#1e293b", MUTE = "#64748b", LINE = "#cbd5e1";

function Caption({ alt }: { alt: string }) {
  const cap = React.useContext(BeatCaptionContext);
  const text = cap && cap.trim() ? cap : alt;
  return (
    <div className="text-center font-extrabold leading-snug" style={{ fontSize: 18, color: INK, maxWidth: 520 }}>
      {text.split(/(\*\*[^*]+\*\*)/g).map((s, i) => (s.startsWith("**") && s.endsWith("**") ? <span key={i} style={{ color: PURPLE }}>{s.slice(2, -2)}</span> : <React.Fragment key={i}>{s}</React.Fragment>))}
    </div>
  );
}

/** Phone frame wrapper (shared). */
function Phone({ w = 150, children, glow }: { w?: number; children: React.ReactNode; glow?: string }) {
  return (
    <div style={{ width: w, height: w * 1.9, borderRadius: w * 0.16, background: "#0b0b12", padding: w * 0.05, position: "relative", boxShadow: glow ? `0 0 0 3px ${glow}55, 0 16px 34px rgba(24,17,45,.25)` : "0 12px 28px rgba(24,17,45,.2)", transition: "box-shadow .4s ease" }}>
      <div style={{ position: "absolute", top: w * 0.05, left: "50%", transform: "translateX(-50%)", width: w * 0.3, height: w * 0.06, background: "#0b0b12", borderRadius: 8, zIndex: 2 }} />
      <div style={{ height: "100%", borderRadius: w * 0.12, overflow: "hidden", background: "#fff" }}>{children}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BEAT 3 — "Bones, skin, and brain": a STATIC (no motion) graphic — three rows,
// one per file, each naming the body-part metaphor + a mini-preview showing what
// that file adds: HTML = wireframe (bones) · CSS = coloured (skin) · JS = a live
// check (brain). Distinct from beat 4's step pipeline.
// ─────────────────────────────────────────────────────────────────────────────

/** A little phone showing the app in one state: 0 wireframe(bones) · 1
 *  coloured(skin) · 2 live(brain). `w` scales the whole mock so the same
 *  component reads clearly in a large landscape figure band. */
function MiniPhoneState({ state, accent, w = 64 }: { state: number; accent: string; w?: number }) {
  const painted = state >= 1;
  const live = state >= 2;
  const dots = [PURPLE, TEAL, AMBER];
  const s = w / 64; // scale internals proportionally to the frame width
  return (
    <Phone w={w} glow={accent}>
      <div style={{ height: 18 * s, margin: painted ? 0 : 4 * s, borderRadius: painted ? 0 : 5 * s, background: painted ? PURPLE : "transparent", border: painted ? "none" : `${1.5 * s}px dashed ${LINE}` }} />
      <div style={{ padding: 6 * s, display: "flex", flexDirection: "column", gap: 6 * s }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 * s }}>
            <div style={{ width: 9 * s, height: 9 * s, borderRadius: 3 * s, background: live && i === 0 ? "#22c55e" : painted ? dots[i] : "transparent", border: painted ? "none" : `${1.5 * s}px dashed ${LINE}`, display: "grid", placeItems: "center", color: "#fff", fontSize: 6 * s, fontWeight: 900 }}>{live && i === 0 ? "✓" : ""}</div>
            <div style={{ flex: 1, height: 6 * s, borderRadius: 3 * s, background: painted ? "#eef1f6" : "transparent", border: painted ? "none" : `${1.5 * s}px dashed ${LINE}` }} />
          </div>
        ))}
      </div>
    </Phone>
  );
}

const LAYERS = [
  { file: "HTML", part: "the bones", desc: "structure", emoji: "🦴", color: PURPLE, state: 0 },
  { file: "CSS", part: "the skin", desc: "colour & style", emoji: "🎨", color: TEAL, state: 1 },
  { file: "JS", part: "the brain", desc: "the actions", emoji: "🧠", color: AMBER, state: 2 },
];

function ThreeFilesScene() {
  return (
    <div className="h-full w-full flex items-center justify-center gap-3 px-6 py-5" style={{ color: INK }}>
      {LAYERS.map((L, i) => (
        <React.Fragment key={L.file}>
          <div className="flex flex-col items-center" style={{ gap: 12, width: 150 }}>
            <MiniPhoneState state={L.state} accent={L.color} w={108} />
            <div className="text-center" style={{ lineHeight: 1.25 }}>
              <div style={{ fontSize: 22, fontWeight: 900 }}>{L.emoji} <span style={{ color: L.color }}>{L.file}</span></div>
              <div style={{ fontSize: 18, fontWeight: 800, color: INK }}>{L.part}</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: MUTE }}>{L.desc}</div>
            </div>
          </div>
          {i < LAYERS.length - 1 && <div style={{ fontSize: 34, fontWeight: 900, color: "#cbd5e1", alignSelf: "center", marginTop: -56 }}>+</div>}
        </React.Fragment>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BEAT 4 — "You pick, then you build": a straightforward horizontal 3-STEP flow
// (Pick → Build → Come alive), each step a labelled visual, with arrows and an
// animated highlight travelling across.
// ─────────────────────────────────────────────────────────────────────────────

function StepCard({ n, label, accent, active, children }: { n: number; label: string; accent: string; active: boolean; children: React.ReactNode }) {
  return (
    <div style={{ width: 138, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, borderRadius: 16, background: "#fff", border: `2px solid ${active ? accent : "#e9ecf3"}`, boxShadow: active ? `0 10px 24px ${accent}33` : "0 1px 3px rgba(0,0,0,.05)", padding: "12px 10px 14px", transform: active ? "translateY(-4px)" : "none", transition: "all .35s cubic-bezier(.34,1.56,.64,1)" }}>
      <div style={{ width: 26, height: 26, borderRadius: 999, background: active ? accent : "#eef1f6", color: active ? "#fff" : MUTE, display: "grid", placeItems: "center", fontWeight: 900, fontSize: 14, transition: "all .3s" }}>{n}</div>
      <div style={{ height: 150, display: "grid", placeItems: "center" }}>{children}</div>
      <div style={{ fontSize: 12.5, fontWeight: 800, color: active ? INK : MUTE, textAlign: "center", lineHeight: 1.2, minHeight: 30 }}>{label}</div>
    </div>
  );
}

function Arrow({ lit }: { lit: boolean }) {
  return <div style={{ alignSelf: "center", fontSize: 22, fontWeight: 900, color: lit ? AMBER : "#d4d9e4", transition: "color .3s" }}>→</div>;
}

/** Step 1 — pick: three planner thumbnails, one chosen (ring + check). */
function PickVisual({ active }: { active: boolean }) {
  const colors = [PURPLE, TEAL, AMBER];
  return (
    <div className="flex flex-col" style={{ gap: 7 }}>
      {colors.map((c, i) => (
        <div key={i} style={{ width: 64, height: 34, borderRadius: 8, overflow: "hidden", background: "#fff", border: `2px solid ${active && i === 0 ? c : "#e6e9f2"}`, boxShadow: active && i === 0 ? `0 4px 12px ${c}55` : "none", transform: active && i === 0 ? "scale(1.06)" : "none", transition: "all .3s", position: "relative" }}>
          <div style={{ height: 11, background: c, opacity: active && i === 0 ? 1 : 0.55 }} />
          {active && i === 0 && <div style={{ position: "absolute", right: 3, bottom: 2, width: 15, height: 15, borderRadius: 999, background: "#22c55e", color: "#fff", fontSize: 10, fontWeight: 900, display: "grid", placeItems: "center" }}>✓</div>}
        </div>
      ))}
    </div>
  );
}

/** Step 2 — build: a phone whose rows assemble, with a code tag. */
function BuildVisual({ active }: { active: boolean }) {
  return (
    <div style={{ position: "relative" }}>
      <Phone w={70}>
        <div style={{ height: 20, background: PURPLE }} />
        <div style={{ padding: 7, display: "flex", flexDirection: "column", gap: 6 }}>
          {[0, 1, 2].map((i) => <div key={i} style={{ height: 8, borderRadius: 4, background: i < 2 ? "#e7eaf1" : "transparent", border: i < 2 ? "none" : `1.5px dashed ${LINE}`, opacity: active ? 1 : 0.6 }} />)}
        </div>
      </Phone>
      <div style={{ position: "absolute", right: -10, top: 40, fontSize: 20, animation: active ? "pl-bob 1.1s ease-in-out infinite" : "none" }}>🔧</div>
      <div style={{ position: "absolute", left: -14, top: -6, background: "#fff", border: `2px solid ${TEAL}`, borderRadius: 8, padding: "1px 6px", fontSize: 12, fontWeight: 900, color: TEAL }}>{"</>"}</div>
    </div>
  );
}

/** Step 3 — come alive: a full app glowing, with a check + sparkle. */
function AliveVisual({ active }: { active: boolean }) {
  const rows = [PURPLE, TEAL, AMBER];
  return (
    <div style={{ position: "relative" }}>
      <Phone w={70} glow={active ? AMBER : undefined}>
        <div style={{ height: 20, background: PURPLE }} />
        <div style={{ padding: 7, display: "flex", flexDirection: "column", gap: 6 }}>
          {rows.map((c, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <div style={{ width: 10, height: 10, borderRadius: 3, background: i === 0 ? "#22c55e" : c, display: "grid", placeItems: "center", color: "#fff", fontSize: 7, fontWeight: 900 }}>{i === 0 ? "✓" : ""}</div>
              <div style={{ flex: 1, height: 8, borderRadius: 4, background: "#eef1f6" }} />
            </div>
          ))}
        </div>
      </Phone>
      {active && <div style={{ position: "absolute", right: -12, top: -8, fontSize: 18, animation: "pl-tw 1.2s ease-in-out infinite" }}>✨</div>}
    </div>
  );
}

function PickBuildScene() {
  const [active, setActive] = useState(0);
  useEffect(() => { const id = setInterval(() => setActive((a) => (a + 1) % 3), 1400); return () => clearInterval(id); }, []);
  const steps = [
    { label: "Pick your planner", node: <PickVisual active={active === 0} /> },
    { label: "Build it, step by step", node: <BuildVisual active={active === 1} /> },
    { label: "Watch it come alive", node: <AliveVisual active={active === 2} /> },
  ];
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-5 px-3 py-4" style={{ color: INK }}>
      <div className="flex items-stretch" style={{ gap: 8 }}>
        {steps.map((s, i) => (
          <React.Fragment key={i}>
            <StepCard n={i + 1} label={s.label} accent={[PURPLE, TEAL, AMBER][i]} active={active === i}>{s.node}</StepCard>
            {i < steps.length - 1 && <Arrow lit={active > i} />}
          </React.Fragment>
        ))}
      </div>
      <Caption alt="**Pick**, **build**, then watch it come **alive** 🚀" />
      <style>{`
        @keyframes pl-tap{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
        @keyframes pl-bob{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-4px) rotate(-12deg)}}
        @keyframes pl-tw{0%,100%{transform:scale(1);opacity:.7}50%{transform:scale(1.25);opacity:1}}
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STEP 4 · "Build your list" — first-timer HTML foundation.
// ─────────────────────────────────────────────────────────────────────────────

/** One labelled piece of a tag: the code box on top, what-it-is below. */
function TagPart({ code, label, color, content }: { code: string; label: string; color: string; content?: boolean }) {
  return (
    <div className="flex flex-col items-center" style={{ gap: 9 }}>
      <div style={{ fontFamily: "ui-monospace, SFMono-Regular, monospace", fontSize: 29, fontWeight: 800, color: content ? "#7a5b00" : color, padding: "8px 13px", borderRadius: 12, background: content ? "#fff6d6" : `${color}14`, border: content ? "2px dashed #e0c74a" : `2px solid ${color}33` }}>{code}</div>
      <div style={{ fontSize: 15, fontWeight: 700, color: MUTE, whiteSpace: "nowrap" }}>{label}</div>
    </div>
  );
}

/** Beat: what an HTML TAG is — `<h1>` wraps content, `</h1>` closes it, and the
 *  phone shows the result. The gap for a first-timer: they'd never seen the
 *  angle-bracket syntax explained. */
function HtmlTagScene() {
  return (
    <div className="h-full w-full flex items-center justify-center gap-7 px-7 py-5" style={{ color: INK }}>
      <div className="flex items-end" style={{ gap: 7 }}>
        <TagPart code="<h1>" label="start tag" color={PURPLE} />
        <TagPart code="My Planner" label="your words" color={INK} content />
        <TagPart code="</h1>" label={"end tag · note the /"} color={PURPLE} />
      </div>
      <div style={{ fontSize: 40, color: LINE, fontWeight: 900 }}>→</div>
      <Phone w={150}>
        <div style={{ height: 40, background: PURPLE, display: "flex", alignItems: "center", paddingLeft: 12 }}>
          <div style={{ fontSize: 15, fontWeight: 900, color: "#fff" }}>My Planner</div>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          {[0, 1, 2].map((i) => <div key={i} style={{ height: 9, borderRadius: 4, background: "#eef1f6" }} />)}
        </div>
      </Phone>
    </div>
  );
}

/** A small numbered legend row. `big` scales it up for the large figure band. */
function Legend({ n, color, title, desc, big }: { n: number; color: string; title: string; desc: string; big?: boolean }) {
  const chip = big ? 32 : 24;
  return (
    <div className="flex items-start" style={{ gap: big ? 12 : 9 }}>
      <div style={{ width: chip, height: chip, flexShrink: 0, borderRadius: 999, background: color, color: "#fff", fontWeight: 900, fontSize: big ? 16 : 13, display: "grid", placeItems: "center" }}>{n}</div>
      <div style={{ textAlign: "left" }}>
        <div style={{ fontSize: big ? 18 : 15, fontWeight: 900, color: INK }}>{title}</div>
        <div style={{ fontSize: big ? 14 : 12.5, fontWeight: 600, color: MUTE }}>{desc}</div>
      </div>
    </div>
  );
}

/** Beat: the two things you add — a FORM to type in (input + Add) and a LIST to
 *  show them (empty for now, code fills it). The phone shows both, colour-keyed
 *  to the legend, so a first-timer sees what the code produces. */
function FormListScene() {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-4 py-4" style={{ color: INK }}>
      <div className="flex items-center" style={{ gap: 18 }}>
        <Phone w={112} glow={PURPLE}>
          <div style={{ height: 26, background: PURPLE }} />
          {/* the form: input + Add (purple) */}
          <div style={{ padding: 9, display: "flex", gap: 6 }}>
            <div style={{ flex: 1, height: 20, borderRadius: 6, border: `2px solid ${PURPLE}`, background: "#faf8ff" }} />
            <div style={{ width: 30, height: 20, borderRadius: 6, background: PURPLE, color: "#fff", fontSize: 9, fontWeight: 900, display: "grid", placeItems: "center" }}>Add</div>
          </div>
          {/* the list: empty dashed lines (teal) */}
          <div style={{ padding: "2px 9px", display: "flex", flexDirection: "column", gap: 7 }}>
            {[0, 1, 2].map((i) => <div key={i} style={{ height: 9, borderRadius: 4, border: `1.5px dashed ${TEAL}` }} />)}
          </div>
        </Phone>
        <div className="flex flex-col" style={{ gap: 14 }}>
          <Legend n={1} color={PURPLE} title="A form" desc="type a task, then Add" />
          <Legend n={2} color={TEAL} title="A list" desc="shows your tasks, empty for now" />
        </div>
      </div>
      <Caption alt="Add a place to **type** + a place to **show** 📋" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EVENTS · "A tap runs your code" — the events-teach concept: tapping Add fires
// an event, the code runs, and a NEW task row drops into the list. (Distinct
// from FormListScene, which just shows the empty form+list an earlier step
// builds — that scene taught the wrong idea on the events page.)
// ─────────────────────────────────────────────────────────────────────────────
function EventsScene() {
  const [n, setN] = useState(0); // how many rows are shown (loops 1→2→3)
  const [tap, setTap] = useState(false);
  useEffect(() => {
    const id = setInterval(() => {
      setTap(true);
      setTimeout(() => setTap(false), 420);
      setTimeout(() => setN((k) => (k + 1) % 3), 520);
    }, 1700);
    return () => clearInterval(id);
  }, []);
  const tasks = ["Maths sheet", "Read a book", "Football"];
  return (
    <div className="h-full w-full flex items-center justify-center gap-6 px-7 py-5" style={{ color: INK }}>
      <Phone w={150} glow={AMBER}>
        <div style={{ height: 34, background: PURPLE }} />
        <div style={{ padding: 12, display: "flex", gap: 8, alignItems: "center" }}>
          <div style={{ flex: 1, height: 26, borderRadius: 8, border: `2px solid ${PURPLE}`, background: "#faf8ff" }} />
          <div style={{ position: "relative", width: 44, height: 26, borderRadius: 8, background: AMBER, color: "#fff", fontSize: 12, fontWeight: 900, display: "grid", placeItems: "center", transform: tap ? "scale(0.88)" : "scale(1)", transition: "transform .16s", boxShadow: tap ? `0 0 0 5px ${AMBER}44` : "none" }}>
            Add
            <span style={{ position: "absolute", right: -11, bottom: -13, fontSize: 19, animation: "pl-evtap 1.7s ease-in-out infinite" }} aria-hidden>👆</span>
          </div>
        </div>
        <div style={{ padding: "3px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
          {tasks.slice(0, n + 1).map((t, i) => (
            <div key={i} style={{ height: 24, borderRadius: 7, background: i === n ? "#eafff2" : "#eef1f6", border: i === n ? "2px solid #22c55e" : "2px solid transparent", display: "flex", alignItems: "center", padding: "0 9px", fontSize: 11, fontWeight: 700, color: INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", animation: i === n ? "pl-evdrop .42s ease" : "none" }}><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t}</span></div>
          ))}
        </div>
      </Phone>
      <div style={{ fontSize: 40, color: LINE, fontWeight: 900 }}>→</div>
      <div className="flex flex-col" style={{ gap: 20 }}>
        <Legend n={1} color={AMBER} title="Tap Add" desc="the event fires" big />
        <Legend n={2} color="#22c55e" title="Code runs" desc="a new row appears" big />
      </div>
      <style>{`
        @keyframes pl-evtap{0%,100%{transform:translateY(0)}45%{transform:translateY(-6px)}55%{transform:translateY(-6px)}}
        @keyframes pl-evdrop{0%{opacity:0;transform:translateY(-7px)}100%{opacity:1;transform:translateY(0)}}
      `}</style>
    </div>
  );
}

export const PLANNER_SCENES: Record<string, React.ComponentType> = {
  "planner-three-files": ThreeFilesScene,
  "planner-pick-build": PickBuildScene,
  "planner-html-tag": HtmlTagScene,
  "planner-form-list": FormListScene,
  "planner-events": EventsScene,
};
