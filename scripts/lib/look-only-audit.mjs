// Look-only audit (Suneet 2026-11-13/14: "a box means tap me"). On a board screen, lists every element in the
// activity display that LOOKS tappable (a border, a raised shadow, or a solid button-like fill with white
// text) but is not something the child can tap. A walk calls it after each screenshot when LOOK_AUDIT names
// a file; each finding is one JSON line there.
import { appendFileSync } from "node:fs";

export async function lookOnlyAudit(page, shotName) {
  const file = process.env.LOOK_AUDIT;
  if (!file) return;
  const found = await page.evaluate(() => {
    const display = document.querySelector("[data-activity-display]");
    if (!display) return [];
    const frame = display.closest("[data-activity-frame]");
    const task = frame?.getAttribute("data-activity-task") ?? "";
    const tappable = (el) => !!el.closest("button, a, input, select, textarea, [role=button], [data-match-left], [data-match-right]")
      || [...el.querySelectorAll("button, [role=button], canvas")].some((b) => { const r = b.getBoundingClientRect(), o = el.getBoundingClientRect(); return r.width * r.height > 0.6 * o.width * o.height; })
      || getComputedStyle(el).touchAction === "none" || getComputedStyle(el).cursor === "pointer" || getComputedStyle(el).cursor === "crosshair";
    const visible = (c) => c && c !== "transparent" && !/rgba\(.*,\s*0\)$/.test(c);
    const lum = (c) => { const m = c.match(/\d+(\.\d+)?/g); if (!m) return 1; const [r, g, b] = m.map(Number); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
    const out = [];
    for (const el of display.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.width < 30 || r.height < 20) continue;
      if (el instanceof SVGElement && el.tagName !== "svg") continue;
      const s = getComputedStyle(el);
      if (s.visibility === "hidden" || Number(s.opacity) === 0) continue;
      const sides = ["Top", "Right", "Bottom", "Left"].filter((k) => parseFloat(s[`border${k}Width`]) >= 1 && s[`border${k}Style`] !== "none" && visible(s[`border${k}Color`])).length;
      const reasons = [];
      if (sides >= 3) reasons.push(`border ${s.borderTopStyle} ${s.borderTopColor}`);
      if (s.boxShadow && s.boxShadow !== "none") reasons.push("shadow");
      if (visible(s.backgroundColor) && lum(s.backgroundColor) < 0.55 && lum(s.color) > 0.85) reasons.push(`solid fill ${s.backgroundColor}`);
      // a tinted panel or card (not white, not a small name tag): reads as a card or as "picked"
      else if (visible(s.backgroundColor) && lum(s.backgroundColor) < 0.985 && r.width >= 80 && r.height >= 60) reasons.push(`tint ${s.backgroundColor}`);
      // data-look-ok: an agreed exception (a dashed "it goes here" place)
      if (!reasons.length || tappable(el) || el.closest("[data-look-ok]")) continue;
      out.push({ task, tag: el.tagName.toLowerCase(), testid: el.getAttribute("data-testid") ?? el.closest("[data-testid]")?.getAttribute("data-testid") ?? "",
        text: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), why: reasons.join(", ") });
    }
    return out;
  });
  for (const f of found) appendFileSync(file, JSON.stringify({ shot: shotName, ...f }) + "\n");
}
