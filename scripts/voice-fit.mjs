// Shared "does this board screen fit?" check for the M8 voice playtests.
// A child must never have to scroll to reach the question and its answer
// tiles (Suneet 2026-10-30: no avoidable scroll, one decision visible per
// screen). Measured as a student does: `.hb-body` scrollHeight - clientHeight
// at 1366x768 and 1024x768, plus the question title and every named answer
// tile lying inside the `.hb-body` box (so they are on screen, not below it).
// The developer-preview strip is part of the measured body on purpose.
export const FIT_SIZES = [[1366, 768], [1024, 768]];

/** @param {import("playwright").Page} page
 *  @param {(name: string, got: unknown, want: unknown) => void} check
 *  @param {string} label  e.g. `${vp} no-wait judge 1`
 *  @param {string[]} tiles data-testids that must be fully inside the body box */
export async function fitCheck(page, check, label, tiles = []) {
  const back = page.viewportSize();
  for (const [w, h] of FIT_SIZES) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(350);
    const r = await page.evaluate((ids) => {
      const body = document.querySelector(".vb-board .hb-body");
      if (!body) return { missing: true };
      const b = body.getBoundingClientRect();
      const out = [];
      const inside = (name, el) => {
        if (!el) { out.push(`${name} (not found)`); return; }
        const r = el.getBoundingClientRect();
        if (r.top < b.top - 1 || r.bottom > b.bottom + 1) out.push(`${name} (${Math.round(r.top)}..${Math.round(r.bottom)} vs body ${Math.round(b.top)}..${Math.round(b.bottom)})`);
      };
      inside("question title", document.querySelector(".vb-stepcard-title"));
      for (const id of ids) inside(id, document.querySelector(`[data-testid="${id}"]`));
      return { over: body.scrollHeight - body.clientHeight, out };
    }, tiles);
    if (r.missing) { check(`${label} · fits ${w}x${h}`, "no .hb-body", "fits"); continue; }
    console.log(`  FIT ${label} @${w}x${h}: overflow ${r.over}px`);
    check(`${label} · fits ${w}x${h} (no scroll, title and tiles on screen)`, { over: Math.max(0, r.over), offscreen: r.out }, { over: 0, offscreen: [] });
  }
  await page.setViewportSize(back);
  await page.waitForTimeout(250);
}
