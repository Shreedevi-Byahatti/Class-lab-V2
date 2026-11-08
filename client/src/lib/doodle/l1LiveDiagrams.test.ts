/**
 * The paid Lesson 1's card diagrams, rendered: Intro 3's names-only cards show
 * no card numbers (a number means nothing before Learn 5), and the numbered
 * grid keeps them. Run: `node --import tsx --test`. No network.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { installDom } from "../testDom.mjs";

installDom("https://offline.invalid/projects");
const SRC = new URL("../../", import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export async function resolve(s, c, n) { return n(s.startsWith("@/") ? ${JSON.stringify(SRC)} + s.slice(2) : s, c); }`)}`);
register(`data:text/javascript,${encodeURIComponent(`export async function load(u, c, n) { const o = await n(u, c); if (o.source == null || !u.includes("/client/src/")) return o; const s = typeof o.source === "string" ? o.source : new TextDecoder().decode(o.source); return { ...o, source: s.replace(/import\\.meta\\.glob\\b/g, "((..._a) => ({}))").replace(/Blockly\\.Css\\.register\\(/g, "Blockly.Css?.register?.(") }; }`)}`);
(globalThis as { HTMLCanvasElement?: unknown }).HTMLCanvasElement = window.HTMLCanvasElement;
// jsdom has no 2d canvas: a thumbnail that paints into nothing is enough here
const ctx = new Proxy({ createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) } as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : () => {}) });
window.HTMLCanvasElement.prototype.getContext = (() => ctx) as never;

const React = await import("react");
(globalThis as { React?: unknown }).React = React;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const { act } = React;
const { createRoot } = await import("react-dom/client");
const { renderLiveDiagram } = await import("../../components/concepts/DoodleL1LiveDiagrams");

function draw(key: string): HTMLElement {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => root.render(renderLiveDiagram(key, false) as never));
  return el;
}

test("doodle-l1-cards:names: six cards, picture + name, no numbers", () => {
  const el = draw("doodle-l1-cards:names");
  const cards = [...el.querySelectorAll("[data-card]")];
  assert.equal(cards.length, 6);
  for (const c of cards) assert.ok(!/\d/.test(c.textContent ?? ""), `no number on ${c.getAttribute("data-card")}: "${c.textContent}"`);
  assert.deepEqual(cards.map((c) => c.textContent), ["Circle", "Circle", "Circle", "Triangle", "Triangle", "Triangle"]);
});

test("doodle-l1-cards keeps its numbers (Learn 5 points at card N)", () => {
  const el = draw("doodle-l1-cards");
  assert.deepEqual([...el.querySelectorAll("[data-card]")].map((c) => c.textContent), ["1Circle", "2Circle", "3Circle", "4Triangle", "5Triangle", "6Triangle"]);
});
