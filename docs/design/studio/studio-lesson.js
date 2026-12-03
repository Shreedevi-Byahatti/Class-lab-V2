/* Lesson Studio D-1 mock: one lesson's page (AI02-N02, draft v6) with its stage tabs, the in-Studio chat with a
 * visible diff, the MCP route, and the New lesson / Edit lesson dialog. */
(function () {
  const S = window.STUDIO, U = window.U, SCREENS = window.SCREENS, L = S.lesson;
  const P = S.ai02Progress["AI02-N02"];
  const TABS = [["plan", "Plan"], ["learning", "Learning"], ["examples", "Examples"], ["story", "Story"], ["boards", "Boards", 7], ["pictures", "Pictures", 9],
    ["teacher", "Teacher"], ["build", "Build"], ["qa", "QA"], ["history", "History"]];
  const fails = () => 3;

  U.lessonHead = function (tab, opts = {}) {
    const anchors = L.steps.filter((s) => s.anchor).length, min = L.steps.reduce((a, s) => a + s.min, 0);
    return `<div class="row spread">
      <div class="row" style="gap:10px"><div><div class="small"><a href="#/module">AI02 Teach the Machine</a> › Lesson 2${opts.compact ? "" : ` · <code>${L.id}</code>`} · draft v${opts.version || L.version}</div>
        <h1>${L.cid} · ${L.title}</h1></div></div>
      <div class="row" style="gap:8px">
        <div class="meter" title="Planned minutes (50-60)"><b class="ok">${min}</b><span class="small">min</span></div>
        <span class="chip ok">Anchors ${anchors}/6</span>
        <a class="chip ${opts.fixed ? "warn" : "bad"}" href="#/checks">${opts.fixed ? 2 : fails()} checks failing</a>
        ${opts.compact ? "" : `<a class="btn sm" href="#/preview">▶ Preview</a>
        <a class="btn sm" href="#/new/edit">✎ Edit lesson</a>
        <a class="btn sm" href="#/chat">💬 Chat</a>
        <button class="btn sm" disabled title="Opens when every stage up to Critique is approved">Open staging PR</button>`}
      </div></div>
    <div style="margin:8px 0 0">${U.stageStrip(P, { override: opts.override, short: !!opts.compact })}</div>
    <div class="tabs" style="margin:8px 0 10px">${TABS.map(([k, n, c]) => `<a href="#/lesson/${k}" class="${tab === k ? "on" : ""}">${n}${c ? `<span class="n">${c}</span>` : ""}</a>`).join("")}</div>`;
  };
  const page = (tab, body, opts) => U.lessonHead(tab, opts) + body;

  // ── Plan: steps, anchors, ingredients ────────────────────────────────────────
  SCREENS["lesson/plan"] = { render() {
    const rows = L.steps.map((s) => {
      const len = s.title.length, bad = len > 23;
      const nb = s.beats.length, quizCard = s.quiz ? 1 : 0, counted = nb - quizCard;
      return `<tr><td><span class="pill-step">${s.n}</span></td><td>${U.tag(s.tag)}</td>
        <td><b class="${bad ? "bad" : ""}">${U.esc(s.title)}</b> <span class="small ${bad ? "bad" : ""}">${len}/23</span>${s.teacherLed ? ` <span class="chip info">teacher-led</span>` : ""}${s.individual ? ` <span class="chip role">${s.individual}</span>` : ""}</td>
        <td>${s.anchor ? `<span class="chip ok">${s.anchor}</span>` : ""}</td>
        <td class="small">${s.quiz ? `1 card + ${s.quiz} Q` : `${counted}/5`}</td><td class="small">${s.where}${s.board ? " · board" : ""}</td><td><b>${s.min}</b></td></tr>`;
    }).join("");
    const ck = (ok, t, d) => `<div class="check"><span class="i ${ok === true ? "ok" : ok === "warn" ? "warn" : "bad"}">${ok === true ? "✓" : ok === "warn" ? "!" : "✗"}</span><div class="grow">${t}${d ? `<div class="small">${d}</div>` : ""}</div></div>`;
    return page("plan", `<div class="row top" style="gap:14px">
      <div class="card grow" style="padding:4px 6px"><table><tr><th>#</th><th>Tag</th><th>Step title</th><th>Anchor</th><th>Beats</th><th>Plays in</th><th>Min</th></tr>${rows}
        <tr><td></td><td></td><td class="small">Order is free around the anchors; the Studio never offers a fixed template.</td><td></td><td></td><td class="small">total</td><td><b>55</b></td></tr></table></div>
      <div class="stack" style="width:34%">
        <div class="card"><h3>This lesson</h3><div class="small"><b>Question:</b> ${L.question}<br><b>New capability:</b> ${L.capability}<br><b>Child can show:</b> ${L.show}</div>
          <table style="margin-top:6px">${L.skills.map((k) => `<tr><td class="small"><b>${k.id}</b> ${k.name}</td><td><span class="chip ${k.kind === "new" ? "role" : "ghost"}">${k.kind}</span></td><td class="small">${k.where}</td></tr>`).join("")}</table></div>
        <div class="card"><h3>Anchors and ingredients</h3>
          ${ck(true, "Six anchors", "Intro 1 · Quiz of 3: 4 · Unplugged 5 · Debug 8 · Quiz of 5: 11 · Summary 12")}
          ${ck(true, "Quizzes not next to each other", "")}
          ${ck(true, "Learn or Puzzle sections: 6", "steps 2, 3, 6, 7, 9, 10 · rule: about 6-7")}
          ${ck(true, "Meaningful puzzles: 6", "debug and unplugged are not counted · rule: at least 4-5")}
          ${ck(true, "At most 5 beats a step", "Quiz time cards not counted (A2)")}
          ${ck(false, "Step titles 23 characters or fewer", "Step 9: 29 characters")}
          ${ck("warn", "Code step: none in N02 (S3 default)", "With a 5-minute code step the plan is 60 minutes")}
        </div>
      </div></div>`);
  } };

  // ── Learning: beats per step (core learning only) ────────────────────────────
  SCREENS["lesson/learning"] = { render() {
    const learn = L.steps.filter((s) => ["teach", "intro"].includes(s.tag));
    const beat = (b, i, s) => {
      const diag = s.n === 7 && i === 0 ? `<div class="row" style="gap:10px;justify-content:center;margin:6px 0"><div class="look">${U.circle(56)}</div><span style="font-size:20px">→</span><div class="look">${U.grid("circle", 64)}</div></div><div class="small" style="text-align:center">Reads: your examples (this lesson). None yet? A practice drawing, labeled "practice".</div>` : "";
      return `<div class="card" style="min-width:0"><div class="row spread"><span class="chip ${b[0] === "example" ? "info" : "ghost"}">${i + 1} · ${b[0]}</span>${s.copyWarn && i === 1 ? `<span class="chip warn">words</span>` : ""}</div><div style="margin-top:6px;font-size:14px">${U.esc(b[1])}</div>${diag}</div>`;
    };
    return page("learning", `<div class="row spread" style="margin-bottom:8px"><div class="small">Core learning only: what the child must understand, one idea a beat. Examples, story and boards come in later stages.</div>
      <div class="row"><button class="btn sm">✨ Generate draft</button><button class="btn sm">Request changes</button><button class="btn sm green">Approve stage</button></div></div>
      ${learn.map((s) => `<div style="margin-bottom:12px"><div class="row" style="margin-bottom:6px"><span class="pill-step">${s.n}</span><b>${U.esc(s.title)}</b>${U.tag(s.tag)}<span class="small">${s.beats.length}/5 beats · ${s.min} min</span>${s.teacherLed ? `<span class="chip info">teacher-led slide (N02 grid, settled)</span>` : ""}</div>
        <div class="grid3">${s.beats.map((b, i) => beat(b, i, s)).join("")}</div></div>`).join("")}`);
  } };

  SCREENS["lesson/examples"] = { render() {
    return page("examples", `<div class="small" style="margin-bottom:8px">Real lesson objects for each idea: the drawings and names the boards and slides use. Pack drawings only; a child's own drawings come in at run time.</div>
      <div class="grid3">
        <div class="card"><h3>Same kind, same name (step 3)</h3><div class="row" style="gap:8px">${U.circle(48)}${U.circle(48, "#8839ef")}${U.circle(48, "#df8e1d")}</div><div class="small">three circles, thin, fat and wobbly: all "circle"</div></div>
        <div class="card"><h3>A wrong name (step 3)</h3><div class="row" style="gap:8px">${U.circle(48)}<span class="chip bad">triangle</span></div><div class="small">the one example that teaches it wrong</div></div>
        <div class="card"><h3>How it sees (step 7)</h3><div class="row" style="gap:8px">${U.grid("circle", 48)}${U.grid("triangle", 48)}${U.grid("square", 48)}</div><div class="small">squares the boards use as answers</div></div>
      </div>`);
  } };

  // ── Story: onboarding slides ─────────────────────────────────────────────────
  SCREENS["lesson/story"] = { render() {
    const ob = L.pictures.filter((p) => p.where.startsWith("Onboarding"));
    return page("story", `<div class="row spread" style="margin-bottom:8px"><div class="small">Onboarding: 4 painted pictures and the concept chips. Chips must match the lesson's tracked concepts exactly.</div><span class="chip ok">Approved by Suneet · 15:40</span></div>
      <div class="grid2" style="grid-template-columns:repeat(4,1fr)">${ob.map((p, i) => `<div class="pic"><img src="${U.pic(p.file)}" alt=""><div class="cap"><b>${i + 1}.</b> ${U.esc(p.words)}</div></div>`).join("")}</div>
      <div class="row" style="margin-top:10px"><span class="small">Concept chips:</span>${L.concepts.map((c) => `<span class="chip role">${c}</span>`).join("")}<span class="chip ok">✓ match the lesson's concepts</span></div>
      <div class="callout" style="margin-top:10px">Story arc: N01 named the Expo as the goal. N02 does not show the Expo yet; the countdown art ("getting closer") is kept for N08-N09.</div>`);
  } };

  // ── Boards: tags and reuse ───────────────────────────────────────────────────
  SCREENS["lesson/boards"] = { render() {
    const readsChip = (r) => r.startsWith("stateless") ? `<span class="chip ok">${r}</span>` : r.startsWith("writes") ? `<span class="chip info">${r}</span>` : `<span class="chip role">${r}</span>`;
    const st = (b) => b.source === "reuse" ? `<span class="chip ghost">reuse as it is</span>` : `<span class="chip ${b.status === "approved" ? "ok" : b.status === "in review" ? "warn" : b.status === "draft" ? "role" : "bad"}">${b.status}</span>`;
    return page("boards", `<div class="row spread" style="margin-bottom:6px"><div class="small">Every board is <b>data on a template</b>, or a benchmark board reused exactly as it is. A reused board must read no other lesson's work.</div><a class="btn sm mauve" href="#/board">Open board studio</a></div>
      <div class="card" style="padding:4px 6px"><table><tr><th>Step</th><th>Board</th><th>Template</th><th>Source</th><th>Reads</th><th>Answer (data the key reads)</th><th>Status</th></tr>
        ${L.boards.map((b) => `<tr class="click" onclick="location.hash='#/board'"><td><span class="pill-step">${b.step}</span></td><td><b>${b.name}</b>${b.ref ? `<div class="small"><code>${b.ref}</code></div>` : ""}</td><td class="small">${b.template}</td>
          <td>${b.source === "reuse" ? "benchmark" : "new"}</td><td>${readsChip(b.reads)}</td><td class="small">${U.esc(b.answer)}</td><td>${st(b)}</td></tr>`).join("")}</table></div>
      <div class="small" style="margin-top:6px">No N02 board reads another lesson, so none waits on K2: work inside one lesson already saves for any lesson id. A board that reads another AI02 lesson (N03 on) shows <span class="chip warn">needs K2</span> until K2 is merged.</div>
      <h3 style="margin-top:12px">Benchmark boards considered and refused</h3>
      ${L.refused.map((r) => `<div class="check"><span class="i bad">✗</span><div><code>${r.ref}</code><div class="small">${U.esc(r.why)}</div></div></div>`).join("")}`);
  } };

  // ── Pictures (lesson view) ───────────────────────────────────────────────────
  SCREENS["lesson/pictures"] = { render() {
    const n = (w) => L.pictures.filter((p) => w(p)).length;
    const ob = n((p) => p.where.startsWith("Onboarding")), inl = L.pictures.length - ob;
    return page("pictures", `<div class="row" style="gap:16px;margin-bottom:10px">
      <div class="meter"><b class="ok">${ob}</b><span class="small">onboarding (min 4)</span></div><div class="meter"><b class="ok">${inl}</b><span class="small">in lesson (4-5)</span></div>
      <div class="meter"><b class="ok">${L.pictures.length}</b><span class="small">total (9-10)</span></div>
      <span class="chip bad">2 new pictures need Suneet's OK before any art is made</span></div>
      ${picGrid(L.pictures)}`);
  } };
  function picGrid(list) {
    return `<div class="grid2" style="grid-template-columns:repeat(5,1fr)">${list.map((p) => `<div class="card" style="padding:6px">
      ${p.file ? `<div class="pic"><img src="${U.pic(p.file)}" alt=""><span class="badge chip ${p.fit === "ok" ? "ok" : "bad"}">${p.fit === "ok" ? "✓ fits its words" : "✗ does not fit"}</span></div>` : `<div class="newart">New art<br>${U.esc(p.words)}<br><b>Ask Suneet first</b></div>`}
      <div class="small" style="margin-top:4px"><b>${p.where}</b> · "${U.esc(p.words)}"</div>${p.file ? `<div class="small"><code>${p.file}</code></div>` : ""}${p.note ? `<div class="small bad">${U.esc(p.note)}</div>` : ""}</div>`).join("")}</div>`;
  }
  U.picGrid = picGrid;

  // ── Build: what it writes, and the PR ────────────────────────────────────────
  SCREENS["lesson/build"] = { render() {
    const f = (p, w) => `<tr><td><code>${p}</code></td><td class="small">${w}</td></tr>`;
    return page("build", `<div class="row top" style="gap:14px">
      <div class="card grow"><h3>Build writes these files (one PR, never production)</h3><table>
        ${f("client/src/data/projects/" + L.id + ".json", "the lesson: steps, beats, quizzes, teacher notes, board data refs, flags")}
        ${f("client/src/data/projects/index.json", "+1 line: registers the lesson")}
        ${f("client/src/data/projects/" + L.id + "-slides.ts", "onboarding: 4 pictures, concept chips")}
        ${f("client/src/data/projects/onboarding.ts", "wiring for the slides (until K3 makes it a lesson field)")}
        ${f("client/src/data/catalog/modules.json + data/modules/ai02-*.json", "first AI02 PR only: the teacher-preview module and its manifest (staging)")}
        ${f("client/src/data/boards/ai02-n02-*.json", "board data on templates (boards-as-data, future code work) + 1 registry line each")}
        ${f("client/public/tiny/ai02/n02/*.webp", "only pictures Suneet approved")}
      </table><div class="small" style="margin-top:6px">No per-lesson TSX. A board no template fits goes through a template request first.</div></div>
      <div class="card" style="width:38%"><h3>Before Build can run</h3>
        <div class="check"><span class="i bad">✗</span><div>Every stage up to Teacher approved <div class="small">Boards, Pictures, Teacher still open</div></div></div>
        <div class="check"><span class="i bad">✗</span><div>K1, K2, K3 merged <div class="small">module wiring</div></div></div>
        <div class="check"><span class="i">·</span><div>Then: <code>pnpm validate:lessons</code>, <code>typecheck</code>, <code>build</code> run in the PR's CI</div></div>
        <div class="check"><span class="i">·</span><div>PR base: <code>staging</code>; title "AI02-N02 Teach your own AI (Studio build v6)"</div></div>
        <button class="btn main" disabled style="margin-top:8px">Open staging PR</button></div></div>`);
  } };

  SCREENS["lesson/qa"] = { render() {
    return page("qa", `<div class="small" style="margin-bottom:8px">QA opens after the PR's staging preview is up. A reviewer plays every step as a child and as a teacher, at 1470x695 and 1194x834, and ends with "Found this run".</div>
      <div class="card"><table><tr><th>Step</th><th>As child</th><th>As teacher</th><th>Layout</th><th>Note</th></tr>
        ${L.steps.slice(0, 5).map((s) => `<tr><td><span class="pill-step">${s.n}</span> ${U.esc(s.title)}</td><td class="small">not played</td><td class="small">not played</td><td class="small">·</td><td></td></tr>`).join("")}
        <tr><td colspan="5" class="small">… 7 more steps</td></tr></table>
      <h3 style="margin-top:10px">Found this run</h3><div class="small">Empty until the first play. Each item becomes a finding with a severity.</div></div>`);
  } };

  SCREENS["lesson/history"] = { render() {
    const v = [["v6", "16:20", "Claude Code (MCP, Suneet's session)", "Quiz in step 11 uses the child's own drawings", "waiting for approval"],
      ["v5", "15:40", "Suneet", "Approved Story", "approved"], ["v4", "15:12", "Suneet", "Approved board \"Name them all\"", "approved"],
      ["v3", "14:58", "Studio AI", "Drafted boards for steps 3, 7, 9, 10", "edited"], ["v2", "14:40", "Editor (G1-5 session)", "Learning: split step 2 into two steps", "approved"], ["v1", "14:31", "Studio AI", "First draft from the curriculum row", "edited"]];
    return page("history", `<div class="card"><table><tr><th>Version</th><th>When</th><th>Who</th><th>What changed</th><th>State</th><th></th></tr>
      ${v.map((r) => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td><span class="chip ${r[4] === "approved" ? "ok" : r[4] === "waiting for approval" ? "warn" : "ghost"}">${r[4]}</span></td><td><button class="btn sm">Diff</button></td></tr>`).join("")}</table></div>`);
  } };

  // ── 8 · Chat inside the Studio, with a visible diff ──────────────────────────
  SCREENS.chat = { render() {
    const body = U.lessonHead("plan", { compact: true, override: { 2: "reopen", 6: "reopen", 9: "rerun", 10: "rerun", 12: "rerun" } }) + `
      <div class="card hl"><div class="row spread"><h3 style="margin:0">Proposed change · draft v7 (not applied yet)</h3><div class="row"><button class="btn sm">Reject</button><button class="btn sm green">Accept into draft</button></div></div>
        <div class="diff" style="margin-top:8px">
          <div class="h">Step 9 · title</div><div class="del">− Guess first, then press Teach</div><div class="add">+ Think, then Teach</div>
          <div class="h">Step 9 · instruction</div><div class="del">− Guess what it will say. Press Teach. Was your guess right?</div><div class="add">+ Think: what will it say? Press Teach. Check: was it right?</div>
          <div class="h">Board "Think, Teach, check" · first line</div><div class="del">− Make a guess!</div><div class="add">+ What do you think it will say?</div><div class="ctx">  (answer data unchanged: the AI's real answer)</div>
        </div>
        <div class="grid2" style="margin-top:8px"><div><h3>Checks on the proposed draft</h3><div class="small ok">✓ Step titles: 17/23 · ✓ Words: no em dashes, plain words · ✓ Answers unchanged</div></div>
        <div><h3>Reopens only what it touches</h3><div class="small"><span class="chip reopen" style="background:#e0ebff;color:var(--ctp-blue)">Plan</span> <span class="chip" style="background:#e0ebff;color:var(--ctp-blue)">Boards</span> reopen · Build, QA, Staging rerun · everything else stays approved</div></div></div>
      </div>`;
    const chat = `<aside class="chat"><div class="row spread" style="padding:10px 12px;border-bottom:1px solid var(--lc-hairline)"><b>💬 Chat on AI02-N02</b><span class="small">AI gate: within the cap</span></div>
      <div class="msgs">
        <div class="bubble me">Step 9's title is too long. Use the class habit words: think, then check.</div>
        <div class="bubble ai">I changed 3 lines: the step 9 title (29 → 17 characters), its instruction, and the board's first line. The answer data is not touched. The checks pass on the new draft.<br><br>This reopens <b>Plan</b> and <b>Boards</b>; Build, QA and Staging will run again. Accept to make it draft v7; a person still approves it.</div>
        <div class="small" style="text-align:center">The chat proposes; it never approves or opens a PR.</div>
      </div>
      <div class="compose"><input class="input grow" placeholder="Ask for a change to this lesson"><button class="btn mauve sm">Send</button></div></aside>`;
    return { html: `<main class="main">${body}</main>${chat}` };
  } };

  // ── 9 · MCP: the same change path from outside the Studio ────────────────────
  SCREENS.mcp = { render() {
    return `<h1>Change one lesson from Claude Code (MCP)</h1><div class="sub">The Studio's MCP server exposes the same actions as its buttons. It can propose and check; only a person approves, in the Studio.</div>
    <div class="row top" style="gap:14px;margin-top:10px">
      <div class="term grow" style="max-height:calc(100vh - 210px)"><span class="u">❯ In AI02-N02, make the 5-question quiz ask about the child's own drawings.</span>
<span class="t">● studio.read_lesson</span> <span class="m">{ lesson: "AI02-N02" }</span>
<span class="r">  ⎿ draft v5 · 12 steps · 55 min · step 11 "Checkpoint 2" (Quiz time + 5)</span>
<span class="t">● studio.read_rules</span> <span class="m">{ stage: "Learning", topic: "quizzes" }</span>
<span class="r">  ⎿ ask only what was taught · balanced options · Quiz time card + 3 or 5</span>
<span class="t">● studio.propose_change</span> <span class="m">{ lesson: "AI02-N02", base: "v5", patch: "step 11 questions 1 and 5" }</span>
<span class="r">  ⎿ draft v6 created · reopens Learning; reruns Build, QA, Staging</span>
<span class="t">● studio.run_checks</span> <span class="m">{ lesson: "AI02-N02", draft: "v6" }</span>
<span class="r">  ⎿ 3 failing, none from this change (step 9 title; step 10 teaching line; one picture)</span>
<span class="t">● studio.open_build_pr</span> <span class="m">{ lesson: "AI02-N02", draft: "v6" }</span>
<span class="x">  ⎿ refused: draft v6 is not approved. A person approves in the Studio.</span>
<span class="u">Draft v6 is waiting for your approval in the Studio. The 3 failing checks were there before my change.</span></div>
      <div class="stack" style="width:40%">
        <div class="card hl"><div class="row spread"><b>AI02-N02 · draft v6</b><span class="chip warn">waiting for approval</span></div>
          <div class="small">Proposed via MCP by Claude Code (Suneet's session) · 16:20</div>
          <div class="diff" style="margin-top:6px"><div class="h">Step 11 · question 1</div><div class="del">− Which examples are ready for Teach?</div><div class="add">+ Here are your examples. Which one has the wrong name?</div></div>
          <div class="row" style="margin-top:8px"><button class="btn sm">Reject</button><button class="btn sm green">Approve</button></div></div>
        <div class="card"><h3>MCP tools</h3><div class="small"><code>list_modules</code> · <code>list_lessons</code> · <code>read_lesson</code> · <code>read_rules</code> · <code>propose_change</code> · <code>run_checks</code> · <code>get_findings</code> · <code>open_build_pr</code> (refuses unless a person approved the draft). Signs in as the person; their Studio role applies.</div></div>
        <div class="callout y">Built after the editors. It calls AI, so it goes through the AI gate in CLAUDE.md first (child safety, cost caps).</div>
      </div></div>`;
  } };

  // ── 10 · New lesson / Edit lesson ────────────────────────────────────────────
  SCREENS.new = { render(rest) { return SCREENS["lesson/plan"].render(); },
    modal(rest) {
      if (rest[0] === "edit") {
        const areas = [["One board", true, "Boards"], ["Step words or titles", false, "Plan, Learning"], ["A picture", false, "Pictures"], ["Teacher notes", false, "Teacher"], ["Add or remove a step", false, "Plan and every stage after it"]];
        return `<div class="scrim"><div class="modal"><div class="row spread"><h2 style="margin:0">Edit lesson · AI02-N02 (approved stages stay approved)</h2><a href="#/lesson/plan">✕</a></div>
          <div class="small">What are you changing? Only the stages it touches reopen.</div>
          <div class="grid2" style="margin-top:10px">${areas.map((a) => `<div class="opt-card ${a[1] ? "on" : ""}"><b>${a[0]}</b><div class="small">reopens: ${a[2]}</div></div>`).join("")}</div>
          <h3 style="margin-top:12px">What happens</h3>${U.stageStrip(P.map(() => "done"), { override: { 6: "reopen", 9: "rerun", 10: "rerun", 12: "rerun", 13: "rerun" } })}
          <div class="small" style="margin-top:6px">Boards reopens. Build, QA, Staging and Prod run again. Every other stage stays approved.</div>
          <h3 style="margin-top:12px">How to make the change</h3><div class="grid3">
            <div class="opt-card on"><b>Edit in the board studio</b><div class="small">build first</div></div>
            <div class="opt-card"><b>Ask the chat</b><div class="small">proposes a diff; later, via the AI gate</div></div>
            <div class="opt-card"><b>From Claude Code (MCP)</b><div class="small">same rules; later, via the AI gate</div></div></div>
          <div class="row spread" style="margin-top:12px"><span class="small">Every path: draft → checks → a person approves → Build PR → staging → Suneet merges.</span><a class="btn main" href="#/board">Start editing</a></div></div></div>`;
      }
      return `<div class="scrim"><div class="modal"><div class="row spread"><h2 style="margin:0">New lesson</h2><a href="#/lesson/plan">✕</a></div>
        <div class="grid2" style="margin-top:10px"><div class="opt-card on"><b>From a curriculum row</b><div class="small">AI02-N03 "Test with new drawings": skills S02, S04 · project piece "fair test results" · short code step (S3 default)</div></div>
        <div class="opt-card"><b>Blank</b><div class="small">Pick a module and a place. A lesson outside the curriculum is logged as a curriculum change for Suneet.</div></div></div>
        <h3 style="margin-top:12px">Which stages it runs</h3><div class="small">A single lesson runs its own stages only: Lesson plan → Learning → Examples → Story → Boards → Pictures → Teacher → Build → QA → Critique → Staging → Prod. Direction and the module brief are already approved for AI02.</div>
        ${U.stageStrip(["done", "done", "draft", "todo", "todo", "todo", "todo", "todo", "todo", "todo", "todo", "todo", "todo", "todo"])}
        <div class="row spread" style="margin-top:12px"><span class="small">Id: <code>ai02-n03-…</code> (never <code>doodle-</code>; format in D-2)</span><button class="btn main">Create and draft the plan</button></div></div></div>`;
    } };
})();
