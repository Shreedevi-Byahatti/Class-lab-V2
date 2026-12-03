/* Lesson Studio D-1 mock, round 2: one lesson (AI02-N02, draft v6) laid out like the Room page: the steps on the
 * left, the chosen step on the right as the child or the teacher sees it. Stages, checks, chat and Claude Code
 * open on demand. Also the board studio and the New / Edit lesson dialogs. */
(function () {
  const S = window.STUDIO, U = window.U, SCREENS = window.SCREENS, L = S.lesson;
  const state = U.lessonState("AI02-N02");
  const WHO = ["Suneet", "Suneet", "Suneet", "Suneet", "A reviewer", "Suneet", "Suneet, board by board", "Suneet", "A reviewer", "Automatic checks", "A reviewer", "A reviewer", "Suneet", "Suneet merges"];
  const boardOf = (s) => L.boards.find((b) => b.id === s.board);
  const shortTitle = (t) => (t.length > 23 ? t.slice(0, 22) + "…" : t);

  // ── drawings of the real player (the real Studio mounts the player itself with the draft) ──
  function boardFrame(st, scale = 1) {
    const opt = (k, id) => { const cls = st === "wrong" && id === "a" ? "wrong" : st === "right" && id === "b" ? "right" : "";
      return `<div class="opt ${cls}" style="width:${92 * scale}px">${U.grid(k, 60 * scale)}<span>${{ a: "A", b: "B", c: "C" }[id]}</span></div>`; };
    const strip = st === "wrong" ? `<span class="bad">Look again: which squares make a round shape?</span>` : st === "right" ? `<span class="ok">Yes! Those are the squares it sees for your circle.</span>` : "Tap one";
    return `<div class="lab"><div class="lbar">💡 How the machine sees</div>
      <div class="lbody"><div style="font-weight:700;font-size:${15 * scale}px">This is the drawing. Which squares does the machine see?</div>
        <div class="look">${U.circle(56 * scale)}</div><div class="row" style="gap:${14 * scale}px">${opt("triangle", "a")}${opt("circle", "b")}${opt("square", "c")}</div></div>
      <div class="strip">${strip}</div></div>`;
  }
  function slideFrame(s) {
    if (s.board === "b4") return boardFrame("start", .9);
    const b = boardOf(s);
    const picM = s.beats.map((x) => /picture: ([\w/-]+)/.exec(x[1])).find(Boolean);
    let body;
    if (b && b.id === "b7") body = `<div style="border:2px dashed var(--lc-opt-line);border-radius:12px;padding:22px 18px;color:var(--lc-subtext);font-weight:600">Waits for the Before-and-after pair template (TR-1)</div>`;
    else if (b) body = `<div style="font-weight:700;font-size:15px">${U.esc(b.name)}</div><div style="color:var(--lc-subtext);font-size:12px">${b.source === "reuse" ? `Benchmark board <code>${b.ref}</code>, reused as it is` : `${U.esc(b.template)}, filled with this lesson's data`}</div>`;
    else if (picM) body = `<img src="${U.pic(picM[1])}" alt="" style="max-width:78%;max-height:150px;border-radius:10px"><div style="font-weight:700;font-size:14px">${U.esc(s.beats[0][1].replace(/\s*\(picture:[^)]*\)/, ""))}</div>`;
    else body = `<div style="font-weight:700;font-size:15px;max-width:86%;line-height:1.4">${U.esc((s.beats.find((x) => x[0] !== "story") || s.beats[0])[1].replace(/\s*\([^)]*\)/g, ""))}</div>`;
    return `<div class="lab"><div class="lbar">${U.KIND[s.tag][0]} · ${U.esc(shortTitle(s.title))}</div><div class="lbody">${body}</div><div class="strip">${s.tag === "checkpoint" ? "Quiz time" : "Continue"}</div></div>`;
  }
  function railFrame(view, s) {
    const i = L.steps.indexOf(s), from = Math.max(0, Math.min(i - 2, L.steps.length - 5));
    const list = L.steps.slice(from, from + 5).map((x) => `<div class="st ${x === s ? "cur" : ""}"><span class="n">${x.n}</span><span>${U.esc(shortTitle(x.title))}</span><span class="d" style="background:${U.KIND[x.tag][1]}"></span></div>`).join("");
    if (view !== "teacher") return `<div class="rail">${list}</div>`;
    const b = boardOf(s);
    const key = s.quiz ? `${s.quiz} answers, from the quiz's right options` : b ? U.esc(b.answer) : "";
    return `<div class="rail"><div class="brief"><b>${s.min} min</b> · ${s.teaches ? U.esc(s.teaches) : `<span style="color:var(--wrong-ink)">No teaching line yet</span>`}<div style="margin-top:4px"><span class="num">1</span>${U.esc(s.points[0])}</div><div><span class="num">2</span>${U.esc(s.points[1])}</div></div>
      ${key ? `<div class="brief key"><b>🗝️ Key</b> · ${key}</div>` : ""}${list}</div>`;
  }
  const frame = (view, s, h = 300) => `<div class="frame" style="height:${h}px"><div class="play">${railFrame(view, s)}${slideFrame(s)}</div></div>`;

  // ── the lesson page ──────────────────────────────────────────────────────────
  function lessonPage(tab, body) {
    return `<div class="page wide">${U.head({ back: ["Teach the Machine", "#/module"], title: U.esc(L.title), sub: `${L.cid} · ${L.steps.length} steps · 55 min · draft v${L.version}`,
        actions: U.btn("✨ Change with AI", "#/lesson/chat") + U.btn("Review boards", "#/board", "primary") })}
      <div class="toolbar">${U.seg([[`Steps · ${L.steps.length}`, "#/lesson", tab === "steps"], [`Pictures · ${L.pictures.length}`, "#/lesson/pictures", tab === "pictures"], ["Checks · 3 to fix", "#/lesson/checks", tab === "checks"], ["History", "#/lesson/history", tab === "history"]])}
        <div class="prog">${U.cap(`${S.stages[state.at]} in review · stage ${state.at + 1} of 14`, "mauve")}${U.bar(state.done, 14)}<a class="lnk small" href="#/lesson/stages">All stages</a></div></div>
      ${body}</div>`;
  }
  function stepsTab(n, view) {
    const s = L.steps.find((x) => x.n === n), b = boardOf(s);
    const steps = L.steps.map((x) => `<a class="steprow${x === s ? " sel" : ""}" href="#/lesson/s/${x.n}${view === "teacher" ? "/teacher" : ""}" title="${U.KIND[x.tag][0]}"><i style="background:${U.KIND[x.tag][1]}"></i><span class="n">${x.n}</span><span class="t">${U.esc(x.title)}</span>${x.titleFail || (x.teaches === "" && !x.summary) ? `<span class="flag" title="Needs a fix">!</span>` : `<span class="min">${x.min} min</span>`}</a>`).join("");
    let under = "";
    if (view !== "teacher") {
      under = b ? `<div style="margin-top:14px">${U.item({ ico: "🧩", href: b.id === "b4" ? "#/board" : null, cap: b.source === "reuse" ? U.cap("Reused as it is", "green") : U.cap(b.status || "draft", { approved: "green", "in review": "mauve", draft: "yellow", waiting: "grey" }[b.status] || "grey"),
          title: U.esc(b.name), meta: [U.esc(b.template), b.reads.startsWith("stateless") ? "Reads nothing saved" : b.reads.startsWith("writes") ? "Saves to this lesson only" : "Reads this lesson's AI"].concat(b.id === "b4" ? [`<span class="lnk">Open in board studio</span>`] : []) })}</div>`
        : `<p class="small" style="margin-top:14px">${s.beats.length} ${s.beats.length === 1 ? "card" : "cards"} on this step. Switch to the teacher view to see the notes.</p>`;
    } else {
      const key = s.quiz ? `${s.quiz} answers, from the quiz's right options` : b ? b.answer : "No key on this step";
      under = `<div class="panel" style="margin-top:14px">
        <div class="field"><div class="label">What this step teaches</div><input class="${s.teaches ? "" : "err"}" value="${U.esc(s.teaches)}" placeholder="One plain line">${s.teaches ? "" : `<div class="small" style="color:var(--ctp-red);margin-top:4px">Missing. The rail shows this line to the teacher.</div>`}</div>
        <div class="grid2" style="gap:10px"><div class="field"><div class="label">Point 1</div><input value="${U.esc(s.points[0])}"></div><div class="field"><div class="label">Point 2</div><input value="${U.esc(s.points[1])}"></div></div>
        <div class="row spread small"><span><b>Key:</b> ${U.esc(key)}</span>${U.cap("From the data, never typed", "green")}</div></div>`;
    }
    return `<div class="split"><div><div class="label">Steps</div><div class="list" style="gap:6px">${steps}</div></div>
      <div style="position:sticky;top:0"><div class="label"><span>Step ${s.n} · ${U.esc(s.title)}</span>${U.seg([["Child", `#/lesson/s/${s.n}`, view !== "teacher"], ["Teacher", `#/lesson/s/${s.n}/teacher`, view === "teacher"]], true)}</div>
        ${frame(view, s)}${under}</div></div>`;
  }
  SCREENS.lesson = { render() { return lessonPage("steps", stepsTab(7, "child")); } };
  SCREENS["lesson/s"] = { render(rest) { return lessonPage("steps", stepsTab(+rest[0] || 7, rest[1] === "teacher" ? "teacher" : "child")); } };
  SCREENS["lesson/teacher"] = { render() { return lessonPage("steps", stepsTab(10, "teacher")); } };

  SCREENS["lesson/pictures"] = { render() {
    return lessonPage("pictures", `<div class="grid3">${L.pictures.map((p) => `<div class="pic"><div class="img${p.file ? "" : " none"}" ${p.file ? `style="background-image:url(${U.pic(p.file)})"` : ""}>${p.file ? "" : "Not made yet"}</div>
      <div class="pb">${p.fit === "new" ? U.cap("New art · needs your OK", "yellow") : p.fit === "no" ? U.cap("Doesn't match its words", "red") : U.cap("Reused", "green")}
        <div class="pt">${U.esc(p.words)}</div><div class="pm">${U.esc(p.where)}${p.note ? ` · ${U.esc(p.note.split(";")[0])}` : ""}</div></div></div>`).join("")}</div>`);
  } };

  SCREENS["lesson/checks"] = { render() {
    const fix = (where, t, d, link, href) => U.item({ href, cap: U.cap(where, "red"), title: t, meta: [d, `<span class="lnk">${link}</span>`] });
    return lessonPage("checks", `<div class="label">3 to fix</div><div class="list">
        ${fix("Step 9", "Title is too long for the rail", "29 characters; the rail shows 23", "Fix with AI", "#/lesson/chat")}
        ${fix("Step 10", "No teaching line", "The rail shows the teacher this line", "Write it", "#/lesson/teacher")}
        ${fix("Summary picture", "The picture shows the Expo, the words don't", "Next time is about new drawings", "Pick another", "#/lesson/pictures")}</div>
      <div class="label" style="margin-top:20px">Waiting on someone else</div><div class="list">
        ${U.item({ cls: "compact", cap: U.cap("Module", "yellow"), title: "K1, K2 and K3 are not merged yet", meta: ["Blocks staging for every AI02 lesson, not only this one"] })}
        ${U.item({ cls: "compact", cap: U.cap("After staging", "grey"), title: "Played as a child and as a teacher, at three window sizes", meta: ["A person ticks these"] })}</div>
      <div class="label" style="margin-top:20px">19 passed</div>
      ${U.item({ cls: "compact", title: "Six anchors, quizzes apart, 55 minutes, every board tagged, reused boards read no other lesson, every answer comes from data, 4 + 5 pictures, no em dashes", meta: [`<span class="lnk">Show all</span>`] })}`);
  } };

  SCREENS["lesson/history"] = { render() {
    return lessonPage("history", `<div class="list">${S.activity.filter((a) => !/N03|module|Curriculum/.test(a[2])).map((a) => U.item({ cls: "compact",
      cap: U.cap(`${a[0]} · ${a[1]}`, /Claude Code/.test(a[1]) ? "mauve" : /AI/.test(a[1]) ? "yellow" : "grey"), title: U.esc(a[2].replace(/^\w/, (c) => c.toUpperCase())),
      meta: /Claude Code/.test(a[1]) ? [`<a class="lnk" href="#/lesson/mcp">See what it did</a>`] : [] })).join("")}</div>`);
  } };

  // ── drawers over the lesson ──────────────────────────────────────────────────
  SCREENS["lesson/stages"] = { render() {
    const p = S.ai02Progress["AI02-N02"];
    const rows = S.stages.map((name, i) => { const st = p[i];
      const mark = st === "done" ? `<span class="s done">✓</span>` : st === "review" || st === "draft" ? `<span class="s now">${i + 1}</span>` : `<span class="s todo"></span>`;
      return `<div class="stage">${mark}<span style="${st === "todo" ? "color:var(--ctp-overlay0)" : "font-weight:600"}">${name}</span>${st === "review" ? U.cap("In review", "mauve") : st === "draft" ? U.cap("Drafting", "yellow") : ""}<span class="who">${WHO[i]}</span></div>`; }).join("");
    return { under: lessonPage("steps", stepsTab(7, "child")), layer: U.drawer("All stages", "The AI drafts. Approving a stage is always a person.", rows, "", "#/lesson") };
  } };
  SCREENS["lesson/chat"] = { render() {
    return { under: lessonPage("steps", stepsTab(9, "child")), layer: U.drawer("Change with AI", "Lesson AI02-N02 · draft v6",
      `<div class="msg me">Step 9's title is too long for the rail.</div>
       <div class="msg ai">Here is a shorter one that keeps the order: think first, then Teach.</div>
       <div class="label" style="margin-top:6px">Step 9 title</div>
       <div class="diff"><div class="del">Guess first, then press Teach</div><div class="add">Think, then Teach</div></div>
       <p class="small" style="line-height:1.5">17 characters. Only Plan and Boards reopen; every other stage stays approved.</p>
       <div class="row" style="justify-content:flex-end">${U.btn("Reject", "#/lesson/s/9", "ghost")}${U.btn("Accept", "#/lesson/s/9", "primary")}</div>`,
      `<div class="composer"><input placeholder="Ask for a change to this lesson…"></div><div class="small" style="margin-top:8px">Uses the AI gate: child safety and cost checks run on every reply.</div>`, "#/lesson/s/9") };
  } };
  SCREENS["lesson/mcp"] = { render() {
    const step = (c, cl, t, d) => U.item({ cls: "compact", cap: U.cap(c, cl), title: `<code style="font-size:13px">${t}</code>`, meta: [d] });
    return { under: SCREENS["lesson/history"].render(), layer: U.drawer("From Claude Code", "Suneet's Claude Code session · today 16:20",
      `<p class="small" style="margin:0 0 12px;line-height:1.5">Claude Code reaches the Studio through its MCP server. It follows the same rules: it can draft and run checks, never approve or merge.</p>
       <div class="list" style="gap:6px">${step("Done", "green", "read_lesson", "AI02-N02, draft v5")}
        ${step("Done", "green", "propose_change", "The last quiz uses the child's own drawings. Saved as draft v6")}
        ${step("3 to fix", "yellow", "run_checks", "None of them from this change")}
        ${step("Refused", "red", "open_build_pr", "A person approves first, and the checks must pass")}</div>`,
      `<div class="row" style="justify-content:flex-end">${U.btn("Reject draft v6", "#/lesson/history", "ghost")}${U.btn("Review draft v6", "#/lesson/history", "primary")}</div>`, "#/lesson/history") };
  } };

  // ── board studio ─────────────────────────────────────────────────────────────
  const SIZES = { 1470: ["100%", "1470 / 695", 1.05], 1194: ["72%", "1194 / 834", .9], 1920: ["100%", "1920 / 907", .82] };
  SCREENS.board = { render(rest) {
    const st = ["wrong", "right"].includes(rest[0]) ? rest[0] : "start", size = SIZES[rest[1]] ? rest[1] : "1470";
    const [w, h, sc] = SIZES[size], s = L.steps.find((x) => x.n === 7);
    const link = (a, b) => `#/board/${a}/${b}`;
    return `<div class="page wide">${U.head({ back: ["Teach your own AI · step 7", "#/lesson"], title: "Which squares?", sub: "ChoiceTiles · reads nothing saved · in review",
        actions: U.btn("Request changes", "#/board") + U.btn("Approve board", "#/lesson", "primary") })}
      <div class="split">
        <div>
          ${U.item({ cls: "compact", cap: U.cap("Your note · 16:42", "mauve"), title: "Make the right grid less obvious.", side: U.cap("Changed", "green") })}
          <div class="panel" style="margin-top:12px">
            <div class="field"><div class="label">Question</div><input value="This is the drawing. Which squares does the machine see?"></div>
            <div class="label">Choices</div>
            <div class="choice">${U.grid("triangle", 28)}A</div><div class="choice on">${U.grid("circle", 28)}B <span class="small" style="margin-left:auto;color:var(--ctp-green)">Right answer</span></div><div class="choice">${U.grid("square", 28)}C</div>
            <div class="field" style="margin-top:12px"><div class="label">If wrong</div><input value="Look again: which squares make a round shape?"></div>
            <div class="field" style="margin-bottom:0"><div class="label">If right</div><input value="Yes! Those are the squares it sees for your circle."></div>
          </div>
          <p class="small" style="margin-top:10px">The teacher's key shows B. It reads it from this data.</p>
        </div>
        <div>
          <div class="label"><span>${U.seg([["Start", link("start", size), st === "start"], ["Wrong", link("wrong", size), st === "wrong"], ["Right", link("right", size), st === "right"]], true)}</span>
            ${U.seg([["Laptop", link(st, 1470), size === "1470"], ["Tablet", link(st, 1194), size === "1194"], ["Big screen", link(st, 1920), size === "1920"]], true)}</div>
          <div class="frame" style="width:${w};aspect-ratio:${h};margin:0 auto"><div class="play">${railFrame("child", s)}${boardFrame(st, sc)}</div></div>
          <p class="small" style="text-align:center;margin-top:10px">The real player and template, fed this draft, as a child sees it at ${size === "1194" ? "1194 × 834" : size === "1920" ? "1920 × 907" : "1470 × 695"}.</p>
        </div></div></div>`;
  } };

  // ── New lesson / Edit lesson ─────────────────────────────────────────────────
  SCREENS.new = { render(rest) {
    if (rest[0] === "edit") {
      const keep = [0, 1, 2, 3, 4, 5, 7, 8];
      const bars = S.stages.map((_, i) => `<i class="${i === 6 ? "re" : keep.includes(i) ? "" : "no"}" title="${S.stages[i]}"></i>`).join("");
      const opt = (t, on) => `<div class="opt-card${on ? " on" : ""}"><span class="dot"></span>${t}</div>`;
      return { under: SCREENS.module.render([]), layer: U.modal("Edit lesson", "AI02-N01 · Meet the guessing machine · approved up to Build",
        `<div class="label">What will you change?</div>${opt("The plan")}${opt("Learning slides")}${opt("One board", true)}${opt("Pictures")}${opt("Teacher notes")}
         <div class="stages-mini">${bars}</div>
         <p class="small" style="line-height:1.5;margin:6px 0 0">Only <b>Boards</b> reopens. Plan, Learning, Story, Pictures and Teacher stay approved. Build, QA and Staging run after it.</p>`,
        U.btn("Cancel", "#/module") + U.btn("Start editing", "#/module", "primary"), "#/module") };
    }
    return { under: SCREENS.module.render([]), layer: U.modal("New lesson", "",
      `${U.seg([["From the curriculum", "#/new", true], ["Blank", "#/new", false]], true)}
       <div class="field" style="margin-top:14px"><div class="label">Module</div><select><option>AI02 · Teach the Machine</option></select></div>
       <div class="field"><div class="label">Lesson</div><select><option>N06 · The sneaky wrong card</option></select></div>
       <div class="panel"><p>It starts at <b>Lesson plan</b>. The AI drafts each stage; you approve it. Its id will be <code>ai02-n06-the-sneaky-wrong-card</code>.</p></div>`,
      U.btn("Cancel", "#/module") + U.btn("Create draft", "#/module", "primary"), "#/module") };
  } };
})();
