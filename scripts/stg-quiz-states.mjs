// Every play-look layout and format through every state it has, at two panel sizes, on the local preview
// (/preview-quiz.html?states=1: the real quiz player and its real feedback strip, played by script).
// States: idle · wrong pick (one retry left) · tries used up (the answer shown) · right pick · Check mode:
// selected, checked right, checked wrong, checked wrong twice · prediction: locked in.
// Per screen it measures (PLAY-DESIGN-RULES.md 4 and 5): a tile's text cut off, the answers running past the
// panel, the question box needing a scrollbar, the question over 3 lines, where the question slot sits (it
// must be the same everywhere), which strip shows, the strip covering an answer, page errors.
// node scripts/stg-quiz-states.mjs <outDir>
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";
const out = process.argv[2] ?? "/tmp/quiz-states";
const origin = "http://localhost:5244";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ids = ["row", "list", "grid", "two", "figure", "pictures", "question-picture", "check-mode", "check-grid", "prediction", "longest-real", "three-lines"];
// the strip each state must show (null = none: idle, selected, a prediction is never graded)
const STRIP = { idle: null, selected: null, locked: null, wrong: "wrong", "checked-wrong": "wrong", right: "correct", "checked-right": "correct", "answer-shown": "revealed", "check-answer-shown": "revealed" };
const browser = await launchChromium();
const rows = [];
for (const [w, h, size] of [[1227, 754, "big"], [850, 542, "mid"], [814, 675, "laptop"]]) {
  for (const id of ids) {
    const ctx = await browser.newContext({ viewport: { width: 2 * w + 120, height: 1400 } });
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 140)));
    await page.goto(`${origin}/preview-quiz.html?states=1&case=${id}&w=${w}&h=${h}`);
    await sleep(5000); // the longest script is 4 taps, 700ms apart, after the quiz mounts
    const panels = await page.evaluate(() => [...document.querySelectorAll("section[data-state]")].map((sec) => {
      const box = sec.querySelector("[data-box]").getBoundingClientRect();
      const t = [...sec.querySelectorAll("[data-quiz-option]")];
      const cut = t.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent.trim().slice(0, 24));
      const past = t.filter((e) => { const r = e.getBoundingClientRect(); return r.left < box.left - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1; }).length;
      const panel = t[0]?.closest(".overflow-y-auto");
      const q = sec.querySelector("[data-question]"), slot = sec.querySelector("[data-question-slot]");
      const lines = q ? Math.round(q.getBoundingClientRect().height / parseFloat(getComputedStyle(q).lineHeight)) : null;
      const strip = sec.querySelector("[data-feedback-strip]");
      const stripTop = strip?.getBoundingClientRect().top;
      const covered = strip ? t.filter((e) => e.getBoundingClientRect().bottom > stripTop + 1).length : 0;
      return {
        state: sec.getAttribute("data-state"), layout: sec.querySelector("[data-quiz-layout]")?.getAttribute("data-quiz-layout"),
        states: t.map((e) => e.getAttribute("data-quiz-state")), cut, past, scrolls: panel ? panel.scrollHeight > panel.clientHeight + 1 : null,
        lines, slotTop: slot ? Math.round(slot.getBoundingClientRect().top - box.top) : null, slotH: slot ? Math.round(slot.getBoundingClientRect().height) : null,
        strip: strip?.getAttribute("data-feedback-strip") ?? null, stripText: strip?.textContent.trim().slice(0, 60) ?? "", covered,
      };
    }));
    const secs = page.locator("section[data-state]");
    for (let k = 0; k < panels.length; k++) await secs.nth(k).screenshot({ path: `${out}/${size}-${id}-${panels[k].state}.png` });
    for (const p of panels) rows.push({ size, id, ...p, errors });
    await ctx.close();
  }
}
for (const r of rows) {
  const wrongStrip = r.strip !== STRIP[r.state];
  const bad = r.cut.length || r.past || r.scrolls || r.errors.length || r.lines > 3 || r.covered || wrongStrip;
  console.log(`${bad ? "CHECK" : "ok   "} ${r.size.padEnd(6)} ${r.id.padEnd(16)} ${r.state.padEnd(18)} layout=${r.layout} q=${r.lines}L slot@${r.slotTop}/${r.slotH}px strip=${r.strip ?? "-"}${wrongStrip ? "(want " + STRIP[r.state] + ")" : ""} tiles=${r.states.join(",")}${r.cut.length ? " CUT:" + r.cut.join("|") : ""}${r.past ? " PAST:" + r.past : ""}${r.scrolls ? " SCROLLS" : ""}${r.covered ? " UNDER-STRIP:" + r.covered : ""}${r.errors.length ? " ERR:" + r.errors[0] : ""}`);
}
const slots = new Set(rows.filter((r) => r.slotTop != null).map((r) => `${r.slotTop}/${r.slotH}`));
console.log(`question slot positions seen: ${[...slots].join(" ")} (one value = the same place on every screen)`);
console.log(`${rows.length} screens, ${rows.filter((r) => r.cut.length || r.past || r.scrolls || r.errors.length || r.lines > 3 || r.covered || r.strip !== STRIP[r.state]).length} to check`);
await browser.close();
