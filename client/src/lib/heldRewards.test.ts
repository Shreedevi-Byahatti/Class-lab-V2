/**
 * Rubric 22: during a teacher hold, no reward pop-up may cover the held
 * visual, action or feedback. For the lessons in HELD_REWARD_LESSONS the
 * Toaster renders nothing (rewards are still earned); every other lesson
 * keeps its toasts. And the Grade 1 Check button sits clear of the host's
 * feedback strip. Run: `node --import tsx --test`. No network.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { installDom } from "./testDom.mjs";

installDom("https://offline.invalid/projects");
(globalThis as { CustomEvent?: unknown }).CustomEvent = window.CustomEvent;
const SRC = new URL("../", import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export async function resolve(s, c, n) { return n(s.startsWith("@/") ? ${JSON.stringify(SRC)} + s.slice(2) : s, c); }`)}`);
register(`data:text/javascript,${encodeURIComponent(`export async function load(u, c, n) { const o = await n(u, c); if (o.source == null || !u.includes("/client/src/")) return o; const s = typeof o.source === "string" ? o.source : new TextDecoder().decode(o.source); return { ...o, source: s.replace(/import\\.meta\\.glob\\b/g, "((..._a) => ({}))").replace(/Blockly\\.Css\\.register\\(/g, "Blockly.Css?.register?.(") }; }`)}`);

const React = await import("react");
(globalThis as { React?: unknown }).React = React;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const { createElement, act } = React;
const { createRoot } = await import("react-dom/client");
const { useStore } = await import("../store");
const { Toaster } = await import("../components/profile/Toaster");
const { HELD_REWARD_LESSONS, toastCornerFor } = await import("./doodleWorld");

test("the corner stays held while the lesson JSON loads late (G1-5 walk: 'raised' used to overwrite 'held')", () => {
  const id = "doodle-l1-name-check";
  // first render: route id only; then the lesson arrives (it is strictOrder)
  assert.equal(toastCornerFor(id, undefined), "held");
  assert.equal(toastCornerFor(id, { strictOrder: true }), "held");
  assert.equal(toastCornerFor(id, { strictOrder: true, runtime: "web" }), "held");
  // every other lesson keeps exactly its previous corner
  assert.equal(toastCornerFor("blip-l1-hatch", { strictOrder: true }), "raised");
  assert.equal(toastCornerFor("planner-blocks", { runtime: "web" }), "left");
  assert.equal(toastCornerFor("python-lab", { pyMachine: {}, strictOrder: true }), "left");
  assert.equal(toastCornerFor("robo-big-day-out", {}), "right");
  assert.equal(toastCornerFor(undefined, undefined), "right");
});
const { QuestionPanel } = await import("../components/concepts/ConceptBeats");

function mountToaster(): HTMLElement {
  const el = document.createElement("div");
  document.body.appendChild(el);
  act(() => createRoot(el).render(createElement(Toaster)));
  return el;
}

test("held: the paid Doodle L1 shows no toast and no confetti", () => {
  assert.ok(HELD_REWARD_LESSONS.has("doodle-l1-name-check"));
  assert.ok(HELD_REWARD_LESSONS.has("doodle-l1-meet-ai"));
  assert.ok(HELD_REWARD_LESSONS.has("doodle-l2-make-examples"));
  assert.ok(HELD_REWARD_LESSONS.has("doodle-l4-find-where"));
  assert.ok(HELD_REWARD_LESSONS.has("doodle-l5-make-better"));
  assert.ok(HELD_REWARD_LESSONS.has("ai02-n01-guessing-machine"));
  assert.ok(HELD_REWARD_LESSONS.has("ai02-n02-teach-your-own-ai"));
  assert.ok(HELD_REWARD_LESSONS.has("ai02-n03-test-new-drawings"));
  useStore.setState({ toastCorner: "held", toasts: [{ id: 1, kind: "badge", title: "Badge", body: "x" }] } as never);
  const el = mountToaster();
  assert.equal(el.innerHTML, "");
});

test("every other lesson keeps its toasts", () => {
  useStore.setState({ toastCorner: "right", toasts: [{ id: 2, kind: "xp", title: "+5 XP", body: "Quick check" }] } as never);
  const el = mountToaster();
  assert.ok(el.querySelector('[role="status"]'), "the toast stack renders");
});

const beat = { caption: "Q?", submit: "confirm", options: [{ label: "A", correct: true }, { label: "B" }, { label: "C" }] };
function panelRoot(withStrip: boolean): HTMLElement {
  const el = document.createElement("div");
  document.body.appendChild(el);
  act(() => createRoot(el).render(createElement(QuestionPanel, { beat: beat as never, beatIndex: 0, saved: null, projectId: "H",
    onAnswer: () => {}, onResolved: () => {}, ...(withStrip ? { onFeedback: () => {} } : {}) })));
  return el.firstElementChild as HTMLElement;
}

test("confirm mode under a feedback strip reserves the strip's height below Check", () => {
  assert.equal(panelRoot(true).style.paddingBottom, "72px");
  assert.equal(panelRoot(false).style.paddingBottom, "", "no strip, no reserved space");
});
