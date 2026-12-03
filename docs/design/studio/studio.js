/* Lesson Studio D-1 mock, round 3: an internal dashboard. Shell (sidebar, breadcrumbs), a table helper, and the list
 * pages: modules, one module, review queue, findings, releases, library, activity, members and settings.
 * The lesson detail page, its side panels and dialogs are in studio-lesson.js. Static: no backend. */
(function () {
  const C = window.CURRICULUM, S = window.STUDIO;
  const U = (window.U = {});
  const SCREENS = (window.SCREENS = {});
  const ai02 = C.lessonsByModule.AI02;

  // ── helpers ──────────────────────────────────────────────────────────────────
  U.esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  U.pic = (f) => `../../../client/public/tiny/doodle/${f}.webp`;
  U.KIND = { intro: ["Introduction", "#a855f7"], story: ["Story", "#a855f7"], unplugged: ["Unplugged", "#f59e0b"], practice: ["Puzzle", "#22c55e"],
    debug: ["Debug", "#ef4444"], checkpoint: ["Quiz", "#ec4899"], reflect: ["Summary", "#0ea5e9"], celebrate: ["Summary", "#0ea5e9"], teach: ["Learn", "#eab308"] };
  U.kind = (tag) => `<span class="kind"><i style="background:${U.KIND[tag][1]}"></i>${U.KIND[tag][0]}</span>`;
  U.st = (text, c = "") => `<span class="st ${c}">${text}</span>`;
  U.badge = (text, c = "") => `<span class="badge ${c}">${text}</span>`;
  U.btn = (label, href = "", cls = "") => href ? `<a class="btn ${cls}" href="${href}">${label}</a>` : `<span class="btn ${cls}">${label}</span>`;
  U.seg = (items) => `<div class="seg">${items.map(([l, h, on]) => `<a href="${h}" class="${on ? "on" : ""}">${l}</a>`).join("")}</div>`;
  U.tabs = (items) => `<div class="tabs">${items.map(([l, h, on, n, red]) => `<a href="${h}" class="${on ? "on" : ""}">${l}${n != null ? `<span class="n${red ? " red" : ""}">${n}</span>` : ""}</a>`).join("")}</div>`;
  U.ph = (title, sub, acts = "") => `<div class="ph"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div class="acts">${acts}</div></div>`;
  U.kpis = (items) => `<div class="kpis">${items.map(([l, v, href]) => href ? `<a class="kpi" href="${href}"><div class="l">${l}</div><div class="v">${v}</div></a>` : `<div class="kpi"><div class="l">${l}</div><div class="v">${v}</div></div>`).join("")}</div>`;
  // a table: cols = [[header, cls]], rows = [{ href, cls, cells: [html] }] or { group: "label" }
  U.table = (cols, rows) => `<div class="tw"><table class="t"><thead><tr>${cols.map(([h, c]) => `<th class="${c || ""}">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) =>
    r.group ? `<tr class="group"><td colspan="${cols.length}">${r.group}</td></tr>` :
    `<tr class="${r.href ? "click " : ""}${r.cls || ""}"${r.href ? ` onclick="location.hash='${r.href}'"` : ""}>${r.cells.map((x, i) => `<td class="${(cols[i] && cols[i][1]) || ""}">${x ?? ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  U.panel = (title, sub, body, foot, close, width) => `<a class="scrim" href="${close}"></a><aside class="panel"${width ? ` style="width:${width}px"` : ""}><div class="phd"><div><h2>${title}</h2>${sub ? `<div class="muted" style="margin-top:3px">${sub}</div>` : ""}</div><a class="x" href="${close}">✕</a></div><div class="pbd">${body}</div>${foot ? `<div class="pft">${foot}</div>` : ""}</aside>`;
  U.dialog = (title, sub, body, foot, close) => `<a class="scrim" href="${close}"></a><div class="dialog" role="dialog"><div class="phd"><div><h2>${title}</h2>${sub ? `<div class="muted" style="margin-top:3px">${sub}</div>` : ""}</div><a class="x" href="${close}">✕</a></div><div class="pbd">${body}</div><div class="pft">${foot}</div></div>`;
  U.prog = (states) => `<span class="prog" title="14 stages">${states.map((s) => `<i class="${s === "todo" ? "" : s}"></i>`).join("")}</span>`;
  U.circle = (px = 48, c = "#1e66f5") => `<svg width="${px}" height="${px}" viewBox="0 0 64 64"><path d="M32 8c13 0 24 10 23 24s-11 23-24 23S8 45 9 31 19 8 33 9" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/></svg>`;
  U.GRIDS = { circle: ["00111100", "01100110", "11000011", "10000001", "10000001", "11000011", "01100110", "00111100"],
    triangle: ["00011000", "00011000", "00100100", "00100100", "01000010", "01000010", "11111111", "00000000"],
    square: ["11111111", "10000001", "10000001", "10000001", "10000001", "10000001", "10000001", "11111111"] };
  U.grid = (kind, px = 56) => { const g = U.GRIDS[kind], s = px / 8; let r = `<svg width="${px}" height="${px}" viewBox="0 0 ${px} ${px}">`;
    g.forEach((row, y) => [...row].forEach((v, x) => { r += `<rect x="${x * s + .5}" y="${y * s + .5}" width="${s - 1}" height="${s - 1}" rx="1.2" fill="${v === "1" ? "#38324f" : "#fff"}" stroke="#d6d0e8"/>`; }));
    return r + "</svg>"; };

  // where an AI02 lesson stands, and who it waits on
  const WAIT = { "AI02-N01": "Code: K1, K2, K3", "AI02-N02": "Suneet: boards", "AI02-N03": "G1-5 lead: learning", "AI02-N04": "Suneet: plan", "AI02-N05": "Studio AI: drafting the plan" };
  U.lessonState = (id) => {
    const p = S.ai02Progress[id]; const i = p.findIndex((s) => s !== "done"); const at = i < 0 ? 13 : i; const st = i < 0 ? "done" : p[i];
    const started = !(st === "todo" && at <= 2);
    const text = { todo: started ? `Ready for ${S.stages[at]}` : "Not started", block: `Blocked at ${S.stages[at]}`, review: `${S.stages[at]}: in review`, draft: `${S.stages[at]}: drafting`, done: "Live" }[st];
    return { at, st, started, text, cls: { todo: "", block: "red", review: "accent", draft: "amber", done: "green" }[st], states: p };
  };
  U.titleOf = (id) => (ai02.find((x) => x[0] === id) || [])[1];

  // ── shell ────────────────────────────────────────────────────────────────────
  const I = (d) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICON = {
    modules: I('<rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/>'),
    review: I('<path d="M2 9h3.2l1 2h3.6l1-2H14"/><path d="M3.6 3h8.8L14 9v4H2V9z"/>'),
    findings: I('<path d="M8 2 14.5 13.5h-13z"/><path d="M8 6.5v3M8 11.6v.1"/>'),
    releases: I('<path d="M8 10V2M5 5l3-3 3 3"/><path d="M2.5 10v3.5h11V10"/>'),
    templates: I('<rect x="2" y="2" width="12" height="12" rx="2"/><path d="M2 6.5h12M6.5 6.5V14"/>'),
    pictures: I('<rect x="2" y="3" width="12" height="10" rx="1.5"/><circle cx="6" cy="6.5" r="1.2"/><path d="m2.5 12 3.5-3.5 2.5 2.5 2-2 3 3"/>'),
    rules: I('<path d="M3 2.5h7.5L13 5v8.5H3z"/><path d="M5.5 7h5M5.5 9.5h5M5.5 12h3"/>'),
    activity: I('<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>'),
    settings: I('<path d="M2.5 4.5h7M12 4.5h1.5M2.5 11.5H4M6.5 11.5h7"/><circle cx="10.5" cy="4.5" r="1.5"/><circle cx="5.2" cy="11.5" r="1.5"/>'),
  };
  const NAV = [[null, [["modules", "Modules", ""], ["review", "Review queue", `<span class="n hot">3</span>`], ["findings", "Findings", `<span class="n">6</span>`]]],
    ["Ship", [["releases", "Releases", `<span class="n">5</span>`]]],
    ["Library", [["templates", "Templates", ""], ["pictures", "Pictures", ""], ["rules", "Rules", ""]]],
    ["Admin", [["activity", "Activity", ""], ["settings", "Members and settings", ""]]]];
  function side(active) {
    return `<div class="brand"><img src="../../../client/public/logo.png" alt=""><div><b>Lesson Studio</b><span>ClassLab · staging</span></div></div>
      <nav>${NAV.map(([g, items]) => `${g ? `<div class="grp">${g}</div>` : ""}${items.map(([k, l, n]) => `<a href="#/${k}" class="${active === k ? "on" : ""}" title="${l}">${ICON[k]}<span>${l}</span>${n}</a>`).join("")}`).join("")}</nav>
      <div class="foot"><span class="av">S</span><div><b>Suneet</b><br>Admin</div></div>`;
  }
  U.crumbs = (items) => items.map(([l, h], i) => i === items.length - 1 ? `<b>${l}</b>` : `<a href="${h || "#/modules"}">${l}</a><i>/</i>`).join("");

  // ── Modules (home) ───────────────────────────────────────────────────────────
  const BANDS = { LC: "Grades 1-2", JC: "Grades 3-5", SC: "Grades 6-8" };
  SCREENS.modules = { nav: "modules", crumbs: [["Modules"]], render(rest) {
    const band = ({ lc: "LC", jc: "JC", sc: "SC" })[rest[0]] || "";
    const mods = C.modules.filter((m) => !band || m.band === band).sort((a, b) => (b.id === "AI02") - (a.id === "AI02"));
    const inWork = ai02.filter(([id]) => U.lessonState(id).started).length;
    return `<div class="page">${U.ph("Modules", `${C.modules.length} coding modules from Curriculum V2 · imported today, 14:02, from <code>docs/curriculum-v2/</code>`,
        U.btn("Re-import curriculum", "#/modules/import") + U.btn("+ New lesson", "#/new", "primary"))}
      ${U.kpis([["Modules in progress", `1 <small>of ${C.modules.length}</small>`], ["Lessons being made", `${inWork} <small>of 526</small>`], ["Waiting for you", "3", "#/review"], ["Live in classrooms", `0 <small>Curriculum V2 lessons</small>`]])}
      <div class="toolbar"><span class="filter">⌕ <input placeholder="Filter by id or title"></span>
        ${U.seg([[`All ${C.modules.length}`, "#/modules", !band], ["Grades 1-2", "#/modules/lc", band === "LC"], ["Grades 3-5", "#/modules/jc", band === "JC"], ["Grades 6-8", "#/modules/sc", band === "SC"]])}
        <span class="filter">Status: Any ▾</span><span class="filter hide-md">Track: Any ▾</span></div>
      ${U.table([["Module"], ["Band"], ["Track", "hide-md"], ["Lessons", "num"], ["Progress"], ["Status"], ["Waiting on", "hide-md"], ["Updated", "hide-md"]],
        mods.map((m) => { const live = m.id === "AI02";
          return { href: live ? "#/module" : "", cells: [`<div class="title">${U.esc(m.title)}</div><div class="sub mono">${m.id}${m.bridge ? " · bridge" : ""}</div>`, BANDS[m.band], U.esc(m.track), m.lessons,
            live ? `<span class="muted">${inWork} of 11 started</span>` : `<span class="faint">Not started</span>`,
            live ? U.st("In progress · pilot", "accent") : U.st("Not started"), live ? "Suneet: 3 items" : "", live ? "16:42" : "14:02"] }; }))}</div>`;
  } };
  SCREENS["modules/import"] = { nav: "modules", crumbs: [["Modules", "#/modules"], ["Re-import curriculum"]], render() {
    const rows = [["AI02-N05", "Skills", "S05, S06", "S05, S06, S09", "Plan is still drafting: the AI redrafts it with S09"], ["AI02-N07", "Title", "Things it never learned", "Things it was never shown", "Not started: no effect"], ["CT03", "Lessons", "10", "11", "Not started: no effect"]];
    return { under: SCREENS.modules.render([]), layer: U.dialog("Re-import Curriculum V2", "From <code>docs/curriculum-v2/</code> at the branch head. These three changes are examples, to show what an import does.",
      `<p style="margin:0 0 10px">3 rows changed since the last import. Nothing approved is overwritten: a lesson whose row changed gets a finding, and a lesson still drafting gets a fresh draft.</p>
       ${U.table([["Row"], ["Field"], ["Was"], ["Now"], ["Effect", "wrap"]], rows.map((r) => ({ cells: [`<span class="mono">${r[0]}</span>`, r[1], `<span class="muted">${U.esc(r[2])}</span>`, `<span class="ink">${U.esc(r[3])}</span>`, U.esc(r[4])] })))}
       <p class="note" style="margin:10px 0 0">Maths modules are skipped. Lesson ids never change on import, because children's saved work is keyed by id.</p>`,
      U.btn("Cancel", "#/modules") + U.btn("Import 3 changes", "#/modules", "primary"), "#/modules") };
  } };

  // ── One module ───────────────────────────────────────────────────────────────
  const MIN = { "AI02-N01": 52, "AI02-N02": 55 }, CHECKS = { "AI02-N01": `<span class="muted">Passing</span>`, "AI02-N02": `<span class="bad">3 failing</span>` };
  const UPD = { "AI02-N01": "Yesterday", "AI02-N02": "16:42", "AI02-N03": "15:58", "AI02-N04": "15:20", "AI02-N05": "14:40" };
  function modulePage(tab, body) {
    const m = C.modules.find((x) => x.id === "AI02");
    return `<div class="page">${U.ph(`Teach the Machine ${U.badge("AI02", "mono")} ${U.badge("Pilot", "accent")}`, `Grades 1-2 · ${U.esc(m.track)} · ${m.lessons} lessons · teachers preview it on staging; the live module is untouched`,
        U.btn("+ New lesson", "#/new", "primary"))}
      <div class="banner">⚠ No AI02 lesson can reach staging until three code changes land: K1 (teacher notes), K2 (each module keeps its own work), K3 (look and rewards from the lesson file).<a href="#/releases">See releases</a></div>
      ${U.tabs([["Lessons", "#/module", tab === "lessons", 11], ["Carry-forward", "#/module/carry", tab === "carry", 1, true], ["Brief", "#/module/brief", tab === "brief"], ["Activity", "#/module/activity", tab === "activity"]])}${body}</div>`;
  }
  SCREENS.module = { nav: "modules", crumbs: [["Modules", "#/modules"], ["AI02 Teach the Machine"]], render() {
    return modulePage("lessons", `<div class="toolbar"><span class="filter">⌕ <input placeholder="Filter lessons"></span>${U.seg([["All 11", "#/module", true], ["Needs me 2", "#/module", false], ["Blocked 1", "#/module", false]])}
        <div class="right hide-md"><span class="muted">Drag a row to reorder, until the lesson reaches staging</span></div></div>
      ${U.table([["#", "num"], ["Lesson"], ["Stages"], ["Status"], ["Waiting on", "hide-md"], ["Min", "num"], ["Code step"], ["Checks", "hide-md"], ["Updated", "hide-md"]],
        ai02.map(([id, t], i) => { const s = U.lessonState(id);
          return { href: id === "AI02-N02" ? "#/lesson" : id === "AI02-N01" ? "#/lesson/n01" : "", cells: [i + 1, `<div class="title">${U.esc(t)}</div><div class="sub mono">${id === "AI02-N02" ? "ai02-n02-teach-your-own-ai" : id}</div>`,
            U.prog(s.states), U.st(s.text, s.cls), WAIT[id] || `<span class="faint">Nobody yet</span>`, MIN[id] || `<span class="faint">n/a</span>`,
            { short: "Short", required: "BlockLab" }[S.codeStep[id]] || `<span class="faint">None</span>`, CHECKS[id] || "", UPD[id] || ""] }; }))}`);
  } };
  SCREENS["module/carry"] = { nav: "modules", crumbs: [["Modules", "#/modules"], ["AI02 Teach the Machine", "#/module"], ["Carry-forward"]], render() {
    return modulePage("carry", `<p class="note" style="margin:0 0 10px">What each lesson hands to the next, and what a child sees if they missed it. Every "uses" link reads another AI02 lesson's saved work. Today that only works for lessons whose ids start with <code>doodle-</code>, so each one needs K2.</p>
      ${U.table([["Lesson"], ["Makes", "wrap"], ["Uses", "wrap"], ["If the child missed it", "wrap"], ["Check"]],
        S.carry.map((c) => ({ cells: [`<div class="title">${U.esc(U.titleOf(c.id))}</div><div class="sub mono">${c.id}</div>`, U.esc(c.produces.join(", ")),
          c.consumes.length ? U.esc(c.consumes.join(", ")) : `<span class="faint">Nothing</span>`,
          c.missing ? `<span class="bad">No fallback yet</span>` : c.consumes.length ? U.esc(c.fallback) : `<span class="faint">n/a</span>`,
          c.missing ? U.st("Fails", "red") : c.consumes.length ? U.st("Needs K2", "amber") : U.st("OK", "green")] })))}`);
  } };
  SCREENS["module/brief"] = { nav: "modules", crumbs: [["Modules", "#/modules"], ["AI02 Teach the Machine", "#/module"], ["Brief"]], render() {
    const m = C.modules.find((x) => x.id === "AI02");
    return modulePage("brief", `<div class="grid-6-4"><div class="card"><div class="ch">Module brief ${U.st("Approved by Suneet, 14:30", "green")}</div><div class="cb"><table class="kv">
        <tr><td>What the child ends with</td><td>${U.esc(m.flagship)}</td></tr><tr><td>Why this module</td><td>${U.esc(m.why)}</td></tr>
        <tr><td>How we know it worked</td><td>${U.esc(m.exit)}</td></tr><tr><td>Environment</td><td>${U.esc(m.env)}</td></tr>
        <tr><td>Story</td><td>Lesson 1 names the Expo as the goal. Each lesson adds a piece to the child's picture AI and Tricky List. Lesson 10 builds the stand; Lesson 11 is Expo day on the teacher's shared screen.</td></tr></table></div></div>
      <div class="card"><div class="ch">Owner choices (defaults, not blockers)</div>${S.decisions.filter((d) => d[3] === "open").map(([id, q, a]) => `<div class="list-row"><span class="badge mono">${id}</span><div class="grow">${U.esc(q)}<div class="faint">${U.esc(a)}</div></div></div>`).join("")}</div></div>`);
  } };
  SCREENS["module/activity"] = { nav: "modules", crumbs: [["Modules", "#/modules"], ["AI02 Teach the Machine", "#/module"], ["Activity"]], render() {
    return modulePage("activity", U.activityTable(S.activity));
  } };
  U.activityTable = (rows) => U.table([["Time"], ["Who"], ["What", "wrap"]], rows.map((a) => ({ cells: [`<span class="muted">${a[0]}</span>`,
    /Claude Code|AI|^Studio$/.test(a[1]) ? `${U.esc(a[1].replace(/ \(.*\)/, ""))} ${U.badge(/Claude Code/.test(a[1]) ? "MCP" : "auto")}` : `<span class="ink">${U.esc(a[1])}</span>`, U.esc(a[2])] })));

  // ── Review queue, findings, releases ─────────────────────────────────────────
  SCREENS.review = { nav: "review", crumbs: [["Review queue"]], render(rest) {
    const all = rest[0] === "all";
    const rows = [["Board", "Which squares?", "AI02-N02 · step 7", "Boards", "Studio AI, after your change request", "12 min", "#/board", "Review", true],
      ["Draft", "v6: Checkpoint 2, question 4 rewritten", "AI02-N02", "Lesson", "Claude Code (your session)", "34 min", "#/lesson/versions/v6", "Compare", true],
      ["Pictures", "2 new pictures need a cost OK", "AI02-N02", "Pictures", "Studio AI", "1 h", "#/lesson/pictures", "Open", true],
      ["Learning", "Most alike, linked to N02's grid", "AI02-N03", "Learning", "Studio AI", "2 h", "", "Waiting on the G1-5 lead", false],
      ["Plan", "Five-section plan and anchors", "AI02-N04", "Lesson plan", "Studio AI", "3 h", "", "Waiting on the G1-5 lead", false]];
    const shown = all ? rows : rows.filter((r) => r[8]);
    return `<div class="page">${U.ph("Review queue", "Everything that needs a person. The AI drafts; only people approve.")}
      <div class="toolbar">${U.seg([[`For me ${rows.filter((r) => r[8]).length}`, "#/review", !all], [`All ${rows.length}`, "#/review/all", all]])}<span class="filter">Module: AI02 ▾</span></div>
      ${U.table([["What"], ["Lesson"], ["Stage"], ["From", "hide-md"], ["Waiting", "num"], [""]], shown.map((r) => ({ href: r[6], cells: [`${U.badge(r[0])} <span class="ink">${U.esc(r[1])}</span>`, `<span class="mono">${r[2]}</span>`, r[3], U.esc(r[4]), r[5], r[6] ? U.btn(r[7], r[6], "sm") : `<span class="faint">${r[7]}</span>`] })))}</div>`;
  } };
  SCREENS.findings = { nav: "findings", crumbs: [["Findings"]], render() {
    return `<div class="page">${U.ph("Findings", "From checks, reviewers, QA play and teachers in class. A P0 blocks staging.")}
      <div class="toolbar">${U.seg([["Open 6", "#/findings", true], ["Fixed 1", "#/findings", false], ["All 7", "#/findings", false]])}<span class="filter">Severity: Any ▾</span><span class="filter">Lesson: Any ▾</span></div>
      ${U.table([["Sev"], ["Finding", "wrap"], ["Lesson"], ["Stage"], ["Source", "hide-md"], ["Status"]], S.findings.filter((f) => f.state !== "fixed").map((f) => ({ href: f.lesson === "AI02-N02" ? "#/lesson/checks" : "",
        cells: [U.badge(f.sev, { P1: "red", P2: "amber", P3: "" }[f.sev]), U.esc(f.text), `<span class="mono">${f.lesson}</span>`, f.stage, `<span class="muted">${U.esc(f.from)}</span>`, f.state === "blocked" ? U.st("Blocked", "red") : U.st("Open", "amber")] })))}</div>`;
  } };
  SCREENS.releases = { nav: "releases", crumbs: [["Releases"]], render() {
    const rows = [["Build AI02-N02 v6", "Lesson", `<span class="bad">3 failing</span>`, U.st("Fix checks first", "amber")],
      ["Build AI02-N01 v4", "Lesson", U.st("Passing", "green"), U.st("Waits for K1-K3", "red")],
      ["K1 · teaching line in the notes", "Code · class B", "", U.st("Plan with the lead", "")],
      ["K2 · each module keeps its own work", "Code · class C · touches api/", "", U.st("Plan with the lead", "")],
      ["K3 · look and rewards from the lesson file", "Code · class B", "", U.st("Plan with the lead", "")]];
    return `<div class="page">${U.ph("Releases", "Every change reaches children through a pull request that Suneet merges. Deploy = merge.")}
      ${U.table([["Change"], ["Kind"], ["Pull request"], ["Checks"], ["Staging"], ["Production"], ["Status"]], rows.map((r) => ({ cells: [`<span class="ink">${r[0]}</span>`, r[1], `<span class="faint">Not opened</span>`, r[2], `<span class="faint">Not yet</span>`, `<span class="faint">Not yet</span>`, r[3]] })))}
      <div class="grid2" style="margin-top:16px"><div class="card"><div class="ch">How a lesson ships</div><div class="cb note">1. Build writes the lesson files on a branch and opens a PR to <code>staging</code>. CI runs <code>pnpm validate:lessons</code>, typecheck and build.<br>2. Suneet plays it on the staging app as a child and as a teacher, then merges.<br>3. A second PR takes it to production. Suneet merges; it is live in about a minute.<br>4. To undo: revert the merge, or restore an older version in the Studio and ship that.</div></div>
        <div class="card"><div class="ch">What the Studio never does</div><div class="cb note">It never writes to the production branch, never merges, never runs a migration. Code changes (K1-K3, new templates) are ordinary engineering PRs. K2 touches <code>api/</code>, so it also needs a green <code>verify-release</code> on its preview before merge.</div></div></div></div>`;
  } };

  // ── Library ──────────────────────────────────────────────────────────────────
  SCREENS.templates = { nav: "templates", crumbs: [["Library"], ["Templates"]], render(rest) {
    const T = [["ChoiceTiles", "Pick one or more tiles", "Its own data", 1], ["MatchLinks", "Join pairs with a line", "Its own data", 0], ["RevealTiles", "Flip a tile to see the back", "Its own data", 0],
      ["RoundChoice", "One question a round, a few rounds", "Its own data", 1], ["RunStage + Says", "Run the child's AI and show what it says", "The child's AI in this module, or a practice AI", 1]];
    const body = `<div class="page">${U.ph("Templates", "A board is data on a template. When none fits, request one instead of building a one-off.", U.btn("Request a template", "#/templates/request", "primary"))}
      ${U.table([["Template"], ["What it does"], ["Reads"], ["Boards in AI02", "num"], ["Status"]], T.map((t) => ({ cells: [`<span class="ink">${t[0]}</span>`, t[1], `<span class="muted">${t[2]}</span>`, t[3], U.st("Ready", "green")] }))
        .concat([{ cells: [`<span class="ink">Before-and-after pair</span> ${U.badge("TR-1", "mono")}`, "One drawing: its answer before and after new examples", `<span class="muted">The child's AI in this module, or a practice AI</span>`, "3", U.st("Requested · blocks N02 step 10", "amber")] }]))}</div>`;
    if (rest[0] !== "request") return body;
    return { under: body, layer: U.dialog("Request a template", "It becomes an engineering task. The boards that need it wait for it.",
      `<div class="field"><label>Name</label><input value="Before-and-after pair"></div><div class="field"><label>What the child sees</label><textarea>The same drawing twice: what the AI said before, and after the child added two new examples.</textarea></div>
       <div class="field"><label>Needed by</label><input value="AI02-N02 step 10, AI02-N05, AI02-N06"></div><div class="field"><label>Whose work it reads</label><input value="The child's AI from this module, or a practice AI that says so"></div>`,
      U.btn("Cancel", "#/templates") + U.btn("Send request", "#/templates", "primary"), "#/templates") };
  } };
  SCREENS.pictures = { nav: "pictures", crumbs: [["Library"], ["Pictures"]], render() {
    const P = [["m8l1/we-each-make", "Benchmark L1", "AI02-N02 onboarding 1"], ["m8l2/time-to-make", "Benchmark L2", "AI02-N02 onboarding 2"], ["m8l2/empty-ai", "Benchmark L2", "AI02-N02 onboarding 3"],
      ["m8l2/we-draw-name", "Benchmark L2", "AI02-N02 onboarding 4"], ["m8l2/my-examples-time", "Benchmark L2", "AI02-N02 step 6"], ["m8l2/time-to-teach", "Benchmark L2", "AI02-N02 step 9"],
      ["m8l2/you-made-it", "Benchmark L2", "AI02-N02 summary"], ["m8l2/try-it-next", "Benchmark L2", "Refused for AI02-N02: it shows the Expo"], ["m8l2/expo-closer", "Benchmark L2", "Kept for AI02-N08, N09"]];
    return `<div class="page">${U.ph("Pictures", "196 painted pictures in the benchmark folders. Reuse one when its picture matches the words; new art needs a cost quote and Suneet's OK.", U.btn("Upload") + U.btn("Generate new", "", "primary"))}
      <div class="toolbar"><span class="filter">⌕ <input placeholder="Search by words or file"></span>${U.seg([["All", "#/pictures", true], ["Used in AI02", "#/pictures", false], ["Not used", "#/pictures", false]])}</div>
      ${U.table([[""], ["File"], ["From"], ["Used in"], ["Status"]], P.map((p) => ({ cells: [`<div class="thumb" style="background-image:url(${U.pic(p[0])})"></div>`, `<span class="mono">${p[0]}.webp</span>`, p[1], U.esc(p[2]), /Refused/.test(p[2]) ? U.st("Doesn't fit N02", "red") : U.st("Available", "green")] })))}</div>`;
  } };
  SCREENS.rules = { nav: "rules", crumbs: [["Library"], ["Rules"]], render() {
    const R = [["Six anchors; at most 5 beats a step; the Quiz time card does not count", "Lesson plan", "Check", "LESSON-RULES:11, :42"], ["Ingredients and variety, not a fixed order", "Lesson plan", "Check + person", "Teach-back D2"],
      ["Teach before any puzzle needs it", "Learning", "Person", "LESSON-RULES"], ["Storyboard each new board; Suneet's OK", "Boards", "Person", "LESSON-RULES"],
      ["A reused board reads no other lesson's work", "Boards", "Check", "BENCHMARK-BRIEF §8"], ["4 onboarding pictures, 4-5 in the lesson; each matches its words", "Pictures", "Check + person", "LESSON-RULES"],
      ["Key shows answers only; the teaching line lives in the teacher notes", "Teacher", "Check (needs K1)", "FEEDBACK 5"], ["50-60 minutes, aim for 55", "Lesson plan", "Check", "FEEDBACK 7"],
      ["Step titles 23 characters or fewer; no em dashes", "Every draft", "Check", "step-title-check.mjs:38"], ["Concy is the help chat, never the teacher", "Learning, Story", "Person", "LESSON-RULES"],
      ["Honest carry-forward with a labeled practice fallback", "Lesson plan", "Check", "BENCHMARK-BRIEF §8"], ["A lesson keeps its id once it reaches staging", "Every draft", "Check", "progress is keyed by lesson id"]];
    return `<div class="page">${U.ph("Rules", "Read from <code>docs/LESSON-RULES.md</code> and the Studio docs. The Studio keeps no copy: a rule changes by a pull request to the file.")}
      ${U.table([["Rule", "wrap"], ["Stage"], ["Enforced by"], ["Source", "hide-md"]], R.map((r) => ({ cells: [`<span class="ink">${U.esc(r[0])}</span>`, r[1], r[2].startsWith("Check") ? U.st(r[2], "green") : U.st(r[2], "amber"), `<span class="muted">${r[3]}</span>`] })))}</div>`;
  } };
  SCREENS.activity = { nav: "activity", crumbs: [["Activity"]], render() {
    return `<div class="page">${U.ph("Activity", "Every draft, approval, comment, check run and pull request. AI and Claude Code actions are marked.")}
      <div class="toolbar">${U.seg([["All", "#/activity", true], ["People", "#/activity", false], ["AI", "#/activity", false], ["Claude Code", "#/activity", false]])}</div>${U.activityTable(S.activity)}</div>`;
  } };
  SCREENS.settings = { nav: "settings", crumbs: [["Members and settings"]], render() {
    const M = [["Suneet", "Admin", "Every stage", "Yes, in GitHub"], ["G1-5 lead", "Reviewer", "Plan, Learning, Teacher; comments anywhere", "No"], ["Studio AI", "Drafts only", "Never", "No"],
      ["Claude Code (through MCP)", "Acts as the person signed in", "Drafts and runs checks; never approves", "No"]];
    return `<div class="page">${U.ph("Members and settings", "Who can do what. Only members see the Studio, and only on the staging app.", U.btn("+ Add member", "", "primary"))}
      ${U.table([["Member"], ["Role"], ["Can approve"], ["Can merge"]], M.map((m) => ({ cells: [`<span class="ink">${m[0]}</span>`, m[1], m[2], m[3]] })))}
      <div class="grid2" style="margin-top:16px"><div class="card"><div class="ch">Where the Studio runs</div><div class="cb"><table class="kv"><tr><td>Staging app</td><td>${U.st("On", "green")} <code>STUDIO_ENABLED=1</code></td></tr><tr><td>Production app</td><td>${U.st("Off")} not in the build; the server answers 404</td></tr><tr><td>Sign-in</td><td>The app's teacher sign-in, plus this member list</td></tr></table></div></div>
        <div class="card"><div class="ch">AI and art limits</div><div class="cb"><table class="kv"><tr><td>AI drafting</td><td>Daily spend cap per member; child-safety review on every draft</td></tr><tr><td>New pictures</td><td>A cost quote before each batch; Suneet approves it</td></tr><tr><td>Chat and Claude Code</td><td>Built after the editors, with the same caps</td></tr></table></div></div></div></div>`;
  } };
  SCREENS.noaccess = { nav: "", crumbs: [["Lesson Studio"]], render() {
    return `<div class="page"><div class="card" style="max-width:460px;margin:60px auto;text-align:center"><div class="cb" style="padding:28px">🔒<h2 style="font-size:16px;color:var(--ink);margin:10px 0 6px">You're not a Studio member</h2><p class="muted" style="margin:0">The Lesson Studio is for the people who make lessons. Ask Suneet to add you under Members and settings.</p></div></div></div>`;
  } };

  // ── router ───────────────────────────────────────────────────────────────────
  U.MOCKS = [["Lists", [["modules", "Modules"], ["modules/import", "Re-import curriculum (what changed)"], ["module", "Module: lessons table"], ["module/carry", "Module: carry-forward table"], ["module/brief", "Module: brief"], ["review", "Review queue"], ["findings", "Findings"], ["releases", "Releases (pull requests)"]]],
    ["One lesson", [["lesson", "Lesson: overview"], ["lesson/steps", "Steps table"], ["lesson/steps/7", "Edit a step (side panel)"], ["lesson/boards", "Boards table"], ["board", "Board editor with live preview"], ["lesson/pictures", "Pictures table"], ["lesson/teacher", "Teacher notes table"], ["lesson/checks", "Checks table"], ["lesson/versions", "Versions"], ["lesson/versions/v6", "Compare v6 with v5"], ["lesson/code", "Code: the lesson's files"], ["lesson/code/edit", "Code: edit the JSON (advanced)"]]],
    ["Ways to change a lesson", [["lesson/chat", "Change with AI (chat + diff)"], ["lesson/mcp", "Change from Claude Code (MCP)"], ["lesson/preview", "Preview as child or teacher"], ["new", "New lesson"], ["edit-live", "Change a lesson children use"], ["lesson/conflict", "File changed outside the Studio"], ["lesson/n01", "Lesson blocked by code changes"]]],
    ["Library and admin", [["templates", "Templates"], ["templates/request", "Request a template"], ["pictures", "Pictures"], ["rules", "Rules"], ["activity", "Activity"], ["settings", "Members and settings"], ["noaccess", "Not a member"]]]];
  function render() {
    const h = (location.hash || "#/modules").replace(/^#\//, "") || "modules";
    const parts = h.split("/");
    let key = "modules", rest = [];
    for (let i = parts.length; i > 0; i--) { const k = parts.slice(0, i).join("/"); if (SCREENS[k]) { key = k; rest = parts.slice(i); break; } }
    const scr = SCREENS[key], out = scr.render(rest, key);
    const html = typeof out === "string" ? { under: out, layer: "" } : out;
    document.getElementById("side").innerHTML = side(scr.nav);
    document.getElementById("crumbs").innerHTML = U.crumbs(html.crumbs || scr.crumbs || [["Lesson Studio"]]);
    document.getElementById("view").innerHTML = html.under;
    document.getElementById("layer").innerHTML = html.layer;
    document.getElementById("mocknav").classList.remove("open");
  }
  window.STUDIO_START = () => {
    document.getElementById("mockmenu").innerHTML = U.MOCKS.map(([g, items]) => `<div class="h">${g}</div>${items.map(([r, t]) => `<a href="#/${r}">${t}</a>`).join("")}`).join("");
    window.addEventListener("hashchange", render); render();
  };
})();
