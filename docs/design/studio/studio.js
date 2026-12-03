/* Lesson Studio D-1 mock: router, shared drawing helpers, and the top-level screens
 * (home, pipeline, curriculum import, module page, where it lives, sign-in states).
 * Lesson screens are in studio-lesson.js; editors and libraries in studio-tools.js. */
(function () {
  const C = window.CURRICULUM, S = window.STUDIO;
  const SCREENS = (window.SCREENS = {});
  const U = (window.U = {});

  // ── shared helpers ───────────────────────────────────────────────────────────
  U.esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  U.pic = (f) => `../../../client/public/tiny/doodle/${f}.webp`;
  U.META = {
    intro: ["Introduction", "#a855f7", "🎬"], story: ["Story", "#a855f7", "📖"], unplugged: ["Unplugged", "#f59e0b", "✋"],
    practice: ["Puzzle", "#22c55e", "🧩"], debug: ["Debug", "#ef4444", "🔧"], checkpoint: ["Quiz", "#ec4899", "❓"],
    reflect: ["Summary", "#0ea5e9", "💭"], celebrate: ["Summary", "#3b82f6", "🎉"], teach: ["Learn", "#eab308", "💡"],
  };
  U.tag = (t) => { const m = U.META[t] || U.META.teach; return `<span class="tag" style="background:${m[1]}">${m[2]} ${m[0]}</span>`; };
  U.TRACK = { "AI Studio": "#8839ef", "Programming Languages": "#1e66f5", "Coding Foundation": "#40a02b", "Genius Track": "#fe640b", "School Excellence": "#df8e1d" };
  U.trackChip = (t) => `<span class="chip" style="background:${U.TRACK[t]}1a;color:${U.TRACK[t]}">${t}</span>`;
  U.BANDS = { LC: "Grades 1-2", JC: "Grades 3-5", SC: "Grades 6-8" };
  U.stateWord = { done: "Approved", review: "In review", draft: "Draft", todo: "Not started", block: "Blocked" };
  U.cellSym = { done: "✓", review: "●", draft: "✎", todo: "·", block: "!" };
  U.status = (cid) => {
    const p = S.ai02Progress[cid];
    if (!p) return ["todo", "Not started"];
    const i = p.findIndex((x) => x !== "done");
    if (i < 0) return ["done", "Live"];
    const st = S.stages[i];
    return { review: ["review", `${st} in review`], draft: ["draft", `${st} draft`], block: ["block", `${st} blocked`], todo: ["todo", `Ready for ${st}`] }[p[i]];
  };
  U.statusChip = (cid) => { const [k, w] = U.status(cid); const cls = { done: "ok", review: "warn", draft: "role", todo: "ghost", block: "bad" }[k]; return `<span class="chip ${cls}">${w}</span>`; };
  U.stageStrip = (states, opts = {}) => `<div class="stages">${S.stages.map((n, i) => {
    const s = (opts.override && opts.override[i]) || states[i];
    const cls = { done: "done", review: "review", draft: "draft", reopen: "reopen", rerun: "rerun", block: "review" }[s] || "";
    return `<div class="stage ${cls}" title="${n}: ${U.stateWord[s] || s}">${opts.short ? S.stageShort[i] : n}</div>`;
  }).join("")}</div>`;
  // child-style crayon drawings and the machine's grid view (8 x 8)
  U.circle = (px = 56, c = "#1e66f5") => `<svg width="${px}" height="${px}" viewBox="0 0 64 64"><path d="M32 8c13 0 24 10 23 24s-11 23-24 23S8 45 9 31 19 8 33 9" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/></svg>`;
  U.triangle = (px = 56, c = "#40a02b") => `<svg width="${px}" height="${px}" viewBox="0 0 64 64"><path d="M32 9 56 54 9 53 31 10" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  U.GRIDS = {
    circle: ["00111100", "01100110", "11000011", "10000001", "10000001", "11000011", "01100110", "00111100"],
    triangle: ["00011000", "00011000", "00100100", "00100100", "01000010", "01000010", "11111111", "00000000"],
    square: ["11111111", "10000001", "10000001", "10000001", "10000001", "10000001", "10000001", "11111111"],
  };
  U.grid = (kind, px = 64) => { const g = U.GRIDS[kind], s = px / 8; let r = `<svg width="${px}" height="${px}" viewBox="0 0 ${px} ${px}">`;
    g.forEach((row, y) => [...row].forEach((v, x) => { r += `<rect x="${x * s + .5}" y="${y * s + .5}" width="${s - 1}" height="${s - 1}" rx="1.5" fill="${v === "1" ? "#38324f" : "#ffffff"}" stroke="#d6d0e8"/>`; }));
    return r + "</svg>"; };
  U.mockNote = (t) => `<div class="mocknote">Mock note: ${t}</div>`;

  // ── navigation ───────────────────────────────────────────────────────────────
  const NAV = [
    ["home", "🏠", "Home"], ["pipeline", "🗂️", "Pipeline"], ["import", "📥", "Curriculum"], ["module", "📦", "AI02 module"],
    ["lesson/plan", "📝", "AI02-N02"], ["sep"], ["label", "", "Libraries"], ["board", "🧩", "Board studio"], ["template", "🧱", "Templates"],
    ["pictures", "🖼️", "Pictures"], ["findings", "🚩", "Findings", 5], ["rules", "📏", "Rules"], ["activity", "🕒", "Activity"], ["sep"],
    ["where", "📍", "Where it lives"],
  ];
  function renderSide(cur) {
    document.getElementById("side").innerHTML = NAV.map((n) => {
      if (n[0] === "sep") return `<div class="sep"></div>`;
      if (n[0] === "label") return `<div class="label">${n[2]}</div>`;
      const on = cur === n[0] || (n[0] === "lesson/plan" && cur.startsWith("lesson")) ? "on" : "";
      return `<a href="#/${n[0]}" class="${on}" title="${n[2]}"><span class="ico">${n[1]}</span><span class="txt">${n[2]}</span>${n[3] ? `<span class="count">${n[3]}</span>` : ""}</a>`;
    }).join("");
  }
  const MOCKS = [
    ["home", "1 · Studio home: bands, modules, lessons"], ["pipeline", "2 · Pipeline board (14 stages)"], ["import", "3 · Curriculum import"],
    ["module", "4 · Module page: brief, carry-forward map, wiring"], ["lesson/plan", "5 · Lesson page: Plan (anchors, ingredients)"],
    ["lesson/learning", "5b · Lesson: Learning (beats)"], ["lesson/story", "5c · Lesson: Story (onboarding)"], ["lesson/boards", "5d · Lesson: Boards (tags, reuse)"],
    ["lesson/pictures", "5e · Lesson: Pictures (minimums, fit)"], ["lesson/teacher", "6 · Teacher notes + answers-only key + rail"],
    ["lesson/build", "5f · Lesson: Build (files, PR)"], ["lesson/qa", "5g · Lesson: QA (play log)"], ["lesson/history", "5h · Lesson: History (versions)"],
    ["checks", "7 · Checks panel"], ["chat", "8 · Change one lesson: in-Studio chat with diff"], ["mcp", "9 · Change one lesson: MCP from Claude Code"],
    ["new", "10 · New lesson / Edit lesson (reopen touched stages)"], ["board", "11 · Board studio on a template"], ["template", "12 · Template library + new template request"],
    ["preview", "13 · Live preview: child and teacher, 3 sizes"], ["pictures", "14 · Picture library"], ["findings", "15 · Findings inbox"],
    ["rules", "16 · Rules"], ["activity", "17 · Activity log"], ["where", "18 · Where the Studio lives (recommendation)"], ["signin", "19 · Sign-in and access states"],
  ];
  window.STUDIO_START = function () {
    const pick = document.getElementById("mockpick");
    pick.innerHTML = `<option value="">D-1 mock: jump to a screen ▾</option>` + MOCKS.map(([r, l]) => `<option value="${r}">${l}</option>`).join("");
    pick.onchange = () => { if (pick.value) location.hash = "#/" + pick.value; pick.value = ""; };
    window.addEventListener("hashchange", route);
    route();
  };
  function route() {
    const h = location.hash.replace(/^#\//, "") || "home";
    const parts = h.split("/");
    let key = "home", rest = [];
    for (let i = parts.length; i > 0; i--) { const k = parts.slice(0, i).join("/"); if (SCREENS[k]) { key = k; rest = parts.slice(i); break; } }
    const scr = SCREENS[key];
    renderSide(h);
    const out = scr.render(rest);
    document.getElementById("view").innerHTML = typeof out === "string" ? `<main class="main">${out}</main>` : out.html;
    document.getElementById("modal").innerHTML = (scr.modal && scr.modal(rest)) || "";
    if (scr.after) scr.after(rest);
  }
  window.STUDIO_ROUTE = route;

  // ── 1 · Home: bands → modules → lessons ─────────────────────────────────────
  SCREENS.home = { render(rest) {
    const band = rest[0] || "LC", sel = rest[1] || "AI02";
    const mods = C.modules.filter((m) => m.band === band);
    const m = C.modules.find((x) => x.id === sel) || mods[0];
    const lessons = C.lessonsByModule[m.id] || [];
    const counts = { LC: 0, JC: 0, SC: 0 }; C.modules.forEach((x) => counts[x.band]++);
    const done = (id) => { const p = S.ai02Progress[id]; return p ? p.filter((x) => x === "done").length : 0; };
    return `
    <div class="row spread"><div><h1>Curriculum V2</h1><div class="sub">58 coding modules (48 core, 10 bridges) · 526 lessons · imported today 14:02 from <code>docs/curriculum-v2</code></div></div>
      <div class="row"><a class="btn" href="#/import">📥 Import again</a><a class="btn" href="#/pipeline">🗂️ Pipeline</a><a class="btn main" href="#/new">＋ New lesson</a></div></div>
    <div class="row wrap" style="margin:10px 0 4px;gap:8px">
      <span class="small" style="font-weight:700">Waiting for you:</span>
      <a class="chip warn" href="#/board">Board "Which squares?" (N02) needs your OK</a>
      <a class="chip warn" href="#/mcp">Draft v6 of N02 from Claude Code (MCP)</a>
      <a class="chip bad" href="#/pictures">2 new pictures need your OK before any art is made</a>
    </div>
    <div class="tabs">${["LC", "JC", "SC"].map((b) => `<a href="#/home/${b}/${b === "LC" ? "AI02" : C.modules.find((x) => x.band === b).id}" class="${b === band ? "on" : ""}">${U.BANDS[b]} · ${b}<span class="n">${counts[b]} modules</span></a>`).join("")}</div>
    <div class="row top" style="gap:16px">
      <div class="card" style="width:46%;padding:6px 0;max-height:calc(100vh - 290px);overflow:auto"><table>
        <tr><th>#</th><th>Module</th><th>Track</th><th>Lessons</th><th>Progress</th></tr>
        ${mods.map((x) => { const tot = x.lessons, d = x.id === "AI02" ? lessons.reduce((a, l) => a + (done(l[0]) >= 9 ? 1 : 0), 0) : 0, started = x.id === "AI02";
          return `<tr class="click" onclick="location.hash='#/home/${band}/${x.id}'" style="${x.id === m.id ? "background:var(--play-pick-fill)" : ""}">
          <td class="small">${x.n}</td><td><b>${x.id}</b> ${U.esc(x.title)} ${x.bridge ? `<span class="chip info">Bridge</span>` : ""}</td>
          <td>${U.trackChip(x.track)}</td><td>${tot}</td>
          <td style="width:90px">${started ? `<div class="bar"><span style="width:20%;background:var(--right)"></span><span style="width:25%;background:var(--snap-yellow)"></span></div><div class="small">pilot · in progress</div>` : `<span class="small">Not started</span>`}</td></tr>`; }).join("")}
      </table></div>
      <div class="grow">
        <div class="card hl"><div class="row spread"><div><h2 style="margin:0">${m.id} · ${U.esc(m.title)}</h2><div class="small">${U.trackChip(m.track)} · ${m.lessons} lessons · ${U.esc(m.env)} · ${U.esc(m.ai)}</div></div>
          ${m.id === "AI02" ? `<a class="btn mauve sm" href="#/module">Open module</a>` : `<button class="btn sm">Start module brief</button>`}</div>
          <div class="small" style="margin-top:6px"><b>Flagship:</b> ${U.esc(m.flagship)}</div></div>
        <table style="margin-top:8px">
          <tr><th>Lesson</th><th>Title</th><th>Code step</th><th>Status</th></tr>
          ${lessons.map(([id, t]) => `<tr class="click" onclick="location.hash='${id === "AI02-N02" ? "#/lesson/plan" : "#/module"}'"><td><b>${id}</b></td><td>${U.esc(t)}</td>
            <td class="small">${m.id === "AI02" ? ({ short: "short (S3 default)", required: "BlockLab, required" }[S.codeStep[id]] || "none") : ""}</td><td>${m.id === "AI02" ? U.statusChip(id) : `<span class="chip ghost">Not started</span>`}</td></tr>`).join("")}
        </table>
      </div>
    </div>
    ${U.mockNote("bands, modules and lessons are the real Curriculum V2 rows; only AI02 has authoring status (the pilot). Maths lessons outside Curriculum V2 are never imported.")}`;
  } };

  // ── 2 · Pipeline board ───────────────────────────────────────────────────────
  SCREENS.pipeline = { render() {
    const lessons = C.lessonsByModule.AI02;
    return `<div class="row spread"><div><h1>Pipeline</h1><div class="sub">Every lesson, every stage. A stage opens only when the one before is approved.</div></div>
      <div class="row"><span class="chip ghost">Module: AI02 Teach the Machine ▾</span><span class="chip ghost">Only waiting for me</span></div></div>
    <div class="card" style="margin-top:10px;padding:4px 6px;overflow-x:auto"><table class="matrix">
      <tr><th>Lesson</th>${S.stages.map((n, i) => `<th title="${n}">${S.stageShort[i]}</th>`).join("")}</tr>
      ${lessons.map(([id, t]) => `<tr class="click" onclick="location.hash='${id === "AI02-N02" ? "#/lesson/plan" : "#/module"}'"><td style="white-space:nowrap"><b>${id}</b> <span class="small">${U.esc(t)}</span></td>
        ${S.ai02Progress[id].map((s, i) => `<td><span class="cell c-${s}" title="${S.stages[i]}: ${U.stateWord[s]}">${U.cellSym[s]}</span></td>`).join("")}</tr>`).join("")}
    </table></div>
    <div class="row wrap small" style="margin-top:8px;gap:14px">
      <span><span class="cell c-done">✓</span> approved</span><span><span class="cell c-review">●</span> in review</span><span><span class="cell c-draft">✎</span> draft</span>
      <span><span class="cell c-block">!</span> blocked (N01 Build waits for K1, K2, K3)</span><span><span class="cell c-reopen">↺</span> reopened by an edit</span></div>
    <div class="grid3" style="margin-top:12px">
      <div class="card"><h3>Who acts</h3><div class="small">Direction, Module brief: <b>Suneet</b> approves.<br>Plan → Teacher: <b>Studio AI</b> drafts, an <b>Editor</b> edits, <b>Suneet</b> approves (never the same person who drafted).</div></div>
      <div class="card"><h3>Build → Staging</h3><div class="small">Build writes the lesson files and opens a <b>PR</b>. QA and Critique: a <b>Reviewer</b> plays it as a child and as a teacher on the PR's staging preview.</div></div>
      <div class="card"><h3>Prod</h3><div class="small">Only <b>Suneet merges</b>. The Studio has no route that writes to production.</div></div>
    </div>`;
  } };

  // ── 3 · Curriculum import ────────────────────────────────────────────────────
  SCREENS.import = { render() {
    const ck = (ok, t, d) => `<div class="check"><span class="i ${ok ? "ok" : "bad"}">${ok ? "✓" : "✗"}</span><div class="grow">${t}<div class="small">${d}</div></div></div>`;
    return `<div class="row spread"><div><h1>Curriculum import</h1><div class="sub">The six CSVs in <code>docs/curriculum-v2/</code> are the source. The Studio reads them; it never edits them.</div></div>
      <button class="btn main">Import from branch head</button></div>
    <div class="row top" style="gap:16px;margin-top:12px">
      <div class="card grow"><h2>Files read</h2><table>
        <tr><th>File</th><th>Rows used</th><th>Gives the Studio</th></tr>
        <tr><td><code>curriculum-master.csv</code></td><td>58 modules</td><td>band, track, lessons, AI access, coding environment, flagship, exit evidence. 21 summary rows ignored.</td></tr>
        <tr><td><code>lesson-master.csv</code></td><td>526 lessons</td><td>lesson id, title, new and practiced skills, how practiced, project piece, AI access</td></tr>
        <tr><td><code>skill-master.csv</code></td><td>472 skills</td><td>definition, mastery evidence, introduced, practiced, assessed</td></tr>
        <tr><td><code>standards.csv</code>, <code>coverage.csv</code></td><td>reference</td><td>shown on the module page; not checked</td></tr>
        <tr><td><code>notes.csv</code></td><td>reference</td><td>shown on the Rules page</td></tr>
      </table>
      <h2 style="margin-top:12px">Catalog mapping (the Studio's own data)</h2>
      <table><tr><th>Curriculum</th><th>Builds into</th><th>Where</th></tr>
        <tr><td><b>AI02</b> Teach the Machine</td><td>teacher-preview module <code>ai02-teach-the-machine</code> (id format in D-2)</td><td>staging only. The live <code>teach-the-machine</code> module is untouched.</td></tr>
        <tr><td>57 other modules</td><td>none yet</td><td>mapped when their brief is approved</td></tr></table>
      </div>
      <div class="card" style="width:40%"><h2>Shape checks (run on every import)</h2>
        ${ck(true, "Every lesson row belongs to a module row", "526 of 526")}
        ${ck(true, "Each module's lesson count matches its Lessons column", "58 of 58")}
        ${ck(true, "Every skill's \"Introduced in\" is a real lesson", "472 of 472")}
        ${ck(true, "Every skill a lesson names exists", "0 unknown")}
        ${ck(true, "Every module has a coding environment", "58 of 58 (coding platform only)")}
        ${ck(true, "Bridge modules imported like core modules", "10 bridges, 76 lessons")}
        <div class="callout y" style="margin-top:8px">First import, so no diff. Next time the Studio lists added, removed and renamed rows, and any lesson whose skills changed after authoring started becomes a finding.</div>
      </div></div>
    ${U.mockNote("the check counts above were computed from the real CSVs on 2026-12-03 (docs/studio/DESIGN.md, section 6).")}`;
  } };

  // ── 4 · Module page ──────────────────────────────────────────────────────────
  SCREENS.module = { render() {
    const m = C.modules.find((x) => x.id === "AI02"), L = C.lessonsByModule.AI02;
    const title = (id) => (L.find((x) => x[0] === id) || [])[1];
    return `<div class="row spread"><div><div class="small">${U.BANDS.LC} · ${U.trackChip(m.track)}</div><h1>AI02 · Teach the Machine <span class="chip ok">Module brief approved</span></h1></div>
      <div class="row"><a class="btn" href="#/new">＋ New lesson</a><button class="btn">Variety table</button><button class="btn mauve">Request review</button></div></div>
    <div class="row top" style="gap:14px;margin-top:10px">
      <div class="stack" style="width:34%">
        <div class="card"><h3>Module brief (from the curriculum)</h3><div class="small"><b>Flagship:</b> ${U.esc(m.flagship)}<br><b>Why:</b> ${U.esc(m.why)}<br><b>Exit:</b> ${U.esc(m.exit)}<br><b>Environment:</b> ${U.esc(m.env)} · <b>AI:</b> ${U.esc(m.ai)} · <b>Prereq:</b> ${U.esc(m.prereq)}</div></div>
        <div class="card"><h3>Module story</h3><div class="small">N01 names the Expo as the goal. Each lesson adds one piece to <b>my picture AI</b> and the <b>Tricky List</b>. N10 builds the stand; N11 is Expo day: a classmate visitor says what to tap while the teacher plays the stand on her shared screen (N09, N11 rows; playtest mode later).</div></div>
        <div class="card"><h3>Wiring before staging</h3>
          <div class="check"><span class="i bad">✗</span><div class="grow"><b>K1</b> teaching line in teacher notes; key answers only<div class="small">plan shown to the lead first · blocks every lesson</div></div></div>
          <div class="check"><span class="i bad">✗</span><div class="grow"><b>K2</b> module-scoped world (client + teacher view, carry pattern)<div class="small">touches api/: full release verification · blocks N01 on</div></div></div>
          <div class="check"><span class="i bad">✗</span><div class="grow"><b>K3</b> standard look and held rewards as lesson fields<div class="small">blocks every lesson</div></div></div>
        </div>
      </div>
      <div class="grow card"><div class="row spread"><h3 style="margin:0">Carry-forward map</h3><span class="small">what each lesson produces and consumes inside AI02, with its fallback</span></div>
        <table style="margin-top:6px"><tr><th>Lesson</th><th>Produces</th><th>Consumes</th><th>If it is missing (labeled)</th><th>Code</th></tr>
        ${S.carry.map((c) => `<tr><td style="white-space:nowrap"><b>${c.id}</b><div class="small">${U.esc(title(c.id))}</div></td><td>${c.produces.join("<br>")}</td>
          <td>${c.consumes.length ? c.consumes.map((x) => `${U.esc(x)} <span class="chip warn" title="reads another AI02 lesson's work: the doodle world is global to the doodle- prefix today">needs K2</span>`).join("<br>") : `<span class="small">nothing</span>`}</td>
          <td>${c.missing ? `<span class="bad"><b>✗ No fallback</b></span><div class="small">Check fails: a child who missed N04 sees nothing</div>` : c.consumes.length ? `<span class="small">${U.esc(c.fallback)}</span>` : `<span class="small">n/a</span>`}</td>
          <td class="small">${{ short: "short", required: "BlockLab" }[S.codeStep[c.id]] || "none"}</td></tr>`).join("")}
        </table>
        <div class="callout" style="margin-top:8px"><b>Risk (needs K2):</b> the doodle world is global to the <code>doodle-</code> prefix today. A reused bench, board or yard does not know AI02 exists, and the teacher peek only fetches <code>doodle-%</code> rows. This map shows the end state, module-scoped carry-forward; every cell marked <span class="chip warn">needs K2</span> reads earlier work and cannot reach staging before K2. Work inside one lesson already saves for any id.</div>
        <div class="small" style="margin-top:6px">Ids never start with <code>doodle-</code>. "Your picture AI" shows only when it is the child's own; otherwise the screen says "a practice AI".</div>
      </div></div>`;
  } };

  // ── 18 · Where it lives ──────────────────────────────────────────────────────
  SCREENS.where = { render() {
    return `<h1>Where the Lesson Studio lives</h1><div class="sub">Recommendation: inside ClassLab at <code>/studio</code>, staging build only, entered from Settings like Invites. Suneet decides.</div>
    <div class="row top" style="gap:16px;margin-top:12px">
      <div class="card hl" style="width:36%"><h2>How you get in</h2>
        <div class="modal" style="width:100%;box-shadow:none;border:1px solid var(--lc-hairline);padding:12px">
          <div class="row spread"><b>Settings</b><span class="small">✕</span></div>
          <div class="check"><span class="i">👤</span><div>Profile</div></div>
          <div class="check"><span class="i">✉️</span><div>Invites <span class="small">(shown when you can manage invites)</span></div></div>
          <div class="check" style="background:var(--play-pick-fill);border-radius:8px;padding:6px"><span class="i">🧪</span><div><b>Lesson Studio</b><div class="small">shown only on staging, only to Studio members</div></div></div>
          <div class="check"><span class="i">🚪</span><div>Sign out</div></div>
        </div>
        <div class="small" style="margin-top:8px">The same pattern as Invites (<code>canManageInvites</code>, migration 020).</div>
      </div>
      <div class="grow"><table>
        <tr><th></th><th>A · Inside ClassLab, <code>/studio</code> (recommended)</th><th>B · A separate app</th></tr>
        <tr><td><b>Sign-in</b></td><td>Reuses teacher sign-in and whoami; adds <code>studio_members</code></td><td>A second login, or shared Supabase auth wired again</td></tr>
        <tr><td><b>Live preview</b></td><td>The real player, templates and rail, fed the draft</td><td>A copy of the player that drifts from what children see</td></tr>
        <tr><td><b>Deploy risk</b></td><td>The route is built only into the staging app (a build flag) and the server answers 404 unless <code>STUDIO_ENABLED</code> is set: production never has it</td><td>No risk to the classroom app, but a second deploy to keep</td></tr>
        <tr><td><b>Staging only</b></td><td>Staging Vercel project sets the flag; fail closed</td><td>Its own project, pointed at staging</td></tr>
        <tr><td><b>Cost</b></td><td>One lazy-loaded area; no extra bundle for children</td><td>A new repo or package, CI and hosting</td></tr>
      </table>
      <div class="callout" style="margin-top:10px"><b>Why A:</b> the Studio's main promise is "see it exactly as a child and a teacher will". Only the real player can keep that promise. The two fences (staging-only build, server flag that fails closed) keep it away from children.</div></div>
    </div>`;
  } };

  // ── 19 · Sign-in and access states ───────────────────────────────────────────
  SCREENS.signin = { render() {
    const box = (t, b, c = "") => `<div class="card ${c}" style="flex:1"><h3>${t}</h3>${b}</div>`;
    return `<h1>Sign-in and access</h1><div class="sub">Teacher sign-in, then the server checks <code>studio_members</code>. Every check is on the server.</div>
    <div class="row top" style="margin-top:12px">
      ${box("Studio member on staging", `<div class="small">Sees Lesson Studio in Settings. Role decides the buttons:</div><table><tr><th>Role</th><th>Can</th></tr><tr><td>Admin</td><td>approve, open PRs, manage members</td></tr><tr><td>Editor</td><td>draft and edit; cannot approve own work</td></tr><tr><td>Reviewer</td><td>comment, play, file findings</td></tr></table>`, "hl")}
      ${box("Teacher, not a member", `<div class="callout y">Lesson Studio is not available for your account. Ask an Admin to add you.</div><div class="small" style="margin-top:6px">No link in Settings. A typed <code>/studio</code> URL shows this page; the API answers 403.</div>`)}
      ${box("Production, anyone", `<div class="callout r">Page not found</div><div class="small" style="margin-top:6px">The production build has no Studio route, and the server answers 404 because <code>STUDIO_ENABLED</code> is not set (fail closed).</div>`)}
      ${box("Child (/play)", `<div class="small">Never sees the Studio. Student sessions have no Supabase account, so the member check cannot pass.</div>`)}
    </div>`;
  } };
})();
