/* Lesson Studio D-1 mock, round 2: shell, shared pieces, Studio home, inbox, module page, library.
 * Every page uses the app's own patterns (RoomsListPage / RoomDetailPage): a title with one line under it,
 * at most one gradient button, a segmented control, three stat tiles, then calm cards. Details open on
 * demand in a drawer or a modal; nothing is shown up front that the person does not need first. */
(function () {
  const C = window.CURRICULUM, S = window.STUDIO;
  const U = (window.U = {});
  const SCREENS = (window.SCREENS = {});

  // ── shared pieces ────────────────────────────────────────────────────────────
  U.esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  U.pic = (f) => `../../../client/public/tiny/doodle/${f}.webp`;
  U.COL = { mauve: "var(--ctp-mauve)", green: "var(--ctp-green)", yellow: "var(--ctp-yellow)", red: "var(--ctp-red)", grey: "var(--ctp-overlay0)", peach: "var(--ctp-peach)", blue: "var(--ctp-blue)" };
  // the rail's step kinds (STEP_META in components/workspace/railParts.tsx)
  U.KIND = { intro: ["Introduction", "#a855f7"], story: ["Story", "#a855f7"], unplugged: ["Unplugged", "#f59e0b"], practice: ["Puzzle", "#22c55e"],
    debug: ["Debug", "#ef4444"], checkpoint: ["Quiz", "#ec4899"], reflect: ["Summary", "#0ea5e9"], celebrate: ["Summary", "#0ea5e9"], teach: ["Learn", "#eab308"] };
  U.cap = (text, c = "grey") => `<span class="cap" style="color:${U.COL[c] || c}"><i></i>${text}</span>`;
  U.head = ({ back, title, sub, actions = "" }) => `${back ? `<a class="back" href="${back[1]}">← ${back[0]}</a>` : ""}
    <div class="head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div class="actions">${actions}</div></div>`;
  U.btn = (label, href, kind = "ghost") => `<a class="btn ${kind}" href="${href}">${label}</a>`;
  U.seg = (items, mini) => `<div class="seg${mini ? " mini" : ""}">${items.map(([label, href, on]) => `<a href="${href}" class="${on ? "on" : ""}">${label}</a>`).join("")}</div>`;
  // stat tiles: grey label with a colored dot, big number (RoomsListPage Stat)
  U.stats = (items) => `<div class="stats">${items.map(([l, v, c, href]) => {
    const inner = `<span class="cap" style="color:var(--ctp-subtext0)"><i style="background:${U.COL[c]}"></i>${l}</span><div class="v">${v}</div>`;
    return href ? `<a class="stat" href="${href}">${inner}</a>` : `<div class="stat">${inner}</div>`; }).join("")}</div>`;
  U.item = ({ ico, txt, cap, title, meta = [], href, side = "", cls = "" }) => {
    const open = href ? `<a href="${href}" class="item ${cls}">` : `<div class="item ${cls}">`;
    return `${open}${ico ? `<div class="ico${txt ? " txt" : ""}">${ico}</div>` : ""}<div class="body">${cap ? `<div>${cap}</div>` : ""}<div class="t">${title}</div>${meta.length ? `<div class="m">${meta.map((m) => `<span>${m}</span>`).join("<span>·</span>")}</div>` : ""}</div>${side ? `<div class="side">${side}</div>` : ""}${href ? "</a>" : "</div>"}`;
  };
  U.bar = (n, of) => `<div class="bar"><i style="width:${Math.round((100 * n) / of)}%"></i></div>`;
  U.drawer = (title, sub, body, foot, close) => `<a class="scrim" href="${close}"></a><aside class="drawer"><div class="dh"><div><h2>${title}</h2>${sub ? `<div class="small" style="margin-top:3px">${sub}</div>` : ""}</div><a class="x" href="${close}" aria-label="Close">✕</a></div><div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ""}</aside>`;
  U.modal = (title, sub, body, foot, close) => `<a class="scrim" href="${close}" style="inset:0"></a><div class="modal" role="dialog"><div class="row spread" style="align-items:flex-start"><div><h2>${title}</h2>${sub ? `<div class="small" style="margin-top:4px">${sub}</div>` : ""}</div><a class="x" href="${close}" aria-label="Close">✕</a></div><div style="margin-top:16px">${body}</div><div class="foot">${foot}</div></div>`;

  // children's drawings and the machine's 8 x 8 view, for the board previews
  U.circle = (px = 56, c = "#1e66f5") => `<svg width="${px}" height="${px}" viewBox="0 0 64 64"><path d="M32 8c13 0 24 10 23 24s-11 23-24 23S8 45 9 31 19 8 33 9" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/></svg>`;
  U.GRIDS = {
    circle: ["00111100", "01100110", "11000011", "10000001", "10000001", "11000011", "01100110", "00111100"],
    triangle: ["00011000", "00011000", "00100100", "00100100", "01000010", "01000010", "11111111", "00000000"],
    square: ["11111111", "10000001", "10000001", "10000001", "10000001", "10000001", "10000001", "11111111"],
  };
  U.grid = (kind, px = 64) => { const g = U.GRIDS[kind], s = px / 8; let r = `<svg width="${px}" height="${px}" viewBox="0 0 ${px} ${px}">`;
    g.forEach((row, y) => [...row].forEach((v, x) => { r += `<rect x="${x * s + .5}" y="${y * s + .5}" width="${s - 1}" height="${s - 1}" rx="1.5" fill="${v === "1" ? "#38324f" : "#ffffff"}" stroke="#d6d0e8"/>`; }));
    return r + "</svg>"; };

  // ── data the pages share ─────────────────────────────────────────────────────
  const BANDS = { LC: ["Grades 1-2", "lc"], JC: ["Grades 3-5", "jc"], SC: ["Grades 6-8", "sc"] };
  const TRACK_ICO = { "AI Studio": "🤖", "Coding Foundation": "🧩", "Genius Track": "💡", "School Excellence": "🏫" };
  // where an AI02 lesson stands: the first stage that is not approved yet
  U.lessonState = (id) => {
    const p = S.ai02Progress[id]; const i = p.findIndex((s) => s !== "done"); const at = i < 0 ? 13 : i;
    const st = i < 0 ? "done" : p[i]; const done = p.filter((s) => s === "done").length;
    const text = { todo: `Ready for ${S.stages[at]}`, block: `Blocked at ${S.stages[at]}`, review: `${S.stages[at]} in review`, draft: `${S.stages[at]} drafting`, done: "Live" }[st];
    return { at, st, done, text, color: { todo: "grey", block: "red", review: "mauve", draft: "yellow", done: "green" }[st] };
  };
  const ai02 = C.lessonsByModule.AI02;
  const titleOf = (id) => (ai02.find((x) => x[0] === id) || [])[1];

  // ── Studio home ──────────────────────────────────────────────────────────────
  SCREENS.home = { render(rest) {
    const band = ({ jc: "JC", sc: "SC" })[rest[0]] || "LC";
    const mods = C.modules.filter((m) => m.band === band).sort((a, b) => (b.id === "AI02") - (a.id === "AI02"));
    const counts = (b) => C.modules.filter((m) => m.band === b).length;
    return `<div class="page">${U.head({ title: "Lesson Studio", sub: "Make the Curriculum V2 lessons. Nothing here reaches children until Suneet merges it.",
        actions: U.btn("Import curriculum", "#/import") + U.btn("+ New lesson", "#/new", "primary") })}
      ${U.seg(Object.entries(BANDS).map(([k, [label, slug]]) => [`${label} · ${counts(k)}`, `#/home/${slug}`, k === band]))}
      ${U.stats([["Modules", mods.length, "green"], ["In progress", band === "LC" ? 1 : 0, "mauve"], ["Waiting for you", 3, "yellow", "#/inbox"]])}
      <div class="grid2">${mods.map((m) => {
        const live = m.id === "AI02";
        return U.item({ ico: m.bridge ? "🌉" : TRACK_ICO[m.track] || "📘", href: live ? "#/module" : null,
          cap: live ? U.cap("In progress · pilot", "mauve") : U.cap("Not started", "grey"),
          title: U.esc(m.title), meta: [m.id, `${m.lessons} lessons`, U.esc(m.track)].concat(live ? [`<span class="lnk">Open</span>`] : []) });
      }).join("")}</div></div>`;
  } };

  // ── Import (modal over home) ─────────────────────────────────────────────────
  SCREENS.import = { render() {
    return { under: SCREENS.home.render([]), layer: U.modal("Import Curriculum V2", "From <code>docs/curriculum-v2/</code> · last import today, 14:02",
      `${U.stats([["Modules", 58, "green"], ["Lessons", 526, "mauve"], ["Skills", 472, "yellow"]])}
       <div class="panel"><p><b>No problems found.</b> Maths modules are skipped. Nothing already approved changes.</p></div>`,
      U.btn("Cancel", "#/home") + U.btn("Import", "#/home", "primary"), "#/home") };
  } };

  // ── Inbox: only what a person must decide ────────────────────────────────────
  SCREENS.inbox = { render(rest) {
    const tab = rest[0] || "you";
    const open = S.findings.filter((f) => f.state !== "fixed");
    let body = "";
    if (tab === "you") body = `<div class="list">
      ${U.item({ ico: "🧩", href: "#/board", cap: U.cap("Board · N02 step 7", "mauve"), title: "Which squares?", meta: ["Back after your changes", `<span class="lnk">Review</span>`] })}
      ${U.item({ ico: "💻", href: "#/lesson/mcp", cap: U.cap("Draft from Claude Code · N02", "mauve"), title: "Draft v6: the last quiz uses the child's own drawings", meta: ["Proposed 16:20", `<span class="lnk">Review</span>`] })}
      ${U.item({ ico: "🖼️", href: "#/lesson/pictures", cap: U.cap("New art · N02", "yellow"), title: "2 new pictures need your OK before any are made", meta: ["Cost shown first", `<span class="lnk">Review</span>`] })}</div>`;
    if (tab === "findings") body = `<div class="list">${open.map((f) => U.item({ ico: f.lesson.slice(-3), txt: true,
      cap: U.cap(`${f.sev} · ${f.stage}`, { P1: "red", P2: "peach", P3: "grey" }[f.sev]), title: U.esc(f.text), meta: [f.lesson, U.esc(f.from)] })).join("")}</div>`;
    if (tab === "decisions") body = `<div class="list">${S.decisions.map(([id, q, a, st]) => U.item({ ico: id, txt: true,
      cap: st === "closed" ? U.cap("Closed", "green") : U.cap("Default · Suneet can change it", "yellow"), title: U.esc(q), meta: [U.esc(a)] })).join("")}</div>`;
    return `<div class="page">${U.head({ back: ["Lesson Studio", "#/home"], title: "Waiting for you", sub: "Only what a person has to decide. Everything else keeps moving." })}
      ${U.seg([["For you · 3", "#/inbox", tab === "you"], [`Findings · ${open.length}`, "#/inbox/findings", tab === "findings"], [`Decisions · ${S.decisions.length}`, "#/inbox/decisions", tab === "decisions"]])}
      ${body}</div>`;
  } };

  // ── Module page ──────────────────────────────────────────────────────────────
  SCREENS.module = { render(rest) {
    const tab = rest[0] || "lessons";
    const m = C.modules.find((x) => x.id === "AI02");
    const states = ai02.map(([id]) => U.lessonState(id));
    const n = (f) => states.filter(f).length;
    let body = "";
    if (tab === "lessons") body = `${U.stats([["In review", n((s) => s.st === "review"), "mauve"], ["Drafting", n((s) => s.st === "draft"), "yellow"], ["Blocked", n((s) => s.st === "block"), "red"]])}
      <div class="grid2">${ai02.map(([id, t]) => { const s = U.lessonState(id); const code = { short: "Short code step", required: "BlockLab step" }[S.codeStep[id]];
        return U.item({ ico: id.slice(-3), txt: true, href: id === "AI02-N02" ? "#/lesson" : id === "AI02-N01" ? "#/new/edit" : null,
          cap: U.cap(s.text, s.color), title: U.esc(t),
          meta: [`Stage ${s.at + 1} of 14`].concat(code ? [code] : []).concat(id === "AI02-N01" ? [`<span class="lnk">Edit</span>`] : []),
          side: `<div style="width:56px">${U.bar(s.done, 14)}</div>` }); }).join("")}</div>`;
    if (tab === "thread") body = `<p class="small" style="margin:-6px 0 14px;line-height:1.5">What each lesson hands to the next, and what a child sees if they missed it. Every link to an earlier lesson needs K2: today, saved work is only shared between lessons whose ids start with <code>doodle-</code>.</p>
      <div class="list">${S.carry.map((c) => U.item({ ico: c.id.slice(-3), txt: true, cls: "compact",
        title: U.esc(titleOf(c.id)),
        meta: c.consumes.length ? [`Uses ${U.esc(c.consumes.join(", "))}`, c.missing ? `<span style="color:var(--ctp-red);font-weight:600">If missed: nothing yet</span>` : `If missed: ${U.esc(c.fallback)}`] : [`Makes ${U.esc(c.produces.join(", "))}`],
        side: c.missing ? U.cap("No fallback", "red") : c.consumes.length ? U.cap("Needs K2", "yellow") : "" })).join("")}</div>`;
    if (tab === "brief") body = `<div class="panel">
        <p><b>What the child ends with.</b> ${U.esc(m.flagship)}</p>
        <p><b>Why this module.</b> ${U.esc(m.why)}</p>
        <p><b>How we know it worked.</b> ${U.esc(m.exit)}</p>
        <p><b>The story.</b> Lesson 1 names the Expo as the goal. Each lesson adds one piece to the child's picture AI and their Tricky List. Lesson 10 builds the stand; Lesson 11 is Expo day, with visitors playing on the teacher's shared screen.</p></div>`;
    return `<div class="page">${U.head({ back: ["Lesson Studio", "#/home"], title: "Teach the Machine", sub: `AI02 · Grades 1-2 · ${m.lessons} lessons · the pilot, played by teachers on staging`,
        actions: U.btn("+ New lesson", "#/new", "primary") })}
      <a class="item compact" href="#/module/${tab}/wiring" style="margin:-8px 0 20px">${U.cap("Before staging", "yellow")}<div class="grow small">Three code changes (K1, K2, K3) must land before any AI02 lesson reaches staging.</div><span class="lnk small">See them</span></a>
      ${U.seg([["Lessons · 11", "#/module", tab === "lessons"], ["Story thread", "#/module/thread", tab === "thread"], ["Brief", "#/module/brief", tab === "brief"]])}
      ${body}</div>`;
  } };
  const wiring = { render(rest, key) {
    const tab = key.split("/")[1], back = tab === "lessons" ? "#/module" : `#/module/${tab}`;
    const k = (id, t, d, c) => U.item({ ico: id, txt: true, cap: U.cap(c, "grey"), title: t, meta: [d] });
    return { under: SCREENS.module.render(tab === "lessons" ? [] : [tab]), layer: U.drawer("Before staging", "Each plan goes to the G1-5 lead before its pull request opens.",
      `<div class="list">${k("K1", "Teaching line moves to the notes", "The key shows answers only. A lesson without the line fails its checks.", "Logic change")}
        ${k("K2", "Each module keeps its own work", "AI02 lessons read only AI02 work, or a practice AI that says so. Touches the server.", "Critical · full release checks")}
        ${k("K3", "Look and rewards from the lesson file", "Replaces the lists of benchmark lesson ids.", "Logic change")}</div>
       <p class="small" style="margin-top:14px">The plans are in <code>docs/studio/DESIGN.md</code>, section 12.</p>`, "", back) };
  } };
  SCREENS["module/lessons/wiring"] = SCREENS["module/thread/wiring"] = SCREENS["module/brief/wiring"] = wiring;

  // ── Library: templates, pictures, rules ──────────────────────────────────────
  const TEMPLATES = [["🔲", "ChoiceTiles", "Pick one or more tiles"], ["🔗", "MatchLinks", "Join pairs with a line"], ["🃏", "RevealTiles", "Flip a tile to see the back"],
    ["🎯", "RoundChoice", "One question a round, a few rounds"], ["▶️", "RunStage + Says", "Run the child's AI and show what it says"], ["🎉", "Celebrate", "The end-of-lesson moment"]];
  const RULES = [["Six anchors; at most 5 beats a step (the Quiz time card is exempt)", "Lesson plan", "auto"], ["Ingredients and variety, not a fixed order", "Lesson plan", "both"],
    ["Teach before any puzzle needs it", "Learning", "person"], ["One step a screen; answers never on the picture's row", "Boards", "both"], ["Storyboard each new board; Suneet's OK", "Boards", "person"],
    ["A reused board reads no other lesson's work", "Boards", "auto"], ["4 onboarding pictures, 4-5 in the lesson; each matches its words; ask before new art", "Pictures", "both"],
    ["Key shows answers only; teaching line, points and note in the teacher notes", "Teacher", "auto"], ["50-60 minutes, aim for 55", "Lesson plan", "auto"],
    ["Step titles 23 characters or fewer; Grade 1 words; no em dashes", "Every draft", "auto"], ["Concy is the help chat, never the teacher", "Learning, Story", "person"],
    ["Honest carry-forward with a labeled practice fallback", "Lesson plan", "auto"], ["Played as a child and as a teacher before staging", "QA", "person"]];
  const LIBPICS = ["m8l1/we-each-make", "m8l2/time-to-make", "m8l2/empty-ai", "m8l2/we-draw-name", "m8l2/my-examples-time", "m8l2/time-to-teach", "m8l2/you-made-it", "m8l2/try-it-next", "m8l2/expo-closer"];
  SCREENS.library = { render(rest) {
    const tab = rest[0] || "templates";
    let body = "";
    if (tab === "templates") body = `<div class="grid2">${TEMPLATES.map(([i, n, d]) => U.item({ ico: i, cap: U.cap("Ready", "green"), title: n, meta: [d] })).join("")}
      ${U.item({ ico: "🪞", href: "#/library/request", cap: U.cap("Requested · TR-1", "yellow"), title: "Before-and-after pair", meta: ["Needed by N02, N05, N06", `<span class="lnk">Open</span>`] })}
      <a class="item dashed" href="#/library/request">+ Request a template</a></div>`;
    if (tab === "pictures") body = `<div class="grid3">${LIBPICS.map((f) =>
      `<div class="pic"><div class="img" style="background-image:url(${U.pic(f)})"></div><div class="pb">${U.cap(`Benchmark · ${f.startsWith("m8l1") ? "L1" : "L2"}`, "green")}<div class="pt">${f.split("/")[1].replace(/-/g, " ")}</div></div></div>`).join("")}</div>`;
    if (tab === "rules") body = `<p class="small" style="margin:-6px 0 14px">Read from <code>docs/LESSON-RULES.md</code>. The Studio keeps no copy: a rule changes by a pull request to that file.</p>
      <div class="list">${RULES.map(([r, st, how]) => U.item({ cls: "compact", cap: how === "auto" ? U.cap("Checked automatically", "green") : how === "person" ? U.cap("A person checks", "yellow") : U.cap("Both", "mauve"), title: U.esc(r), meta: [st] })).join("")}</div>`;
    return `<div class="page">${U.head({ back: ["Lesson Studio", "#/home"], title: "Library", sub: "The templates, pictures and rules every lesson shares." })}
      ${U.seg([[`Templates · ${TEMPLATES.length}`, "#/library", tab === "templates"], ["Pictures · 196", "#/library/pictures", tab === "pictures"], [`Rules · ${RULES.length}`, "#/library/rules", tab === "rules"]])}
      ${body}</div>`;
  } };
  SCREENS["library/request"] = { render() {
    return { under: SCREENS.library.render([]), layer: U.modal("Request a template", "When no template fits a board, ask for one instead of building a one-off.",
      `<div class="field"><div class="label">Name</div><input value="Before-and-after pair"></div>
       <div class="field"><div class="label">What it shows</div><textarea>The same drawing twice: the AI's answer before and after the child adds new examples.</textarea></div>
       <div class="field"><div class="label">Needed by</div><input value="N02 step 10, N05, N06"></div>
       <div class="field"><div class="label">Whose AI it shows</div><input value="The child's AI from this module, or a practice AI that says so"></div>`,
      U.btn("Cancel", "#/library") + U.btn("Send request", "#/library", "primary"), "#/library") };
  } };

  // ── No access ────────────────────────────────────────────────────────────────
  SCREENS.noaccess = { nav: false, render() {
    return `<div class="page"><div class="empty"><div class="e">🔒</div><h2>You're not in the Lesson Studio yet</h2><p class="small" style="max-width:360px;margin:0 auto;line-height:1.5">The Studio is for the people who make lessons. Ask Suneet for access.</p></div></div>`;
  } };

  // ── router ───────────────────────────────────────────────────────────────────
  const MOCKS = [["Studio", [["home", "Studio home"], ["home/jc", "Studio home, Grades 3-5"], ["import", "Import curriculum"], ["inbox", "Waiting for you"], ["inbox/findings", "Findings"], ["inbox/decisions", "Decisions"]]],
    ["Module", [["module", "Module: lessons"], ["module/thread", "Module: story thread"], ["module/brief", "Module: brief"], ["module/lessons/wiring", "Before staging (K1, K2, K3)"], ["new", "New lesson"], ["new/edit", "Edit a lesson"]]],
    ["Lesson", [["lesson", "Lesson: steps, child view"], ["lesson/teacher", "Lesson: teacher view and notes"], ["lesson/stages", "All 14 stages"], ["lesson/chat", "Change with AI"], ["lesson/mcp", "Change from Claude Code (MCP)"], ["lesson/pictures", "Pictures"], ["lesson/checks", "Checks"], ["lesson/history", "History"]]],
    ["Boards and library", [["board", "Board studio"], ["board/wrong/1194", "Board studio: wrong answer, tablet"], ["library", "Templates"], ["library/request", "Request a template"], ["library/pictures", "Pictures"], ["library/rules", "Rules"]]],
    ["Access", [["noaccess", "Not a Studio member"]]]];
  U.MOCKS = MOCKS;
  function render() {
    const h = (location.hash || "#/home").replace(/^#\//, "") || "home";
    const parts = h.split("/");
    let key = "home", rest = [];
    for (let i = parts.length; i > 0; i--) { const k = parts.slice(0, i).join("/"); if (SCREENS[k]) { key = k; rest = parts.slice(i); break; } }
    const scr = SCREENS[key];
    const out = scr.render(rest, key);
    const html = typeof out === "string" ? { under: out, layer: "" } : out;
    document.getElementById("view").innerHTML = html.under;
    document.getElementById("layer").innerHTML = html.layer;
    document.getElementById("nav").innerHTML = ["Rooms", "Projects", "Library", "Concepts", "What's New", "Portfolio"].map((l) => `<a class="nav-link" href="#/home">${l}</a>`).join("")
      + (scr.nav === false ? "" : `<a class="nav-link on" href="#/home">Studio</a>`);
    document.getElementById("mocknav").classList.remove("open");
  }
  window.STUDIO_START = () => {
    document.getElementById("mockmenu").innerHTML = MOCKS.map(([g, items]) => `<div class="h">${g}</div>${items.map(([r, t]) => `<a href="#/${r}">${t}</a>`).join("")}`).join("");
    window.addEventListener("hashchange", render); render();
  };
})();
