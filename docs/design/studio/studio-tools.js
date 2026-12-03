/* Lesson Studio D-1 mock: board studio, template library + request, teacher notes with the answers-only key and the
 * rail side by side, checks panel, live preview, picture library, findings, rules, activity log. */
(function () {
  const S = window.STUDIO, U = window.U, SCREENS = window.SCREENS, L = S.lesson;

  // A drawing of the real player's board for "Which squares?" (ChoiceTiles, single). The real Studio mounts the
  // template component itself with the draft's data; this is only the mock's picture of it.
  function boardFrame(state, scale = 1) {
    const opt = (k, id) => { const cls = state === "wrong" && id === "a" ? "wrong" : state === "right" && id === "b" ? "right" : "";
      return `<div class="opt ${cls}" style="width:${96 * scale}px">${U.grid(k, 64 * scale)}<span>${{ a: "A", b: "B", c: "C" }[id]}</span></div>`; };
    const strip = state === "wrong" ? `<span class="bad">Look again: which squares make a round shape?</span>` : state === "right" ? `<span class="ok">Yes! Those are the squares it sees for your circle.</span>` : `<span class="small">Tap one</span>`;
    return `<div class="lab"><div class="lbar">💡 How the machine sees <span class="small" style="margin-left:auto">3 of 3</span></div>
      <div class="lbody"><div style="font-weight:700;font-size:${16 * scale}px;text-align:center">This is the drawing. Which squares does the machine see?</div>
        <div class="look">${U.circle(64 * scale)}</div>
        <div class="row" style="gap:${16 * scale}px">${opt("triangle", "a")}${opt("circle", "b")}${opt("square", "c")}</div></div>
      <div class="strip">${strip}</div></div>`;
  }
  function railFrame(view, step = 7, full = false) {
    const s = L.steps.find((x) => x.n === step);
    const list = L.steps.slice(4, 9).map((x) => `<div class="st ${x.n === step ? "cur" : ""}"><span class="pill-step" style="width:18px;height:18px">${x.n}</span><span class="grow">${U.esc(x.title.length > 23 ? x.title.slice(0, 22) + "…" : x.title)}</span><span class="dot" style="background:${U.META[x.tag][1]}"></span></div>`).join("");
    const brief = view === "teacher" ? `<div class="brief"><b>${s.min} min</b> · ${U.esc(s.teaches || "(missing line)")}<div style="margin-top:4px"><span class="num">1</span>${U.esc(s.points[0])}</div><div><span class="num">2</span>${U.esc(s.points[1])}</div></div>
      <div class="brief" style="background:#f7fef9;border-color:#bbf7d0"><b>🗝️ Key</b> · Which squares? <b>B</b></div>` : "";
    return `<div class="rail" style="${full ? "width:100%;border-right:0" : ""}">${brief}${list}</div>`;
  }
  U.boardFrame = boardFrame; U.railFrame = railFrame;

  // ── 11 · Board studio ─────────────────────────────────────────────────────────
  SCREENS.board = { render(rest) {
    const state = rest[0] || "start";
    const fld = (l, v, extra = "") => `<div class="field"><label><span>${l}</span><span>${extra}</span></label><div class="input">${v}</div></div>`;
    return `<div class="row spread"><div><div class="small"><a href="#/lesson/boards">AI02-N02 › Boards</a> › step 7</div><h1>Board: Which squares? <span class="chip warn">changes requested</span></h1></div>
      <div class="row"><button class="btn sm">✨ Draft from the storyboard</button><button class="btn sm">Request review</button><button class="btn sm green" disabled>Approve (Suneet)</button></div></div>
    <div class="callout y" style="margin:8px 0">Suneet, 16:42: "Make the right grid less obvious." · The board stays data on its template; nothing here writes TSX.</div>
    <div class="row top" style="gap:14px">
      <div class="card" style="width:36%;max-height:calc(100vh - 260px);overflow:auto">
        <div class="row spread"><h3 style="margin:0">Template: ChoiceTiles · single</h3><a class="small" href="#/template">change</a></div>
        <div class="small" style="margin-bottom:8px">Reads: <span class="chip ok">stateless</span> (pack drawings only)</div>
        ${fld("1 · Title (stays the same)", "How the machine sees")}
        ${fld("2 · Instruction", "This is the drawing. Which squares does the machine see?", "57 chars · 2 lines")}
        ${fld("3 · Display (look only, no border)", `${U.circle(28)} pack drawing <code>ai02-pack/circle-2</code>`)}
        <div class="field"><label><span>4 · Options (tap)</span><span>3 · size auto: lg</span></label>
          ${[["A", "triangle", false, "Look again: which squares make a round shape?"], ["B", "circle", true, "Yes! Those are the squares it sees for your circle."], ["C", "square", false, "Close! The corners are filled. Is your drawing pointy?"]].map(([id, k, ok, fb]) => `<div class="row" style="border:1px solid var(--lc-opt-line);border-radius:10px;padding:6px;margin-bottom:6px">${U.grid(k, 32)}<div class="grow small"><b>${id}</b> ${ok ? `<span class="chip ok">right answer</span>` : ""}<div>${fb}</div></div></div>`).join("")}</div>
        ${fld("5 · Feedback strip", "the option's sentence; wrong taps can try again")}
        <h3 style="margin-top:10px">Storyboard (approved before build)</h3><div class="small"><b>Teaches:</b> the machine sees filled squares, not a shape name. <b>May confuse:</b> square vs circle grids both look boxy. <b>Frames:</b> start · wrong tap · right.</div>
        <h3 style="margin-top:10px">Saved as</h3><div class="small"><code>client/src/data/boards/ai02-n02-which-squares.json</code> + 1 registry line. The key reads its right answer: <b>B</b>.</div>
      </div>
      <div class="grow">
        <div class="row spread" style="margin-bottom:6px"><div class="row"><span class="small">State:</span>${["start", "wrong", "right"].map((k) => `<a class="chip ${state === k ? "role" : "ghost"}" href="#/board/${k}">${{ start: "Start", wrong: "Wrong tap", right: "Right" }[k]}</a>`).join("")}</div>
          <div class="row"><span class="small">Size:</span><span class="chip role">1470×695</span><a class="chip ghost" href="#/preview">1194×834</a><a class="chip ghost" href="#/preview">1920×907</a></div></div>
        <div class="frame" style="height:calc(100vh - 330px);min-height:300px"><div class="fbar">Live preview · real player, real template, this draft · child view</div><div class="play" style="height:calc(100% - 22px)">${railFrame("child")}${boardFrame(state)}</div></div>
        <div class="row wrap small" style="margin-top:6px;gap:12px"><span class="ok">✓ one decision on screen</span><span class="ok">✓ answers not on the picture's row</span><span class="ok">✓ only options carry borders</span><span class="warn">! reviewer: does it look like a puzzle?</span></div>
      </div></div>`;
  } };

  // ── 12 · Templates + new template request ────────────────────────────────────
  SCREENS.template = { render() {
    const T = [["ChoiceTiles", "single / check / multi", "unused", "N02 step 7"], ["MatchLinks", "tap-to-link, drag variant", "L1", ""], ["RevealTiles", "tap to reveal (text back)", "unused", ""],
      ["RoundChoice", "one item a round, boxes collect it", "L1", "N02 step 3"], ["RunStage + Says", "input → machine → what it says", "L1", "N02 step 9"]];
    return `<h1>Templates</h1><div class="sub">A new board is data on one of these. When none fits, the Studio raises a template request: one reviewed code PR that every later lesson can use.</div>
    <div class="row top" style="gap:14px;margin-top:10px">
      <div class="card" style="width:44%"><table><tr><th>Template</th><th>Variants</th><th>Benchmark use</th><th>AI02 use</th></tr>
        ${T.map((t) => `<tr><td><b>${t[0]}</b></td><td class="small">${t[1]}</td><td class="small">${t[2]}</td><td class="small">${t[3] || "·"}</td></tr>`).join("")}
        <tr><td><b>Picture box</b> <span class="chip ghost">candidate</span></td><td class="small">from L4 <code>m8l4-box</code> (read only)</td><td class="small">L4 (hand-built)</td><td class="small">likely N04</td></tr>
        <tr style="background:var(--play-pick-fill)"><td><b>Before-and-after pair</b> <span class="chip warn">TR-1 open</span></td><td class="small">from L5 <code>m8l5-before</code> / <code>m8l5-after</code></td><td class="small">L5 (hand-built)</td><td class="small">N02 step 10, N05, N06</td></tr>
      </table></div>
      <div class="card hl grow"><div class="row spread"><h2 style="margin:0">TR-1 · Before-and-after pair</h2><span class="chip warn">needs a code PR (class B)</span></div>
        <div class="small" style="margin:4px 0 8px">Raised by the Studio at 14:55 because no template shows the same drawing's answer before and after a change.</div>
        <div class="grid2"><div>
          <h3>Needed by</h3><div class="small">AI02-N02 step 10 "Add two, ask again" (S03 evidence: "adds two new examples, and shows one answer that changed") · AI02-N05 "Fix it" · AI02-N06 "The sneaky wrong card"</div>
          <h3 style="margin-top:8px">What the child does (three frames)</h3><div class="small">1 · Before: the drawing and what it says. 2 · The change (two new examples). 3 · After: the same drawing, what it says now; the child taps "changed" or "same".</div>
          <h3 style="margin-top:8px">Reads</h3><div class="small">the picture AI <b>from a lesson in this module, set by the Studio as data</b> (never a fixed lesson id). Practice AI, labeled, when the child has none.</div></div>
          <div><h3>Data shape (draft)</h3><pre class="term" style="margin:0;font-size:12px">{ "template": "before-after",
  "drawing": { "pack": "ai02-pack/odd-tri-1" },
  "ai": { "from": "AI02-N02", "fallback": "practice" },
  "change": { "addExamples": 2 },
  "ask": "Did its answer change?",
  "answer": "from the run, not authored" }</pre></div></div>
        <div class="row spread" style="margin-top:10px"><span class="small">Reference layouts are read, never copied or edited. Review: G1-5 session · Approve: Suneet · Until it lands, N02 step 10 cannot build.</span><button class="btn mauve sm">Open the code PR plan</button></div>
      </div></div>`;
  } };

  // ── 6 · Teacher notes + answers-only key + rail, child and teacher ─────────────
  SCREENS["lesson/teacher"] = { render(rest) {
    const n = +(rest[0] || 7), s = L.steps.find((x) => x.n === n);
    const left = L.steps.map((x) => `<a href="#/lesson/teacher/${x.n}" class="row" style="padding:5px 6px;border-radius:8px;${x.n === n ? "background:var(--play-pick-fill)" : ""}"><span class="pill-step">${x.n}</span><span class="grow small" style="color:var(--lc-ink)">${U.esc(x.title)}</span>${x.teaches || x.summary ? `<span class="ok small">✓</span>` : `<span class="bad small">✗</span>`}</a>`).join("");
    const keyLine = s.board ? `Board "${L.boards.find((b) => b.id === s.board).name}": ${U.esc(L.boards.find((b) => b.id === s.board).answer)}` : s.quiz ? `${s.quiz} answers, from each question's right option` : "No right answer on this step: no key";
    const fld = (l, v, extra, cls = "") => `<div class="field"><label><span>${l}</span><span>${extra || ""}</span></label><div class="input ${cls}">${v}</div></div>`;
    return U.lessonHead("teacher") + `<div class="row top" style="gap:12px">
      <div class="card" style="width:200px;padding:6px">${left}</div>
      <div class="card grow" style="min-width:0">
        <div class="row spread"><h3 style="margin:0">Step ${s.n} · ${U.esc(s.title)}</h3><span class="small">${s.min} min</span></div>
        ${fld("What it teaches (one line, teacher notes · new field, K1)", s.teaches ? U.esc(s.teaches) : `<span class="bad">missing: the check fails until this line is written</span>`, s.teaches ? `${s.teaches.length} chars` : "")}
        ${fld("Point 1", U.esc(s.points[0]))}${fld("Point 2", U.esc(s.points[1]))}
        ${fld("Teacher note (full, teacher-only)", "Four minutes. Share your screen on beat 1 and point to the filled squares of the child's own drawing. Ask what a triangle would look like. Then the board: let each child answer before you talk.", "", "ta")}
        ${fld("🗝️ Key (generated from the lesson, answers only, not editable)", keyLine, "derived", "ro")}
      </div>
      <div style="width:42%" class="stack"><div class="small">Rail preview for step 7 (the real rail, fed this draft)</div>
        <div class="grid2">
          <div><div class="small" style="font-weight:700;margin-bottom:4px">Child sees</div><div class="frame" style="height:300px"><div class="play">${railFrame("child", 7, true)}</div></div></div>
          <div><div class="small" style="font-weight:700;margin-bottom:4px">Teacher sees</div><div class="frame" style="height:300px"><div class="play">${railFrame("teacher", 7, true)}</div></div></div>
        </div>
        <div class="callout">The key shows <b>answers only</b>. The teaching line, the two points and the note live in the teacher notes on the rail. Children never see either (teacher-only by the whoami check).</div>
      </div></div>`;
  } };

  // ── 7 · Checks panel ─────────────────────────────────────────────────────────
  SCREENS.checks = { render() {
    const g = (t, items) => `<div class="card"><h3>${t}</h3>${items.map(([st, a, b, how]) => `<div class="check"><span class="i ${st === "ok" ? "ok" : st === "warn" ? "warn" : "bad"}">${st === "ok" ? "✓" : st === "warn" ? "!" : "✗"}</span><div class="grow">${a}<div class="small">${b}</div></div><span class="chip ghost">${how}</span></div>`).join("")}</div>`;
    return U.lessonHead("checks") + `<div class="row spread" style="margin-bottom:8px"><div class="small">Every check runs on every draft. "auto" is a script; "reviewer" is a ticked checklist item with a note.</div><button class="btn sm mauve">Run checks</button></div>
    <div class="grid3">
      ${g("Shape", [["ok", "Six anchors present", "1, 4, 5, 8, 11, 12", "auto"], ["ok", "At most 5 beats a step", "\"Quiz time\" card not counted: step 4 is 1 + 3, step 11 is 1 + 5", "auto"], ["ok", "Quizzes not adjacent", "steps 4 and 11", "auto"], ["bad", "Step titles 23 or fewer", "step 9: 29", "auto"], ["ok", "Ingredients and variety", "6 sections, 6 puzzles; variety table row filled", "reviewer"]])}
      ${g("Time", [["ok", "55 minutes planned", "50-60; under 50 is a finding", "auto"], ["warn", "Code step (S3 open)", "none in N02 by default; with one: 60", "auto"]])}
      ${g("Pictures", [["ok", "4 onboarding · 5 in lesson · 9 total", "minimums 4 · 4-5 · 9-10", "auto"], ["bad", "Every picture fits its words", "next-time picture shows the Expo", "reviewer"], ["warn", "New art approved", "2 waiting for Suneet's OK", "reviewer"]])}
      ${g("Answers", [["ok", "Code steps have solution blocks", "no code step in N02", "auto"], ["ok", "Every board's answer is data the key reads", "7 of 7", "auto"], ["ok", "Quiz answers derived from right flags", "8 questions", "auto"]])}
      ${g("Teacher", [["bad", "Teaching line on every step", "step 10 missing (K1 check fails a Studio lesson)", "auto"], ["ok", "Two points on every step", "12 of 12", "auto"], ["ok", "Teacher note on every step", "12 of 12", "auto"]])}
      ${g("Carry-forward and boards", [["ok", "Every board tagged", "stateless, writes this lesson, or reads from a lesson in AI02", "auto"], ["ok", "Reused boards read no other lesson", "m8l2-could-it-say, m8l2-make-examples, m8l2-ready-check", "auto"], ["ok", "Summary has a labeled fallback", "practice examples if none", "auto"]])}
      ${g("Words", [["ok", "No em dashes", "0", "auto"], ["ok", "No \"ClassLab\" in child-facing text", "0", "auto"], ["warn", "House words", "step 3 beat 2: \"label\" → \"name\"", "auto"]])}
      ${g("Wiring", [["warn", "Module wiring: K1, K2, K3 merged", "a module blocker, not this lesson's fault: blocks staging for every AI02 lesson", "auto"], ["ok", "Id is new", "ai02-n02-…, not doodle-", "auto"]])}
      ${g("Play (QA stage)", [["warn", "Played as a child and as a teacher", "after the staging PR", "reviewer"], ["warn", "1470×695 and 1194×834; 1920×907 checked", "after the staging PR", "reviewer"]])}
    </div>`;
  } };

  // ── 13 · Live preview ────────────────────────────────────────────────────────
  SCREENS.preview = { render(rest) {
    const size = rest[0] || "1194x834", [w, h] = size.split("x").map(Number);
    const fw = 0.4 * w, fh = 0.4 * h;
    const fr = (view) => `<div><div class="small" style="font-weight:700;margin-bottom:4px">${view === "teacher" ? "Teacher" : "Child"} · ${w}×${h}</div><div class="frame" style="width:${fw}px;height:${fh}px"><div class="fbar">${view === "teacher" ? "signed in as teacher" : "/play session"}</div><div class="play" style="height:calc(100% - 22px)">${railFrame(view)}${boardFrame("start", .62)}</div></div></div>`;
    return `<div class="row spread"><div><h1>Live preview · AI02-N02 step 7</h1><div class="sub">The real player, its templates and the rail, fed this draft. Nothing is saved for any child.</div></div>
      <div class="row"><span class="small">Size:</span>${["1470x695", "1194x834", "1920x907"].map((k) => `<a class="chip ${k === size ? "role" : "ghost"}" href="#/preview/${k}">${k.replace("x", "×")}</a>`).join("")}<span class="chip ghost">Step 7 ▾</span></div></div>
    <div class="row top" style="gap:16px;margin-top:12px;flex-wrap:wrap">${fr("child")}${fr("teacher")}</div>
    <div class="callout" style="margin-top:12px">In the Studio this is the real <code>ProjectWorkspacePage</code> in a preview mode, sized exactly to each window and drawn at real text sizes (never scaled text). Any lesson opens, not a fixed list. The mock draws it at 40%.</div>`;
  } };

  // ── 14 · Picture library ─────────────────────────────────────────────────────
  SCREENS.pictures = { render() {
    return `<div class="row spread"><div><h1>Picture library</h1><div class="sub">Every picture is approved against the exact words of every slide that uses it. Art costs money: the Studio asks before anything is made.</div></div>
      <div class="row"><span class="chip role">AI02-N02</span><span class="chip ghost">All AI02</span><span class="chip ghost">Benchmark art (reuse only)</span></div></div>
    <div class="card hl" style="margin:10px 0"><div class="row spread"><div><b>2 new pictures for AI02-N02</b><div class="small">Unplugged: "Two friends swap their paper drawings and check the names." · Next time: "Test it with new drawings." American children, no text, 16:9 safe zones.</div></div>
      <div class="row"><button class="btn sm">Get a quote</button><button class="btn sm green" disabled>Approve and generate (Suneet)</button></div></div>
      <div class="small" style="margin-top:4px">The quote comes from the art service before anything is spent; the Studio shows it, never guesses it.</div></div>
    ${U.picGrid(L.pictures)}`;
  } };

  // ── 15 · Findings ────────────────────────────────────────────────────────────
  SCREENS.findings = { render() {
    return `<div class="row spread"><div><h1>Findings</h1><div class="sub">From checks, reviewers and QA play. A P1 blocks Build.</div></div><div class="row"><span class="chip role">Open 5</span><span class="chip ghost">Blocked 1</span><span class="chip ghost">Fixed 1</span></div></div>
    <div class="card" style="margin-top:10px"><table><tr><th>Sev</th><th>Lesson</th><th>Stage</th><th>Finding</th><th>From</th><th>State</th><th></th></tr>
      ${S.findings.map((f) => `<tr><td><span class="chip ${f.sev === "P1" ? "bad" : f.sev === "P2" ? "warn" : "ghost"}">${f.sev}</span></td><td><b>${f.lesson}</b></td><td>${f.stage}</td><td>${U.esc(f.text)}</td><td class="small">${f.from}</td><td><span class="chip ${f.state === "fixed" ? "ok" : f.state === "blocked" ? "bad" : "ghost"}">${f.state}</span></td><td><a class="btn sm" href="#/lesson/plan">Open</a></td></tr>`).join("")}</table></div>
    <h2 style="margin-top:14px">Decisions register</h2><div class="card"><table><tr><th>#</th><th>Question</th><th>Answer or default</th><th>State</th></tr>
      ${S.decisions.map((d) => `<tr><td><b>${d[0]}</b></td><td>${d[1]}</td><td class="small">${d[2]}</td><td><span class="chip ${d[3] === "closed" ? "ok" : "warn"}">${d[3] === "closed" ? "closed" : "default, Suneet to confirm"}</span></td></tr>`).join("")}</table></div>`;
  } };

  // ── 16 · Rules ───────────────────────────────────────────────────────────────
  SCREENS.rules = { render() {
    const R = [["Six anchors; at most 5 beats a step (Quiz time card exempt)", "LESSON-RULES.md §2", "Lesson plan", "auto"], ["Ingredients and variety, no fixed order", "§2", "Lesson plan", "auto + reviewer"],
      ["Teach before any puzzle needs it", "Read first, §2", "Learning", "reviewer"], ["Keep the learning slides; never cut them for pacing", "§3", "Learning", "reviewer"],
      ["One step a screen; six layers; answers never on the picture's row", "§4, PLAY-DESIGN-RULES §5b", "Boards", "auto + reviewer"], ["Storyboard each new board; Suneet's OK", "§4", "Boards", "approval"],
      ["Reused board reads no other lesson's work", "BENCHMARK-BRIEF §8", "Boards", "auto"], ["Pictures 4 + 4-5, 9-10 total; each matches its words; ask before art", "§6", "Pictures", "auto + reviewer"],
      ["Key answers only; teaching line, points and note in the rail notes", "§8, A3", "Teacher", "auto (K1)"], ["50-60 minutes, aim for 55", "Suneet 2026-12-03", "Lesson plan", "auto"],
      ["Step titles 23 or fewer; Grade 1 words; no em dashes; no \"ClassLab\" for children", "§7", "every draft", "auto"], ["Concy is the help chat, never the teacher", "§1, §9", "Learning, Story", "reviewer"],
      ["Honest carry-forward; labeled practice fallback", "BENCHMARK-BRIEF §8", "Lesson plan", "auto"], ["Played as a child and a teacher; \"Found this run\"", "§10", "QA", "reviewer"]];
    return `<h1>Rules</h1><div class="sub">Read from <code>docs/LESSON-RULES.md</code> and the Studio docs at the branch head. The Studio never keeps its own copy: a rule changes by a PR to that file.</div>
    <div class="card" style="margin-top:10px"><table><tr><th>Rule</th><th>Source</th><th>Stage</th><th>How it is checked</th></tr>${R.map((r) => `<tr><td>${r[0]}</td><td class="small">${r[1]}</td><td class="small">${r[2]}</td><td><span class="chip ${r[3].startsWith("auto") ? "info" : "ghost"}">${r[3]}</span></td></tr>`).join("")}</table></div>`;
  } };

  // ── 17 · Activity log ────────────────────────────────────────────────────────
  SCREENS.activity = { render() {
    return `<h1>Activity</h1><div class="sub">Every draft, approval, comment, check run and PR, with who did it. AI and MCP actions are labeled as such.</div>
    <div class="card" style="margin-top:10px">${S.activity.map((a) => `<div class="check"><span class="small" style="width:44px">${a[0]}</span><div class="grow"><b>${a[1]}</b> ${U.esc(a[2])}</div></div>`).join("")}</div>`;
  } };
})();
