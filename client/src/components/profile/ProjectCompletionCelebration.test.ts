// The "You did it!" card after a lesson, rendered for real in a jsdom window
// with mocked timers. A Grade 1 reader takes her time: staging QA tapped
// "Awesome!" about 12 s after Finish, the card had already closed itself at
// 6.5 s and its 1.2 s tap shield was gone, so the tap opened the unrelated demo
// lesson underneath. A tap meant for this card must always land on this card.
// Run: `node --import tsx --test`.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { installDom } from "../../lib/testDom.mjs";

installDom();
const { createElement, act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { useStore } = await import("../../store");
const { ProjectCompletionCelebration } = await import("./ProjectCompletionCelebration");

const ID = "doodle-l1-two-jobs";
const finished = () => ({
  ...useStore.getState().projects[ID],
  projectId: ID,
  completedTaskIds: Array.from({ length: 13 }, (_, i) => `t${i}`),
  wonTaskIds: [],
  outputIds: [],
  assetIds: [],
  totalElapsedMs: 29 * 60_000,
  startedAt: 1,
  completedAt: 1_000,
  celebratedCompletionAt: undefined,
});

function mount(project: object = finished()) {
  useStore.setState({ projects: { [ID]: project } } as never);
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => root.render(createElement(ProjectCompletionCelebration)));
  const awesome = () => [...el.querySelectorAll("button")].find((b) => b.textContent?.includes("Awesome"));
  const shield = () => el.querySelector('[data-testid="celebration-tap-shield"]');
  const wait = (ms: number) => act(() => mock.timers.tick(ms));
  const tap = (node: Element) =>
    act(() => {
      node.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
    });
  const done = () => {
    act(() => root.unmount());
    el.remove();
  };
  return { el, awesome, shield, wait, tap, done };
}

test("a slow reader's tap ~12 s after Finish still lands on the card, not the page under it", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const c = mount();
    assert.ok(c.awesome(), "card is shown");
    c.wait(12_000);
    const btn = c.awesome();
    assert.ok(btn, "the card is still there 12 s later: nothing under it can take the tap");
    c.tap(btn!);
    assert.equal(c.awesome(), undefined, "Awesome! closes the card");
    assert.ok(c.shield(), "a quick second tap hits the shield, not a lesson card");
    c.wait(700);
    assert.equal(c.shield(), null, "the page is usable again right after");
    c.done();
  } finally {
    mock.timers.reset();
  }
});

test("the card waits as long as it takes (a minute), then a tap anywhere on it closes it safely", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const c = mount();
    c.wait(60_000);
    const backdrop = c.el.querySelector(".fixed.inset-0");
    assert.ok(backdrop && c.awesome(), "still up after a minute");
    c.tap(backdrop!);
    assert.equal(c.awesome(), undefined);
    assert.ok(c.shield(), "the backdrop tap is shielded too");
    c.done();
  } finally {
    mock.timers.reset();
  }
});

test("it celebrates once and changes nothing else about the finished lesson", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const c = mount();
    const p = useStore.getState().projects[ID];
    assert.equal(p.celebratedCompletionAt, p.completedAt, "marked celebrated, so a reload does not replay it");
    assert.equal(p.completedTaskIds.length, 13, "progress untouched");
    c.tap(c.awesome()!);
    c.wait(700);
    c.done();
    const again = mount({ ...p });
    assert.equal(again.awesome(), undefined, "an already-celebrated completion never re-fires");
    again.done();
  } finally {
    mock.timers.reset();
  }
});
