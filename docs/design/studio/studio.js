/* Lesson Studio D-1 mock, round 5: the real Teach the Machine module (benchmark-data.js, generated from the lesson
 * files) in a minimal CMS you can actually use: read a lesson screen by screen, edit one step or several, save,
 * stop and come back (kept in this browser), give feedback per screen for Claude, and see how Claude makes new
 * lessons through an MCP. This file: shell, saved state, modules, the module page, new lesson, "how lessons are
 * made". The lesson editor is in studio-lesson.js. Nothing here writes to a lesson file. */
(function () {
  const B = window.BENCH;
  const U = (window.U = {});
  const SCREENS = (window.SCREENS = {});

  // ── saved state: unsaved changes, saved drafts, feedback. Kept in localStorage so "stop and come back" is real. ──
  const KEY = "lesson-studio-mock-v5";
  const st = (U.st = Object.assign({ changes: {}, saved: {}, feedback: {}, drafts: {}, l6: "" }, JSON.parse(localStorage.getItem(KEY) || "{}")));
  U.ui = { editing: "", fbOpen: "", play: 0, loadedAt: Date.now() };
  U.persist = () => localStorage.setItem(KEY, JSON.stringify(st));
  U.reset = () => { localStorage.removeItem(KEY); location.hash = "#/modules"; location.reload(); };

  U.esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  U.img = (p) => `../../../client/public${p}`;
  U.btn = (label, href, cls = "") => href ? `<a class="btn ${cls}" href="${href}">${label}</a>` : `<span class="btn ${cls}">${label}</span>`;
  U.table = (cols, rows) => `<table class="t"><thead><tr>${cols.map(([h, c]) => `<th class="${c || ""}">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) =>
    `<tr class="${r.href ? "click" : ""}"${r.href ? ` onclick="location.hash='${r.href}'"` : ""}>${r.cells.map((x, i) => `<td class="${cols[i][1] || ""}">${x ?? ""}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  U.side = (title, body, close, foot = "") => `<a class="scrim" href="${close}"></a><aside class="side"><div class="sh2"><b>${title}</b><a class="close" href="${close}">✕</a></div><div class="sb2">${body}</div>${foot ? `<div class="sf">${foot}</div>` : ""}</aside>`;
  U.dialog = (title, body, foot, close, w = 520) => `<a class="scrim dim" href="${close}"></a><div class="dialog" style="width:${w}px"><div class="dh"><b>${title}</b></div><div class="db">${body}</div><div class="df">${foot}</div></div>`;
  U.toast = (t) => { const d = document.createElement("div"); d.className = "toast"; d.innerHTML = t; document.body.appendChild(d); setTimeout(() => d.remove(), 4200); };
  U.when = (ts) => { const d = new Date(ts); return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }); };
  U.KIND = { intro: ["Introduction", "#a855f7"], teach: ["Learn", "#eab308"], unplugged: ["Unplugged", "#f59e0b"], practice: ["Puzzle", "#22c55e"],
    debug: ["Debug", "#ef4444"], checkpoint: ["Quiz", "#ec4899"], celebrate: ["Summary", "#0ea5e9"], reflect: ["Summary", "#0ea5e9"] };
  U.lessonTitle = (l) => l.title.replace(/^Lesson \d+ · /, "");

  // ── top bar ──────────────────────────────────────────────────────────────────
  function top(crumbs) {
    return `<a class="logo" href="#/modules"><img src="../../../client/public/logo.png" alt="">Lesson Studio</a>
      <div class="crumbs">${crumbs.map(([l, h], i) => `<i>/</i>${i === crumbs.length - 1 ? `<b>${l}</b>` : `<a href="${h}">${l}</a>`}`).join("")}</div>
      <div class="right"><span class="env">Staging</span><a class="btn plain" href="#/mcp">How lessons are made</a><span class="av" title="Suneet">S</span></div>`;
  }

  // ── Modules: the five modules the app has today ──────────────────────────────
  SCREENS.modules = { crumbs: [], render() {
    return `<div class="page"><div class="ph"><h1>Modules</h1></div><p class="sub">The modules in the app today, read from <code>client/src/data/modules/</code>. Curriculum V2 modules join this list as they start.</p>
      ${U.table([["Module"], ["Grades"], ["Lessons", "num"], ["Status"]], B.modules.map((m) => ({ href: m.id === "teach-the-machine" ? "#/module" : "",
        cells: [`<span class="ink">${U.esc(m.title)}</span><span class="id">${m.id}</span>`, m.ageBand, `${m.open}/${m.lessons}`,
          m.open === m.lessons ? `<span class="st green">All lessons live</span>` : `<span class="st accent">${m.open} live, ${m.lessons - m.open} planned</span>`] })))}
      <p class="note">Open <b>Teach the Machine</b>: its five lessons are the real ones, screen by screen.</p></div>`;
  } };

  // ── The module: its story, then its lessons ──────────────────────────────────
  const M = B.module;
  U.l6 = () => st.l6; // "" | "started" | "continued"
  function modulePage() {
    const rows = M.lessons.map((l) => {
      const real = B.lessons.find((x) => x.id === l.projectId), drafts = (st.drafts[l.projectId] || []).length, ch = Object.keys(st.changes[l.projectId] || {}).length;
      let status = `<span class="faint">Planned</span>${l.existing ? `<div class="faint" style="font-size:11px">Its id holds an October lesson: "${U.esc(l.existing.title.replace(/^Lesson \d+ · /, ""))}", ${l.existing.status}</div>` : ""}`, steps = "", min = "", last = "";
      if (real) { status = `<span class="st green">Live</span>${drafts ? ` <span class="tag amber">${drafts} draft</span>` : ""}${ch ? ` <span class="tag amber">${ch} unsaved</span>` : ""}`; steps = real.tasks.length; min = real.minutes; last = real.versions[0]?.date || ""; }
      if (l.n === 6 && st.l6) { status = `<span class="st amber">Draft by Claude · ${st.l6 === "continued" ? "11 of 11" : "4 of 11"} steps</span>`; steps = 11; min = 55; last = "Today"; }
      return { href: real ? `#/lesson/${l.n}` : l.n === 6 && st.l6 ? "#/lesson/6" : "", cells: [l.n, `<span class="ink">${U.esc(l.title)}</span>`, `<span class="muted">${U.esc(l.concept)}</span>`, steps, min, status, `<span class="muted">${last}</span>`] };
    });
    return `<div class="page" style="max-width:1040px"><div class="ph"><h1>${U.esc(M.title)}</h1>${U.btn("+ New lesson", "#/module/new", "primary")}</div>
      <p class="sub">Grades ${M.ageBand} · ${M.lessons.length} lessons · ${M.estimatedWeeks} weeks</p>
      <div class="story-card"><div><div class="lbl">The story</div><p>${U.esc(M.subtitle)}</p></div>
        <div><div class="lbl">Where it goes</div><p>${U.esc(M.world)}, with ${U.esc(M.hero)}. Lesson 10: ${U.esc(M.lessons[9].summary)}</p></div></div>
      ${U.table([["#", "num"], ["Lesson"], ["Big idea"], ["Steps", "num"], ["Min", "num"], ["Status"], ["Last change"]], rows)}
      <p class="note">Lessons 6 to 10 are planned in <code>teach-the-machine.json</code>, but each planned id still holds an older lesson that children may have progress in, so a new lesson must get a new id. New lessons are made with Claude through the Studio MCP and appear here as drafts. <a href="#/mcp">How</a></p></div>`;
  }
  const MCRUMB = [["Modules", "#/modules"], [M.title, "#/module"]];
  SCREENS.module = { crumbs: MCRUMB, render() { return modulePage(); } };
  SCREENS["module/new"] = { crumbs: MCRUMB.concat([["New lesson"]]), render() {
    const prompt = "Start Lesson 6 of Teach the Machine with the Studio MCP. Brainstorm with me first.";
    return { under: modulePage(), layer: U.dialog("New lesson", `<p style="margin:0 0 12px;line-height:1.5">New lessons are made with <b>Claude</b>, which knows the module's story, Lessons 1-5 and the rules through the Studio MCP. It brainstorms with you, writes a draft, and the draft appears in this list for you to review, screen by screen.</p>
      <div class="field"><label>Next planned lesson</label><select><option>Lesson 6 · Can an Example Mislead It? (Wrong Names)</option></select></div>
      <label class="muted" style="font-size:12px">Say this to Claude Code</label><div class="code" style="padding:8px 10px;margin:4px 0 6px">${U.esc(prompt)}</div>
      <p class="faint" style="margin:6px 0 0">Mock only: "Simulate" pretends Claude has written steps 1 to 4 and stopped for your review.</p>`,
      `${U.btn("How it works", "#/mcp")}<a class="btn" href="#/module" onclick="navigator.clipboard&&navigator.clipboard.writeText('${prompt}')">Copy</a><a class="btn primary" href="#/lesson/6" onclick="U.st.l6=U.st.l6||'started';U.persist()">Simulate: Claude wrote a draft</a>`, "#/module", 540) };
  } };

  // ── How lessons are made: Claude + the Studio MCP ────────────────────────────
  SCREENS.mcp = { crumbs: [["How lessons are made"]], render() {
    const turn = (me, who, html, tools = []) => `<div class="turn ${me ? "me" : ""}"><div class="who">${who}</div>${tools.map((t) => `<span class="tool">${t}</span>`).join("")}<div>${html}</div></div>`;
    const t = [
      turn(true, "Suneet, in Claude Code", "Start Lesson 6 of Teach the Machine. Brainstorm with me first."),
      turn(false, "Claude", `Lesson 6 is planned as <b>"Can an Example Mislead It?"</b> (Wrong Names). It follows Lesson 5, where children made their AI better with the right examples. The goal: find the example whose drawing and name don't agree, and a person fixes it.`, ["get_module teach-the-machine", "get_lesson 5"]),
      turn(false, "Claude", `Rules I'll hold to: six anchors (introduction, unplugged, debug, a 3-question quiz, a 5-question quiz, summary); at most 5 screens a step; titles of 23 characters or fewer; 50 to 60 minutes; the key shows answers only.<br><span class="muted">One conflict: the authoring skill still says 45-minute pacing. I'll plan for 55 unless you say otherwise.</span>`, ["get_rules"]),
      turn(false, "Claude", `Careful with the id. The module file points Lesson 6 at <span class="mono">doodle-l6-mystery</span>, but that id already holds the October lesson "The Sneaky Wrong Card", published and in <span class="mono">index.json</span>, so children may have progress in it. Per your rule it is legacy, not a starting point. I'll write the new lesson as <span class="mono">doodle-l6-wrong-names</span> and only repoint the module once you approve.`, ["get_lesson doodle-l6-mystery"]),
      turn(false, "Claude", "Three ways to open: (a) the practice booth from Lesson 5 starts giving odd answers; (b) a classmate's example has a wrong name; (c) the class votes on a mystery card. I'd pick (a): it continues the Expo story and starts from the child's own AI."),
      turn(true, "Suneet", "Go with (a). Keep the point that wobbly drawings are fine; only the name is wrong."),
      turn(false, "Claude", "Outline: 11 steps, 55 minutes, anchors present, quizzes apart. It passes the shape checks. Writing steps 1 to 4 now, then I'll stop so you can look before I write the rest.", ["check_outline", "write_draft steps 1-4"]),
      turn(false, "Claude", `Draft d1 is in the Lesson Studio: <a href="#/lesson/6" onclick="U.st.l6=U.st.l6||'started';U.persist()" style="color:var(--accent);font-weight:600">Lesson 6 (draft)</a>. Give feedback on any screen there; tell me "continue Lesson 6" when you're ready.`, ["run_checks", "open_draft_pr"]),
      turn(true, "Suneet, later", "Continue Lesson 6."),
      turn(false, "Claude", "You left 2 notes on step 2. I'll fix those screens first, then write steps 5 to 11 and run the checks again. Each change comes back as a new draft you can compare screen by screen.", ["get_feedback lesson-6", "write_draft"]),
    ].join("");
    const box = (title, body) => `<div class="box"><b>${title}</b>${body}</div>`;
    return `<div class="page" style="max-width:1120px"><div class="ph"><h1>How lessons are made</h1></div>
      <p class="sub">Claude makes lessons; the Lesson Studio shows them, takes your feedback and your edits, and you decide what ships. Example conversation; the tools are the Studio MCP's.</p>
      <div style="display:grid;grid-template-columns:1.1fr 1fr;gap:20px;align-items:start">
        <div class="transcript">${t}</div>
        <div>
          <div class="flow" style="margin-bottom:12px">${box("1. Claude + MCP", "Brainstorms with you, knowing the rules, the module story and Lessons 1-5. Writes the lesson file.")}<div class="ar">→</div>
            ${box("2. A draft pull request", "The lesson's JSON on a branch. CI runs <code>validate:lessons</code>, typecheck, build.")}<div class="ar">→</div>
            ${box("3. Lesson Studio", "Shows the draft screen by screen. You give feedback per screen, or edit and save.")}</div>
          <div class="flow">${box("6. Live", "A second PR to production. Suneet merges. Children see it.")}<div class="ar">←</div>
            ${box("5. Staging", "Suneet approves in the Studio, the PR merges to staging, teachers preview it there.")}<div class="ar">←</div>
            ${box("4. Back to Claude", "Claude reads your feedback through the MCP, revises, and the new draft shows here.")}</div>
          <table class="t" style="margin-top:14px"><thead><tr><th>Studio MCP tool</th><th>What it does</th></tr></thead><tbody>
            ${[["get_rules", "The lesson rules, from one file in the repo"], ["get_module · get_lesson", "The module's story and any lesson, live or draft"], ["check_outline · run_checks", "The same checks CI runs"],
              ["write_draft", "Writes the lesson file on the draft branch"], ["get_feedback", "Your feedback, screen by screen"], ["open_draft_pr", "Opens or updates the draft PR. It cannot merge."]].map(([a, b]) => `<tr><td class="mono ink">${a}</td><td>${b}</td></tr>`).join("")}</tbody></table>
          <table class="t" style="margin-top:14px"><thead><tr><th>What</th><th>Lives in</th></tr></thead><tbody>
            ${[["The lesson itself", "The lesson file in git. A draft is a branch; a version is a commit."], ["Your unsaved edits", "The Studio, until you save (then a commit)"], ["Your feedback", "The Studio, tied to lesson, step and screen"], ["Children's progress", "Production, untouched"]].map(([a, b]) => `<tr><td class="ink">${a}</td><td>${b}</td></tr>`).join("")}</tbody></table>
        </div></div></div>`;
  } };

  // ── router ───────────────────────────────────────────────────────────────────
  U.MOCKS = [["Pages", [["modules", "Modules"], ["module", "Teach the Machine: story and lessons"], ["lesson/2/2", "Lesson 2, screen by screen"], ["lesson/2/0", "Lesson 2: opening story"], ["lesson/4/9", "Lesson 4: a quiz step"]]],
    ["Journeys", [["lesson/2/3/edit", "Edit a screen"], ["lesson/2/3/changes", "Unsaved changes (one or many steps)"], ["lesson/2/3/save", "Save some or all changes"], ["lesson/2/3/feedback", "Feedback for Claude, screen by screen"], ["lesson/2/3/versions", "Versions (the file's real history)"], ["lesson/2/3/code", "The step's real code"], ["lesson/2/3/stage", "Send a draft to staging"], ["play/2", "Play the lesson as a child"]]],
    ["New lessons", [["module/new", "+ New lesson"], ["mcp", "How lessons are made (Claude + MCP)"], ["lesson/6", "Lesson 6: Claude's draft, stopped halfway"]]],
    ["Mock", [["reset", "Reset this mock"]]]];
  SCREENS.reset = { crumbs: [], render() { setTimeout(U.reset, 0); return ""; } };
  function render() {
    const h = (location.hash || "#/modules").replace(/^#\//, "") || "modules";
    const parts = h.split("/");
    let key = "modules", rest = [];
    for (let i = parts.length; i > 0; i--) { const k = parts.slice(0, i).join("/"); if (SCREENS[k]) { key = k; rest = parts.slice(i); break; } }
    const scr = SCREENS[key], out = scr.render(rest, key);
    const html = typeof out === "string" ? { under: out, layer: "" } : out;
    document.getElementById("top").innerHTML = top(html.crumbs || scr.crumbs || []);
    document.getElementById("view").innerHTML = html.under;
    document.getElementById("layer").innerHTML = html.layer || "";
    document.getElementById("mocknav").classList.remove("open");
  }
  U.render = render;
  window.STUDIO_START = () => {
    document.getElementById("mockmenu").innerHTML = U.MOCKS.map(([g, items]) => `<div class="h">${g}</div>${items.map(([r, t]) => `<a href="#/${r}">${t}</a>`).join("")}`).join("");
    window.addEventListener("hashchange", () => { U.ui.editing = ""; U.ui.fbOpen = ""; render(); }); render();
  };
})();
