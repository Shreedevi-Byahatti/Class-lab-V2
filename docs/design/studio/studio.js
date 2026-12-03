/* Lesson Studio D-1 mock, round 4: a minimal CMS. This file: the top bar, the two list pages (modules, one module's
 * lessons) and the entry paths they own (inbox, avatar menu, the module's "more" menu, new lesson). The lesson
 * editor and its entry paths are in studio-lesson.js. Static: no backend. */
(function () {
  const C = window.CURRICULUM, S = window.STUDIO;
  const U = (window.U = {});
  const SCREENS = (window.SCREENS = {});
  const ai02 = C.lessonsByModule.AI02;

  U.esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  U.pic = (f) => `../../../client/public/tiny/doodle/${f}.webp`;
  U.st = (t, c = "") => `<span class="st ${c}">${t}</span>`;
  U.btn = (label, href, cls = "") => href ? `<a class="btn ${cls}" href="${href}">${label}</a>` : `<span class="btn ${cls}">${label}</span>`;
  U.seg = (items) => `<span class="seg">${items.map(([l, h, on]) => `<a href="${h}" class="${on ? "on" : ""}">${l}</a>`).join("")}</span>`;
  U.table = (cols, rows) => `<table class="t"><thead><tr>${cols.map(([h, c]) => `<th class="${c || ""}">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) =>
    `<tr class="${r.href ? "click" : ""}"${r.href ? ` onclick="location.hash='${r.href}'"` : ""}>${r.cells.map((x, i) => `<td class="${cols[i][1] || ""}">${x ?? ""}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  U.pop = (style, body, close, foot = "") => `<a class="scrim" href="${close}"></a><div class="pop" style="${style}">${body}${foot ? `<div class="foot">${foot}</div>` : ""}</div>`;
  U.side = (title, body, close, foot = "") => `<a class="scrim" href="${close}"></a><aside class="side"><div class="sh2"><b>${title}</b><a class="close" href="${close}">✕</a></div><div class="sb2">${body}</div>${foot ? `<div class="sf">${foot}</div>` : ""}</aside>`;
  U.dialog = (title, body, foot, close) => `<a class="scrim dim" href="${close}"></a><div class="dialog"><div class="dh"><b>${title}</b></div><div class="db">${body}</div><div class="df">${foot}</div></div>`;
  U.radio = (on, t, d) => `<div class="radio ${on ? "on" : ""}"><i></i><div><b>${t}</b>${d ? `<div class="muted">${d}</div>` : ""}</div></div>`;
  U.KIND = { intro: ["Introduction", "#a855f7"], unplugged: ["Unplugged", "#f59e0b"], practice: ["Puzzle", "#22c55e"], debug: ["Debug", "#ef4444"],
    checkpoint: ["Quiz", "#ec4899"], celebrate: ["Summary", "#0ea5e9"], teach: ["Learn", "#eab308"] };
  U.circle = (px = 48) => `<svg width="${px}" height="${px}" viewBox="0 0 64 64"><path d="M32 8c13 0 24 10 23 24s-11 23-24 23S8 45 9 31 19 8 33 9" fill="none" stroke="#1e66f5" stroke-width="4" stroke-linecap="round"/></svg>`;
  const GRIDS = { circle: ["00111100", "01100110", "11000011", "10000001", "10000001", "11000011", "01100110", "00111100"],
    triangle: ["00011000", "00011000", "00100100", "00100100", "01000010", "01000010", "11111111", "00000000"],
    square: ["11111111", "10000001", "10000001", "10000001", "10000001", "10000001", "10000001", "11111111"] };
  U.grid = (kind, px = 56) => { const s = px / 8; let r = `<svg width="${px}" height="${px}" viewBox="0 0 ${px} ${px}">`;
    GRIDS[kind].forEach((row, y) => [...row].forEach((v, x) => { r += `<rect x="${x * s + .5}" y="${y * s + .5}" width="${s - 1}" height="${s - 1}" rx="1.2" fill="${v === "1" ? "#38324f" : "#fff"}" stroke="#d6d0e8"/>`; }));
    return r + "</svg>"; };

  // a lesson's state in plain words: the first stage not yet approved
  const STATUS = { "AI02-N01": ["Waiting for code", "red"], "AI02-N02": ["Boards in review", "accent"], "AI02-N03": ["Learning in review", "accent"], "AI02-N04": ["Plan in review", "accent"], "AI02-N05": ["Plan drafting", "amber"] };
  const UPDATED = { "AI02-N01": "Yesterday", "AI02-N02": "16:42", "AI02-N03": "15:58", "AI02-N04": "15:20", "AI02-N05": "14:40" };

  // ── top bar: logo, breadcrumbs, inbox, avatar. The only chrome. ──────────────
  const ICON_SEARCH = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg>`;
  const ICON_INBOX = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M2 9h3.2l1 2h3.6l1-2H14"/><path d="M3.6 3h8.8L14 9v4H2V9z"/></svg>`;
  function top(crumbs, on) {
    return `<a class="logo" href="#/modules"><img src="../../../client/public/logo.png" alt="">Lesson Studio</a>
      <div class="crumbs">${crumbs.map(([l, h], i) => `<i>/</i>${i === crumbs.length - 1 ? `<b>${l}</b>` : `<a href="${h}">${l}</a>`}`).join("")}</div>
      <div class="right"><span class="env">Staging</span><a class="ib" title="Search">${ICON_SEARCH}</a><a class="ib ${on === "inbox" ? "on" : ""}" href="#/inbox" title="Waiting for you">${ICON_INBOX}<span class="dot">3</span></a>
        <a href="#/menu" title="Suneet"><span class="av">S</span></a></div>`;
  }

  // ── Modules ──────────────────────────────────────────────────────────────────
  SCREENS.modules = { crumbs: [], render(rest) {
    const band = ({ lc: "LC", jc: "JC", sc: "SC" })[rest[0]] || "";
    const mods = C.modules.filter((m) => !band || m.band === band).sort((a, b) => (b.id === "AI02") - (a.id === "AI02"));
    return `<div class="page"><div class="ph"><h1>Modules</h1>${U.btn("+ New lesson", "#/new", "primary")}</div><p class="sub">The ${C.modules.length} coding modules in Curriculum V2.</p>
      <div class="toolbar"><span class="search">${ICON_SEARCH} Search modules and lessons</span>${U.seg([["All", "#/modules", !band], ["Grades 1-2", "#/modules/lc", band === "LC"], ["Grades 3-5", "#/modules/jc", band === "JC"], ["Grades 6-8", "#/modules/sc", band === "SC"]])}</div>
      ${U.table([["Module"], ["Grade"], ["Lessons", "num"], ["Status"]], mods.map((m) => ({ href: m.id === "AI02" ? "#/module" : "",
        cells: [`<span class="ink">${U.esc(m.title)}</span><span class="id">${m.id}</span>`, { LC: "1-2", JC: "3-5", SC: "6-8" }[m.band], m.lessons, m.id === "AI02" ? U.st("In progress", "accent") : `<span class="faint">Not started</span>`] })))}</div>`;
  } };
  SCREENS.inbox = { crumbs: [], render() {
    const it = (t, d, h) => `<a class="li" href="${h}"><div class="grow"><div class="ink" style="font-weight:500">${t}</div><div class="faint">${d}</div></div></a>`;
    return { under: SCREENS.modules.render([]), layer: U.pop("top:48px;right:44px;width:340px", `<div class="ph2">Waiting for you</div>
      ${it("Approve board \"Which squares?\"", "Teach your own AI · step 7", "#/lesson")}${it("Review draft v6 from Claude Code", "Teach your own AI · Checkpoint 2", "#/lesson/versions")}${it("OK the cost of 2 new pictures", "Teach your own AI", "#/lesson/s/5")}`, "#/modules") };
  } };
  SCREENS.menu = { crumbs: [], render() {
    const li = (t, d) => `<a class="li"><div class="grow">${t}${d ? `<div class="faint">${d}</div>` : ""}</div></a>`;
    return { under: SCREENS.modules.render([]), layer: U.pop("top:48px;right:10px;width:260px", `<div class="ph2">Suneet <span class="faint" style="font-weight:500">Admin</span></div>
      ${li("Releases", "What is on staging and live")}${li("Templates", "The board templates, and requests")}${li("Pictures", "Every picture, where it is used")}${li("Rules", "From docs/LESSON-RULES.md")}${li("Activity")}${li("Members")}
      <div class="sep"></div>${li("Back to ClassLab")}${li("Sign out")}`, "#/modules") };
  } };

  // ── One module ───────────────────────────────────────────────────────────────
  function modulePage() {
    return `<div class="page"><div class="ph"><h1>Teach the Machine</h1><span class="row">${U.btn("⋯", "#/module/more", "plain")}${U.btn("+ New lesson", "#/new", "primary")}</span></div>
      <p class="sub">AI02 · Grades 1-2 · 11 lessons</p>
      ${U.table([["#", "num"], ["Lesson"], ["Status"], ["Updated"]], ai02.map(([id, t], i) => ({ href: id === "AI02-N02" ? "#/lesson" : "",
        cells: [i + 1, `<span class="ink">${U.esc(t)}</span>`, STATUS[id] ? U.st(...STATUS[id]) : `<span class="faint">Not started</span>`, `<span class="muted">${UPDATED[id] || ""}</span>`] })))}
      <p class="note">No AI02 lesson can go to staging until three code changes land. <a href="#/module/blocked">Why</a></p></div>`;
  }
  const MCRUMB = [["Modules", "#/modules"], ["Teach the Machine", "#/module"]];
  SCREENS.module = { crumbs: MCRUMB, render() { return modulePage(); } };
  SCREENS["module/more"] = { crumbs: MCRUMB, render() {
    const li = (t, h, d) => `<a class="li" href="${h}"><div class="grow">${t}${d ? `<div class="faint">${d}</div>` : ""}</div></a>`;
    return { under: modulePage(), layer: U.pop("top:122px;right:calc(50% - 400px);width:260px", `${li("Module brief", "#/module/more", "The story, what the child ends with")}${li("What lessons hand on", "#/module/carry", "Carry-forward between lessons")}${li("Activity", "#/module/more")}<div class="sep"></div>${li("Re-import curriculum rows", "#/module/more")}`, "#/module") };
  } };
  SCREENS["module/carry"] = { crumbs: MCRUMB, render() {
    const t = (id) => (ai02.find((x) => x[0] === id) || [])[1];
    const rows = S.carry.filter((c) => c.consumes.length).map((c) => `<div style="padding:9px 0;border-bottom:1px solid var(--line2)"><div class="row"><span class="ink">${U.esc(t(c.id))}</span><span style="margin-left:auto">${c.missing ? U.st("No fallback", "red") : U.st("Needs K2", "amber")}</span></div>
      <div class="muted" style="margin-top:2px">Uses ${U.esc(c.consumes.join(", "))}</div><div class="faint">${c.missing ? "If the child missed it: nothing yet. Fix before its plan is approved." : `If the child missed it: ${U.esc(c.fallback)}`}</div></div>`).join("");
    return { under: modulePage(), layer: U.side("What lessons hand on", `<p class="muted" style="margin-top:0">Every link reads another lesson's saved work, which today works only for <code>doodle-</code> lessons, so each needs K2.</p>${rows}`, "#/module") };
  } };
  SCREENS["module/blocked"] = { crumbs: MCRUMB, render() {
    const li = (k, t) => `<div class="li"><span class="mono ink">${k}</span><div class="grow">${t}</div></div>`;
    return { under: modulePage(), layer: U.pop("bottom:64px;left:calc(50% - 448px);width:440px", `<div class="ph2">Before staging</div>
      ${li("K1", "The teaching line moves into the teacher notes; the key shows answers only")}${li("K2", "Each module keeps its own saved work (touches the server)")}${li("K3", "Look, cover and rewards come from the lesson file, with onboarding")}
      <div class="li faint" style="padding-top:2px">Plans are in DESIGN.md section 12; each goes to the lead before its PR.</div>`, "#/module") };
  } };
  SCREENS.new = { crumbs: MCRUMB.concat([["New lesson"]]), render() {
    return { under: modulePage(), layer: U.dialog("New lesson", `<div class="two"><div class="field"><label>Module</label><select><option>Teach the Machine</option></select></div><div class="field"><label>Lesson</label><select><option>N06 · The sneaky wrong card</option></select></div></div>
      ${U.radio(true, "Draft it with AI from the curriculum row", "You review each part before it moves on")}${U.radio(false, "Copy a lesson")}${U.radio(false, "Start blank")}`,
      U.btn("Cancel", "#/module") + U.btn("Create", "#/lesson", "primary"), "#/module") };
  } };

  // ── router ───────────────────────────────────────────────────────────────────
  U.MOCKS = [["Pages", [["modules", "Modules"], ["module", "A module's lessons"], ["lesson", "Lesson editor (step 7, board)"], ["lesson/s/3", "Lesson editor (step 3, slide)"]]],
    ["Entry paths from the lists", [["inbox", "Inbox: waiting for you"], ["menu", "Avatar menu: library, releases, members"], ["new", "+ New lesson"], ["module/more", "Module ⋯ menu"], ["module/carry", "What lessons hand on"], ["module/blocked", "Why staging is blocked"]]],
    ["Entry paths in the editor", [["lesson/status", "Status pill: where it is, what's next"], ["lesson/issues", "Issues pill: what to fix"], ["lesson/s/10/teacher", "Teacher view and notes"], ["lesson/s/7/wrong", "Board: wrong-answer state"], ["lesson/ai", "Ask AI: a change as a diff"], ["lesson/more", "Lesson ⋯ menu"], ["lesson/versions", "Versions (incl. Claude Code)"], ["lesson/code", "The lesson's code (JSON)"], ["lesson/play", "Play the whole lesson"]]],
    ["When it happens", [["lesson/conflict", "File changed outside the Studio"], ["lesson/live", "Editing a lesson children use"], ["noaccess", "Not a Studio member"]]]];
  SCREENS.noaccess = { crumbs: [], render() {
    return `<div class="page" style="text-align:center;padding-top:90px"><div style="font-size:28px">🔒</div><h1 style="font-size:16px;color:var(--ink);margin:10px 0 4px">You're not a Studio member</h1><p class="muted">Ask Suneet to add you.</p></div>`;
  } };
  function render() {
    const h = (location.hash || "#/modules").replace(/^#\//, "") || "modules";
    const parts = h.split("/");
    let key = "modules", rest = [];
    for (let i = parts.length; i > 0; i--) { const k = parts.slice(0, i).join("/"); if (SCREENS[k]) { key = k; rest = parts.slice(i); break; } }
    const scr = SCREENS[key], out = scr.render(rest, key);
    const html = typeof out === "string" ? { under: out, layer: "" } : out;
    document.getElementById("top").innerHTML = top(html.crumbs || scr.crumbs || [], key);
    document.getElementById("view").innerHTML = html.under;
    document.getElementById("layer").innerHTML = html.layer || "";
    document.getElementById("mocknav").classList.remove("open");
  }
  window.STUDIO_START = () => {
    document.getElementById("mockmenu").innerHTML = U.MOCKS.map(([g, items]) => `<div class="h">${g}</div>${items.map(([r, t]) => `<a href="#/${r}">${t}</a>`).join("")}`).join("");
    window.addEventListener("hashchange", render); render();
  };
})();
