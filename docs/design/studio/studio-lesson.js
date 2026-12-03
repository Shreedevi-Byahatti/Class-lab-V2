/* Lesson Studio D-1 mock, round 3: one lesson (AI02-N02, draft v6) as a detail page with tabs, every list a table.
 * Editing one row opens a side panel; actions that change state open a dialog. Also: the board editor with live
 * preview, the lesson's files and JSON, versions and diffs, the AI chat, Claude Code (MCP), new lesson, changing a
 * live lesson, and a file changed outside the Studio. */
(function () {
  const S = window.STUDIO, U = window.U, SCREENS = window.SCREENS, L = S.lesson;
  const P = S.ai02Progress["AI02-N02"];
  const boardOf = (s) => L.boards.find((b) => b.id === s.board);
  const stepId = ["my-own-picture-ai", "a-drawing-and-its-name", "same-kind-same-name", "checkpoint-1", "paper-examples", "make-my-examples", "how-the-machine-sees", "ready-for-teach", "guess-then-teach", "add-two-ask-again", "checkpoint-2", "you-did-it"];
  const short = (t) => (t.length > 23 ? t.slice(0, 22) + "…" : t);
  const notesOk = (s) => !!s.teaches || s.summary;
  const picOf = (s) => { const m = s.beats.map((b) => /picture: ([\w/-]+)/.exec(b[1])).find(Boolean); return m ? m[1] : null; };
  const CRUMB = [["Modules", "#/modules"], ["AI02 Teach the Machine", "#/module"], ["N02 Teach your own AI", "#/lesson"]];

  // ── drawings of the real player (the Studio mounts the real player with the draft) ──
  function boardFrame(st, sc = 1) {
    const opt = (k, id) => { const cls = st === "wrong" && id === "a" ? "wrong" : st === "right" && id === "b" ? "right" : "";
      return `<div class="opt ${cls}" style="width:${84 * sc}px">${U.grid(k, 54 * sc)}<span>${{ a: "A", b: "B", c: "C" }[id]}</span></div>`; };
    const strip = st === "wrong" ? `<span style="color:var(--wrong-ink)">Look again: which squares make a round shape?</span>` : st === "right" ? `<span style="color:var(--right-ink)">Yes! Those are the squares it sees for your circle.</span>` : "Tap one";
    return `<div class="lab"><div class="lbar">💡 How the machine sees</div><div class="lbody"><div style="font-weight:700;font-size:${14 * sc}px">This is the drawing. Which squares does the machine see?</div>
      <div class="look">${U.circle(50 * sc)}</div><div class="row" style="gap:${12 * sc}px">${opt("triangle", "a")}${opt("circle", "b")}${opt("square", "c")}</div></div><div class="strip">${strip}</div></div>`;
  }
  function slideFrame(s) {
    if (s.board === "b4") return boardFrame("start", .85);
    const b = boardOf(s), pic = picOf(s);
    let body;
    if (b && b.id === "b7") body = `<div style="border:2px dashed var(--lc-opt-line);border-radius:10px;padding:16px;color:var(--lc-subtext);font-weight:600">Waits for the Before-and-after pair template (TR-1)</div>`;
    else if (b) body = `<div style="font-weight:700;font-size:14px">${U.esc(b.name)}</div><div style="color:var(--lc-subtext);font-size:11px">${b.source === "reuse" ? `Benchmark board ${b.ref}, reused as it is` : `${U.esc(b.template)}, with this lesson's data`}</div>`;
    else if (pic) body = `<img src="${U.pic(pic)}" alt="" style="max-width:80%;max-height:110px;border-radius:8px"><div style="font-weight:700">${U.esc(s.beats[0][1].replace(/\s*\(picture:[^)]*\)/, ""))}</div>`;
    else body = `<div style="font-weight:700;font-size:14px;max-width:88%;line-height:1.4">${U.esc((s.beats.find((x) => x[0] !== "story") || s.beats[0])[1].replace(/\s*\([^)]*\)/g, ""))}</div>`;
    return `<div class="lab"><div class="lbar">${U.KIND[s.tag][0]} · ${U.esc(short(s.title))}</div><div class="lbody">${body}</div><div class="strip">${s.tag === "checkpoint" ? "Quiz time" : "Continue"}</div></div>`;
  }
  function railFrame(view, s) {
    const i = L.steps.indexOf(s), from = Math.max(0, Math.min(i - 2, L.steps.length - 5));
    const list = L.steps.slice(from, from + 5).map((x) => `<div class="s ${x === s ? "cur" : ""}"><b>${x.n}</b>${U.esc(short(x.title))}</div>`).join("");
    if (view !== "teacher") return `<div class="rail">${list}</div>`;
    const b = boardOf(s), key = s.quiz ? `${s.quiz} answers, from the quiz` : b ? U.esc(b.answer) : "";
    return `<div class="rail"><div class="brief"><b>${s.min} min</b> · ${s.teaches ? U.esc(s.teaches) : `<span style="color:var(--wrong-ink)">No teaching line yet</span>`}</div>${key ? `<div class="brief key">🗝️ ${key}</div>` : ""}${list}</div>`;
  }
  U.frame = (view, s, h = 220) => `<div class="frame" style="height:${h}px"><div class="play">${railFrame(view, s)}${slideFrame(s)}</div></div>`;

  // ── the lesson page shell ────────────────────────────────────────────────────
  function lessonPage(tab, body, banner = "") {
    const stg = S.stageShort.map((n, i) => `<a href="#/lesson/stages" class="${P[i] === "todo" ? "" : P[i]}" title="${S.stages[i]}"><i></i>${n}</a>`).join("");
    return `<div class="page">${U.ph(`Teach your own AI ${U.badge("ai02-n02-teach-your-own-ai", "mono")} ${U.badge("Draft v6", "accent")}`,
        `AI02-N02 · 12 steps · 55 min · last change 16:42 by Suneet · one draft open at a time (you)`,
        U.btn("▶ Preview", "#/lesson/preview") + U.btn("✨ Change with AI", "#/lesson/chat") + U.btn("Review boards", "#/board", "primary"))}
      ${banner}<div class="stages">${stg}</div>
      ${U.tabs([["Overview", "#/lesson", tab === "overview"], ["Steps", "#/lesson/steps", tab === "steps", 12], ["Boards", "#/lesson/boards", tab === "boards", 7], ["Pictures", "#/lesson/pictures", tab === "pictures", 9],
        ["Teacher notes", "#/lesson/teacher", tab === "teacher"], ["Checks", "#/lesson/checks", tab === "checks", 3, true], ["Versions", "#/lesson/versions", tab === "versions", 6], ["Code", "#/lesson/code", tab === "code"]])}${body}</div>`;
  }
  const crumbs = (...more) => CRUMB.concat(more);

  // ── Overview ─────────────────────────────────────────────────────────────────
  function overview(banner = "") {
    const att = [["red", "Check", "Step 9's title is 29 characters; the rail shows 23", "#/lesson/steps/9", "Fix"], ["red", "Check", "Step 10 has no teaching line", "#/lesson/teacher", "Write it"],
      ["red", "Check", "The summary picture shows the Expo; the words don't", "#/lesson/pictures", "Pick another"], ["accent", "Review", "Board \"Which squares?\" is back after your change", "#/board", "Review"],
      ["amber", "Cost", "2 new pictures need your OK before any are made", "#/lesson/pictures", "See quote"]];
    const s7 = L.steps.find((x) => x.n === 7);
    return lessonPage("overview", `<div class="grid-6-4"><div>
        <div class="card"><div class="ch">Needs attention <span class="muted">5</span></div>${att.map(([c, k, t, h, a]) => `<a class="list-row" href="${h}">${U.st(k, c)}<div class="grow ink" style="font-weight:500">${t}</div><span class="btn sm">${a}</span></a>`).join("")}</div>
        <div class="card" style="margin-top:16px"><div class="ch">Lesson</div><div class="cb"><table class="kv">
          <tr><td>Curriculum row</td><td><span class="mono">AI02-N02</span> · Teach your own AI</td></tr>
          <tr><td>Lesson id</td><td><span class="mono">ai02-n02-teach-your-own-ai</span><div class="faint">Locks when it reaches staging: children's progress is saved under it</div></td></tr>
          <tr><td>Learning question</td><td>${U.esc(L.question)}</td></tr><tr><td>The child ends with</td><td>${U.esc(L.show)}</td></tr>
          <tr><td>Skills</td><td>S01, S03 new · S13 practiced</td></tr><tr><td>Minutes</td><td>55 <span class="faint">(target 50-60)</span></td></tr>
          <tr><td>Code step</td><td>None <span class="faint">(S3 default; 60 min with a short one)</span></td></tr>
          <tr><td>Uses earlier lessons</td><td>Nothing</td></tr><tr><td>Hands on</td><td>Picture AI v1, to N03, N04 and N05 ${U.st("needs K2", "amber")}</td></tr>
          <tr><td>Where it is</td><td>Draft v6 · not on staging · not live</td></tr></table></div></div></div>
      <div><div class="card"><div class="ch">Preview · step 7 ${U.seg([["Child", "#/lesson", true], ["Teacher", "#/lesson/steps/7/teacher", false]])}</div><div class="cb">${U.frame("child", s7, 210)}
          <div class="row" style="margin-top:10px;justify-content:space-between"><a class="lnk" href="#/lesson/preview" style="color:var(--accent);font-weight:600">Open full preview</a><span class="faint">Playing the whole draft needs draft preview (P1)</span></div></div></div>
        <div class="card" style="margin-top:16px"><div class="ch">Recent activity <a href="#/lesson/versions" style="color:var(--accent);font-weight:600">All</a></div>${S.activity.slice(0, 4).map((a) => `<div class="list-row"><span class="faint" style="width:40px">${a[0]}</span><div class="grow"><span class="ink">${U.esc(a[1].replace(/ \(.*\)/, ""))}</span> <span class="muted">${U.esc(a[2])}</span></div></div>`).join("")}</div></div></div>`, banner);
  }
  SCREENS.lesson = { nav: "modules", crumbs: CRUMB, render() { return overview(); } };
  SCREENS["lesson/conflict"] = { nav: "modules", crumbs: CRUMB, render() {
    return overview(`<div class="banner blue">ⓘ The lesson file changed on the <code>staging</code> branch after draft v6 began: commit <code>4f2a9c1</code> "fix a typo in step 3", made outside the Studio. Nothing is lost: compare it, then bring it into the draft.<a href="#/lesson/versions/v6">Compare and bring in</a></div>`);
  } };

  // ── Steps ────────────────────────────────────────────────────────────────────
  function stepsTable(sel) {
    return `<div class="toolbar">${U.btn("+ Add step")}${U.btn("Reorder")}${U.seg([["All 12", "#/lesson/steps", true], ["Learn 4", "#/lesson/steps", false], ["Puzzle 3", "#/lesson/steps", false], ["Quiz 2", "#/lesson/steps", false]])}
        <div class="right"><span class="muted">55 min · six anchors ${U.st("present", "green")}</span></div></div>
      ${U.table([["#", "num"], ["Step"], ["Kind"], ["Min", "num"], ["Beats", "num"], ["Board"], ["Picture", "hide-md"], ["Notes"], ["Issues"]], L.steps.map((s) => { const b = boardOf(s), pic = picOf(s);
        return { href: `#/lesson/steps/${s.n}`, cls: sel === s.n ? "sel" : "", cells: [s.n, `<div class="title">${U.esc(s.title)}</div><div class="sub mono">${stepId[s.n - 1]}${s.anchor ? ` · ${s.anchor}` : ""}</div>`, U.kind(s.tag), s.min,
          s.quiz ? `1 + ${s.quiz}` : s.beats.length, b ? `<span class="cut" style="display:inline-block;max-width:150px">${U.esc(b.name)}</span>` : `<span class="faint">None</span>`,
          pic ? `<div class="thumb" style="width:48px;height:30px;background-image:url(${U.pic(pic)})"></div>` : `<span class="faint">None</span>`,
          notesOk(s) ? U.st("Done", "green") : U.st("Line missing", "red"), s.titleFail ? `<span class="bad">Title ${s.title.length}/23</span>` : !notesOk(s) ? `<span class="bad">No teaching line</span>` : ""] }; }))}`;
  }
  SCREENS["lesson/steps"] = { nav: "modules", crumbs: crumbs(["Steps"]), render(rest) {
    const n = +rest[0];
    if (!n) return lessonPage("steps", stepsTable());
    const s = L.steps.find((x) => x.n === n) || L.steps[6], b = boardOf(s), view = rest[1] === "teacher" ? "teacher" : "child", over = s.title.length > 23;
    const body = `<div class="field"><label>Title <span class="${over ? "bad" : "faint"}" style="float:right">${s.title.length}/23</span></label><input class="${over ? "err" : ""}" value="${U.esc(over ? "Think, then Teach" : s.title)}">${over ? `<div class="hint">Was "${U.esc(s.title)}" (29). Shortened here; save to keep it.</div>` : ""}</div>
      <div class="grid2" style="gap:10px"><div class="field"><label>Kind</label><select><option>${U.KIND[s.tag][0]}</option></select></div><div class="field"><label>Minutes</label><input value="${s.min}"></div></div>
      <span class="flabel">Beats <span class="faint" style="font-weight:500">${s.beats.length} of 5</span></span>${s.beats.map((x) => `<div class="beat"><span class="k">${x[0]}</span><span class="grow">${U.esc(x[1])}</span><span class="faint">⋮</span></div>`).join("")}
      ${s.beats.length < 5 ? `<div class="beat" style="border-style:dashed;color:var(--sub)">+ Add a beat</div>` : ""}
      <span class="flabel" style="margin-top:12px">Board</span>${b ? `<div class="beat"><span class="k">${b.source === "reuse" ? "reused" : "new"}</span><span class="grow">${U.esc(b.name)} <span class="faint">· ${U.esc(b.template)}</span></span>${b.id === "b4" ? `<a href="#/board" style="color:var(--accent);font-weight:600">Open editor</a>` : ""}</div>` : `<div class="faint">No board on this step</div>`}
      <span class="flabel" style="margin-top:12px">Preview ${U.seg([["Child", `#/lesson/steps/${n}`, view === "child"], ["Teacher", `#/lesson/steps/${n}/teacher`, view === "teacher"]])}</span>${U.frame(view, s, 200)}
      <span class="flabel" style="margin-top:12px">Teacher notes</span><div class="field"><input class="${notesOk(s) ? "" : "err"}" value="${U.esc(s.teaches)}" placeholder="What this step teaches, in one line">${notesOk(s) ? "" : `<div class="hint bad">Missing. The rail shows this line to the teacher.</div>`}</div>
      <div class="field"><input value="${U.esc(s.points[0])}"></div><div class="field"><input value="${U.esc(s.points[1])}"></div>`;
    return { under: lessonPage("steps", stepsTable(n)), crumbs: crumbs(["Steps", "#/lesson/steps"], [`Step ${n}`]),
      layer: U.panel(`Step ${n} · ${U.esc(s.title)}`, `${U.KIND[s.tag][0]}${s.anchor ? ` · anchor: ${s.anchor}` : ""} · id <span class="mono">${stepId[n - 1]}</span> (kept when the title changes)`, body,
        `<span class="btn danger sm" style="margin-right:auto">Delete step</span><span class="note" style="margin-right:8px">Saving reopens Learning</span>${U.btn("Cancel", "#/lesson/steps")}${U.btn("Save to draft", "#/lesson/steps", "primary")}`, "#/lesson/steps", 600) };
  } };

  // ── Boards, board editor ─────────────────────────────────────────────────────
  SCREENS["lesson/boards"] = { nav: "modules", crumbs: crumbs(["Boards"]), render() {
    const stc = { approved: "green", "in review": "accent", draft: "amber", waiting: "" };
    return lessonPage("boards", `${U.table([["Step", "num"], ["Board"], ["Template"], ["Source"], ["Reads saved work"], ["Answer the key shows", "wrap"], ["Status"]], L.boards.map((b) => ({ href: b.id === "b4" ? "#/board" : "",
        cells: [b.step, `<span class="ink">${U.esc(b.name)}</span>${b.ref ? `<div class="sub mono">${b.ref}</div>` : ""}`, U.esc(b.template.replace(" (requested, TR-1)", "")) + (b.id === "b7" ? ` ${U.badge("TR-1", "amber")}` : ""),
          b.source === "reuse" ? "Benchmark, as it is" : "New", b.reads.startsWith("stateless") ? `<span class="muted">Nothing</span>` : b.reads.startsWith("writes") ? "Saves to this lesson only" : "This lesson's AI",
          U.esc(b.answer), b.source === "reuse" ? U.st("Reused", "green") : U.st(b.status === "waiting" ? "Waits for TR-1" : b.status[0].toUpperCase() + b.status.slice(1), stc[b.status])] })))}
      <div class="card" style="margin-top:16px"><div class="ch">Benchmark boards considered and refused</div>${L.refused.map((r) => `<div class="list-row"><span class="mono">${r.ref}</span><div class="grow muted">${U.esc(r.why)}</div></div>`).join("")}</div>`);
  } };
  const SIZES = { 1470: ["100%", "1470 / 695", 1, "Laptop 1470 × 695"], 1194: ["70%", "1194 / 834", .85, "Tablet 1194 × 834"], 1920: ["100%", "1920 / 907", .8, "Big screen 1920 × 907"] };
  SCREENS.board = { nav: "modules", crumbs: crumbs(["Boards", "#/lesson/boards"], ["Which squares?"]), render(rest) {
    const st = ["wrong", "right"].includes(rest[0]) ? rest[0] : "start", size = SIZES[rest[1]] ? rest[1] : "1470", [w, ar, sc, label] = SIZES[size];
    const s7 = L.steps.find((x) => x.n === 7), ln = (a, b) => `#/board/${a}/${b}`;
    return `<div class="page">${U.ph(`Which squares? ${U.badge("ChoiceTiles")} ${U.st("In review", "accent")}`, "AI02-N02 step 7 · reads nothing saved · the teacher's key reads its answer from this data",
        U.btn("Request changes") + U.btn("Approve board", "#/lesson/boards", "primary"))}
      <div style="display:grid;grid-template-columns:minmax(300px,2fr) 3fr;gap:16px;align-items:start"><div>
        <div class="card"><div class="ch">Board data</div><div class="cb">
          <div class="field"><label>Question</label><input value="This is the drawing. Which squares does the machine see?"></div>
          <span class="flabel">Choices</span>${[["triangle", "A", false], ["circle", "B", true], ["square", "C", false]].map(([k, l, r]) => `<div class="radio ${r ? "on" : ""}" style="align-items:center"><i></i>${U.grid(k, 26)}<b>${l}</b><span class="${r ? "ok" : "faint"}" style="margin-left:auto">${r ? "Right answer" : "Wrong"}</span></div>`).join("")}
          <div class="field" style="margin-top:10px"><label>If wrong</label><input value="Look again: which squares make a round shape?"></div>
          <div class="field" style="margin-bottom:0"><label>If right</label><input value="Yes! Those are the squares it sees for your circle."></div></div></div>
        <div class="card" style="margin-top:16px"><div class="ch">Comments</div><div class="list-row"><b class="ink">Suneet</b><div class="grow">Make the right grid less obvious.</div><span class="faint">16:42</span></div><div class="list-row"><b class="ink">Studio AI</b><div class="grow">Moved two filled squares so B is not a perfect ring. ${U.st("Changed", "green")}</div><span class="faint">16:50</span></div></div></div>
      <div class="card"><div class="ch">Live preview ${U.seg([["Start", ln("start", size), st === "start"], ["Wrong", ln("wrong", size), st === "wrong"], ["Right", ln("right", size), st === "right"]])}
          ${U.seg([["Laptop", ln(st, 1470), size === "1470"], ["Tablet", ln(st, 1194), size === "1194"], ["Big", ln(st, 1920), size === "1920"]])}</div>
        <div class="cb"><div class="frame" style="width:${w};aspect-ratio:${ar};margin:0 auto"><div class="play">${railFrame("child", s7)}${boardFrame(st, sc)}</div></div>
          <p class="note" style="text-align:center;margin:10px 0 0">The real player and template with this draft, as a child sees it on a ${label}.</p></div></div></div></div>`;
  } };

  // ── Pictures, teacher notes, checks ──────────────────────────────────────────
  SCREENS["lesson/pictures"] = { nav: "modules", crumbs: crumbs(["Pictures"]), render() {
    return lessonPage("pictures", `<div class="toolbar"><span class="muted">4 onboarding · 5 in the lesson · 9 in all ${U.st("meets the rule", "green")}</span><div class="right">${U.btn("Upload")}${U.btn("Generate new (quote first)")}</div></div>
      ${U.table([[""], ["Where"], ["Words on screen", "wrap"], ["Source"], ["Matches the words"], ["Status"], [""]], L.pictures.map((p) => ({ cells: [p.file ? `<div class="thumb" style="background-image:url(${U.pic(p.file)})"></div>` : `<div class="thumb none"></div>`,
        U.esc(p.where), U.esc(p.words), p.file ? `<span class="mono" style="font-size:11px">${p.file}</span>` : "New art",
        p.fit === "no" ? `<span class="bad">No: it shows the Expo</span>` : p.fit === "new" ? `<span class="faint">Not made yet</span>` : U.st("Yes", "green"),
        p.fit === "new" ? U.st("Needs your cost OK", "amber") : p.fit === "no" ? U.st("Replace", "red") : U.st("Reused", "green"),
        p.fit === "new" ? U.btn("See quote", "", "sm") : p.fit === "no" ? U.btn("Pick another", "", "sm") : U.btn("Replace", "", "sm")] })))}`);
  } };
  SCREENS["lesson/teacher"] = { nav: "modules", crumbs: crumbs(["Teacher notes"]), render() {
    return lessonPage("teacher", `<div class="toolbar">${U.btn("Draft the missing line with AI")}<span class="muted">Click a cell to edit. The key is built from each step's answers, never typed.</span><div class="right"><span class="btn off" title="1 line missing">Approve teacher notes</span></div></div>
      ${U.table([["#", "num"], ["Step"], ["What it teaches (the rail's line)", "wrap"], ["Point 1", "wrap hide-md"], ["Point 2", "wrap hide-md"], ["Key, from the data", "wrap"]], L.steps.map((s) => { const b = boardOf(s);
        return { href: `#/lesson/steps/${s.n}/teacher`, cells: [s.n, `<span class="ink">${U.esc(short(s.title))}</span>`, s.teaches ? U.esc(s.teaches) : s.summary ? `<span class="faint">Not needed on the summary</span>` : `<span class="bad">Missing</span>`,
          U.esc(s.points[0]), U.esc(s.points[1]), s.quiz ? `${s.quiz} answers from the quiz` : b ? U.esc(b.answer) : `<span class="faint">No key: no right answer</span>`] }; }))}`);
  } };
  const CHECKS = {
    fail: [["Step titles 23 characters or fewer", "Step 9 is 29", "Step 9", "Check", "Fix", "#/lesson/steps/9"], ["A teaching line on every step", "Step 10 has none", "Step 10", "Check", "Write it", "#/lesson/teacher"], ["Every picture matches its words", "The summary picture shows the Expo", "Summary", "Person", "Pick another", "#/lesson/pictures"]],
    person: [["Played as a child and as a teacher", "On the staging app, after the build PR", "Whole lesson", "Person"], ["Looks right at 1470, 1194 and 1920", "On the staging app", "Whole lesson", "Person"]],
    module: [["K1, K2 and K3 merged", "Blocks staging for every AI02 lesson, not only this one", "Module", "Check"]],
    pass: ["Six anchors present", "Quizzes not next to each other", "50-60 minutes (55)", "At most 5 beats a step", "Ingredients and variety", "Code step choice recorded", "4 onboarding pictures", "4-5 pictures in the lesson", "Every board tagged",
      "Reused boards read no other lesson", "Board answers are data", "Quiz answers come from the right options", "Two points on every step", "A teacher note on every step", "No em dashes", "No \"ClassLab\" in children's words", "Id is new, not doodle-", "Summary has a labeled fallback", "Carry-forward links point inside AI02"],
  };
  SCREENS["lesson/checks"] = { nav: "modules", crumbs: crumbs(["Checks"]), render(rest) {
    const f = rest[0] || "open";
    const row = (r, c, label) => ({ href: r[5] || "", cells: [U.st(label, c), `<span class="ink">${r[0]}</span>`, U.esc(r[1]), r[2], r[3], r[5] ? U.btn(r[4], r[5], "sm") : ""] });
    let rows = [];
    if (f !== "passed") rows = rows.concat([{ group: "Failing · 3" }], CHECKS.fail.map((r) => row(r, "red", "Failing")), [{ group: "Needs a person · 2" }], CHECKS.person.map((r) => row(r, "amber", "To do")), [{ group: "Blocked by the module · 1" }], CHECKS.module.map((r) => row(r, "red", "Blocked")));
    if (f !== "open") rows = rows.concat([{ group: `Passed · ${CHECKS.pass.length}` }], CHECKS.pass.map((p) => ({ cells: [U.st("Passed", "green"), p, "", "", "Check", ""] })));
    return lessonPage("checks", `<div class="toolbar">${U.seg([["Not passing 6", "#/lesson/checks", f === "open"], [`Passed ${CHECKS.pass.length}`, "#/lesson/checks/passed", f === "passed"], ["All", "#/lesson/checks/all", f === "all"]])}
        <div class="right"><span class="muted">Ran on draft v6 at 16:42</span>${U.btn("Run checks")}</div></div>
      ${U.table([["Result"], ["Check"], ["Detail", "wrap"], ["Where"], ["By"], [""]], rows)}
      <p class="note" style="margin-top:10px">The same checks run in CI as <code>pnpm validate:lessons</code> on the build PR, so a lesson cannot pass here and fail there.</p>`);
  } };

  // ── Versions, diff, code ─────────────────────────────────────────────────────
  const V = [["v6", "Today 16:20", "Claude Code", "MCP, your session", "Checkpoint 2, question 4 rewritten in Grade 1 words", "Draft, in review"],
    ["v5", "Today 15:58", "Studio AI", "Draft", "Teacher notes drafted for steps 1-12", "Replaced by v6"], ["v4", "Today 15:40", "Suneet", "Editor", "Story approved: 4 onboarding pictures", "Replaced"],
    ["v3", "Today 15:12", "Suneet", "Editor", "Board \"Name them all\" storyboard approved", "Replaced"], ["v2", "Today 14:48", "Studio AI", "Draft", "Learning beats for all 12 steps", "Replaced"], ["v1", "Today 14:31", "Studio AI", "Draft", "Lesson plan from curriculum row AI02-N02", "Replaced"]];
  SCREENS["lesson/versions"] = { nav: "modules", crumbs: crumbs(["Versions"]), render(rest) {
    if (rest[0] === "v6") return { under: diffPage(), crumbs: crumbs(["Versions", "#/lesson/versions"], ["v6 compared with v5"]), layer: "" };
    return lessonPage("versions", `<div class="toolbar"><span class="muted">Every save is a version. Restoring one makes a new draft; it never rewrites history.</span></div>
      ${U.table([["Version"], ["When"], ["By"], ["How"], ["What changed", "wrap"], ["State"], [""]], V.map((v, i) => ({ href: i === 0 ? "#/lesson/versions/v6" : "",
        cells: [`<span class="ink mono">${v[0]}</span>`, v[1], `<span class="ink">${v[2]}</span>`, U.badge(v[3], v[2] === "Claude Code" ? "accent" : ""), U.esc(v[4]), i === 0 ? U.st(v[5], "accent") : `<span class="faint">${v[5]}</span>`,
          i === 0 ? U.btn("Compare", "#/lesson/versions/v6", "sm") + " " + U.btn("Session", "#/lesson/mcp", "sm") : U.btn("Restore", "", "sm")] })))}`);
  } };
  const code = (lines) => `<div class="code">${lines.map(([t, l], i) => `<div class="ln ${t}"><span>${t === "add" ? "+" : t === "del" ? "-" : i + 1}</span><span>${l}</span></div>`).join("")}</div>`;
  const j = (k, v, end = ",") => `  <span class="k">"${k}"</span>: ${typeof v === "string" ? `<span class="s">"${U.esc(v)}"</span>` : `<span class="v">${v}</span>`}${end}`;
  function diffPage() {
    const lines = [["", '        {'], ["", '          <span class="k">"type"</span>: <span class="s">"question"</span>,'], ["", '          <span class="k">"concept"</span>: <span class="s">"learning-from-examples"</span>,'],
      ["del", '          <span class="k">"caption"</span>: <span class="s">"You expect circle and it says triangle. What is the best next step?"</span>,'],
      ["add", '          <span class="k">"caption"</span>: <span class="s">"I guessed circle. My AI said triangle. What do I do?"</span>,'],
      ["", '          <span class="k">"options"</span>: ['], ["del", '            { <span class="k">"label"</span>: <span class="s">"Verify the examples"</span>, <span class="k">"correct"</span>: <span class="v">true</span>,'],
      ["add", '            { <span class="k">"label"</span>: <span class="s">"Check my examples"</span>, <span class="k">"correct"</span>: <span class="v">true</span>,'],
      ["", '              <span class="k">"feedback"</span>: <span class="s">"Yes. Look at every name, then Teach again."</span> },'], ["", '            { <span class="k">"label"</span>: <span class="s">"Give up"</span>, <span class="k">"feedback"</span>: <span class="s">"Not yet! Check your examples first."</span> },']];
    return `<div class="page">${U.ph(`Draft v6 compared with v5 ${U.badge("Claude Code", "accent")}`, "AI02-N02 · step 11 Checkpoint 2 · 2 lines changed · checks: no new failures",
        U.btn("Open the session", "#/lesson/mcp") + U.btn("Reject v6", "#/lesson/versions") + U.btn("Accept v6", "#/lesson", "primary"))}
      <div class="grid-6-4"><div class="card"><div class="ch"><span class="mono">ai02-n02-teach-your-own-ai.json</span><span class="muted">tasks[10].theory.beats[4]</span></div><div class="cb">${code(lines)}</div></div>
        <div class="card"><div class="ch">In plain words</div><div class="cb note">Question 4 of Checkpoint 2 now reads "I guessed circle. My AI said triangle. What do I do?" and the right answer reads "Check my examples". Grade 1 words; same right answer; same feedback.<br><br>Accepting keeps every stage approved except Learning, which reopens for step 11 only.</div></div></div></div>`;
  }
  const FILES = [["client/src/data/projects/ai02-n02-teach-your-own-ai.json", "The lesson. Written by Build from the draft", "new"], ["client/src/data/projects/index.json", "+1 line: the lesson id", "edit"],
    ["client/src/data/modules/ai02-teach-the-machine.json", "+1 entry: the lesson in the module", "edit"], ["client/public/tiny/ai02/n02/*.webp", "2 new pictures, after your OK; 7 reused by path", "new"],
    ["Onboarding slides", "From the lesson file once K3 lands. Today they are a TypeScript file wired by id in onboarding.ts:416-423, which the Studio cannot write safely", "block"]];
  function codeTab(edit) {
    const lines = [["", "{"], ["", j("id", "ai02-n02-teach-your-own-ai")], ["", j("title", "Teach your own AI")], ["", j("subtitle", "Make examples for your own picture AI, check every name, and press Teach.")],
      ["", j("ageBand", "1-2")], ["", j("estimatedMinutes", 55)], ["", j("stage", "doodle")], ["", j("sidebarMode", "stepFocus")], ["", j("focusMode", true)], ["", j("strictOrder", true)], ["", j("quizLook", "play")],
      ["", j("railTeacherBrief", true)], ["", '  <span class="k">"tasks"</span>: ['], ["", "    {"], ["", "  " + j("id", "my-own-picture-ai")], ["", "  " + j("title", "My own picture AI")], ["", "  " + j("stepType", "intro")],
      ["", "  " + j("estimatedMinutes", 4)], ["", '    <span class="k">"teacherPoints"</span>: [<span class="s">"Ask: what did the guessing machine learn from?"</span>, <span class="s">"Read today\'s question out loud together."</span>],'],
      ["", '    <span class="k">"teacherKey"</span>: { <span class="k">"teaches"</span>: <span class="s">"Today the child makes a picture AI of their own."</span> },'], ["", '    <span class="k">"theory"</span>: { <span class="k">"beats"</span>: [ <span class="faint">3 beats</span> ] }'], ["", "    },"],
      ["", "    },"]];
    if (edit) lines.push(["", '    <span class="faint">… steps 2 to 8</span>'], ["", "    {"], ["", "  " + j("id", "guess-then-teach")],
      ["del", "  " + j("title", "Guess first, then press Teach") + '  <span style="color:var(--red)">◀ 29 characters, max 23</span>'], ["", "  " + j("stepType", "practice")], ["", "  " + j("stageType", "doodle")]);
    else lines.push(["", '    <span class="faint">… 11 more steps</span>']);
    return lessonPage("code", `${edit ? `<div class="banner red">✎ Editing the JSON directly. It saves as draft v7 and runs the same checks. 1 problem: <code>tasks[8].title</code> is 29 characters; the rail shows 23.<a href="#/lesson/code">Discard</a></div>` : ""}
      <div style="display:grid;grid-template-columns:minmax(260px,1fr) 2fr;gap:16px;align-items:start">
        <div class="card files"><div class="ch">What Build writes</div>${FILES.map((f, i) => `<div class="list-row ${i === 0 ? "on" : ""}"><div class="grow"><div class="mono" style="font-size:11px;color:var(--ink);word-break:break-all">${f[0]}</div><div class="faint">${f[1]}</div></div>${f[2] === "block" ? U.st("K3", "red") : U.badge(f[2] === "new" ? "New" : "Edit", f[2] === "new" ? "green" : "")}</div>`).join("")}
          <div class="cb note">Nobody edits these files in GitHub while a draft is open. If someone does, the Studio notices and offers to bring the change in.</div></div>
        <div class="card"><div class="ch">${U.seg([["Draft v6", "#/lesson/code", true], ["On staging: none", "#/lesson/code", false], ["Live: none", "#/lesson/code", false]])}
            <span class="row">${U.btn("Copy", "", "sm")}${U.btn("Download", "", "sm")}<span class="btn sm off" title="No pull request yet">Open in GitHub</span>${edit ? U.btn("Save as v7", "", "sm primary off") : U.btn("Edit JSON", "#/lesson/code/edit", "sm")}</span></div>
          <div class="cb">${code(lines)}</div></div></div>`);
  }
  SCREENS["lesson/code"] = { nav: "modules", crumbs: crumbs(["Code"]), render(rest) { return codeTab(rest[0] === "edit"); } };

  // ── Panels over the lesson: stages, preview, chat, Claude Code ───────────────
  SCREENS["lesson/stages"] = { nav: "modules", crumbs: crumbs(["Stages"]), render() {
    const WHO = ["Suneet", "Suneet", "Suneet", "Suneet", "A reviewer", "Suneet", "Suneet, board by board", "Suneet", "A reviewer", "Automatic checks", "A reviewer", "A reviewer", "Suneet", "Suneet merges"];
    const DRAFT = ["Import", "Studio AI", "Studio AI", "Studio AI", "Studio AI", "Studio AI", "Studio AI", "Studio AI", "Studio AI", "The Studio", "People play it", "Outside reviewer", "Build PR", "Build PR"];
    return { under: overview(), layer: U.panel("Stages", "The AI drafts. People approve. Build, the checks and the PRs are code, not AI.",
      U.table([["Stage"], ["Drafted by"], ["Approved by"], ["State"]], S.stages.map((n, i) => ({ cells: [`<span class="ink">${i + 1}. ${n}</span>`, DRAFT[i], WHO[i], { done: U.st("Approved", "green"), review: U.st("In review", "accent"), draft: U.st("Drafting", "amber"), todo: `<span class="faint">Not yet</span>` }[P[i]]] }))), "", "#/lesson", 620) };
  } };
  SCREENS["lesson/preview"] = { nav: "modules", crumbs: crumbs(["Preview"]), render() {
    const s7 = L.steps.find((x) => x.n === 7);
    return { under: overview(), layer: U.panel("Preview", "Step 7 · the real player with draft v6",
      `<div class="toolbar">${U.seg([["Child", "#/lesson/preview", true], ["Teacher", "#/lesson/steps/7/teacher", false]])}${U.seg([["Laptop", "#/lesson/preview", true], ["Tablet", "#/board/start/1194", false], ["Big", "#/board/start/1920", false]])}<span class="filter">Step 7 ▾</span></div>
       ${U.frame("child", s7, 330)}
       <div class="banner blue" style="margin-top:14px">ⓘ To play the whole draft end to end, the player has to load a lesson that is not in the build. Today lessons are compiled in (<code>TopNav.tsx:54</code>), so this needs "draft preview" (P1), staging only. Until then: one step at a time here, or a Vercel preview of the build PR.</div>`, "", "#/lesson", 760) };
  } };
  SCREENS["lesson/chat"] = { nav: "modules", crumbs: crumbs(["Change with AI"]), render() {
    return { under: lessonPage("steps", stepsTable(9)), layer: U.panel("Change with AI", "Draft v6 · the change becomes v7 only if you accept it",
      `<div class="chat"><div class="msg me">Step 9's title is too long for the rail.</div><div class="msg ai">Here is a shorter one that keeps the order: think first, then Teach.</div></div>
       <span class="flabel">Proposed change · step 9 title</span>${code([["del", '<span class="s">"Guess first, then press Teach"</span>'], ["add", '<span class="s">"Think, then Teach"</span>']])}
       <p class="note">17 characters. Reopens Plan and Boards; every other stage stays approved. Checks after the change: 2 failing (was 3).</p>
       <div class="row" style="justify-content:flex-end">${U.btn("Reject", "#/lesson/steps")}${U.btn("Accept as v7", "#/lesson/steps", "primary")}</div>`,
      `<div class="filter" style="flex:1"><input style="width:100%" placeholder="Ask for a change to this lesson"></div>${U.btn("Send", "", "primary")}`, "#/lesson/steps", 520) };
  } };
  SCREENS["lesson/mcp"] = { nav: "modules", crumbs: crumbs(["Versions", "#/lesson/versions"], ["Claude Code session"]), render() {
    const R = [["read_lesson", "ai02-n02-teach-your-own-ai, v5", U.st("Done", "green")], ["propose_change", "Checkpoint 2, question 4 rewritten. Saved as draft v6", U.st("Done", "green")],
      ["run_checks", "3 failing, none from this change", U.st("Done", "green")], ["open_build_pr", "A person approves first, and the checks must pass", U.st("Refused", "red")]];
    return { under: SCREENS["lesson/versions"].render([]), layer: U.panel("Claude Code session", "Suneet's Claude Code, through the Studio's MCP server · today 16:20",
      `<p class="note" style="margin-top:0">Claude Code works on a lesson with the same rules as the Studio: it can read, propose and run checks. It cannot approve, build or merge. Its changes arrive as a draft version for a person to accept.</p>
       ${U.table([["Tool"], ["What happened", "wrap"], ["Result"]], R.map((r) => ({ cells: [`<span class="mono ink">${r[0]}</span>`, r[1], r[2]] })))}
       <p class="note">Tools offered: list_modules, list_lessons, read_lesson, propose_change, run_checks, preview_link. Not offered: approve, build, merge, delete.</p>`,
      `${U.btn("Compare v6", "#/lesson/versions/v6")}${U.btn("Accept v6", "#/lesson", "primary")}`, "#/lesson/versions", 600) };
  } };

  // ── New lesson, change a live lesson, a blocked lesson ───────────────────────
  SCREENS.new = { nav: "modules", crumbs: [["Modules", "#/modules"], ["AI02 Teach the Machine", "#/module"], ["New lesson"]], render() {
    const r = (on, t, d) => `<div class="radio ${on ? "on" : ""}"><i></i><div><b>${t}</b><div class="muted">${d}</div></div></div>`;
    return { under: SCREENS.module.render([]), layer: U.dialog("New lesson", "",
      `${r(true, "From a curriculum row", "The plan is drafted from the row's skills and evidence")}${r(false, "Copy an existing lesson", "Its steps and boards, with a new id; pictures are linked, not copied")}${r(false, "Blank", "Start with the six anchors and nothing else")}
       <div class="grid2" style="gap:10px;margin-top:12px"><div class="field"><label>Module</label><select><option>AI02 · Teach the Machine</option></select></div><div class="field"><label>Curriculum row</label><select><option>AI02-N06 · The sneaky wrong card</option></select></div></div>
       <div class="field"><label>Lesson id</label><input value="ai02-n06-the-sneaky-wrong-card"><div class="hint">Can change until the lesson reaches staging; locked after that, because children's progress is saved under it.</div></div>`,
      U.btn("Cancel", "#/module") + U.btn("Create draft", "#/module", "primary"), "#/module") };
  } };
  SCREENS["edit-live"] = { nav: "modules", crumbs: [["Modules", "#/modules"], ["AI02 Teach the Machine", "#/module"], ["Change a live lesson"]], render() {
    const r = (on, t, d) => `<div class="radio ${on ? "on" : ""}"><i></i><div><b>${t}</b><div class="muted">${d}</div></div></div>`;
    return { under: SCREENS.module.render([]), layer: U.dialog("Change a lesson children are using", "Example: AI02-N01 after it is live. No AI02 lesson is live yet.",
      `<div class="banner">⚠ Live in 3 classrooms · 41 children have progress in it. Their progress is saved under each step's id.</div>
       <span class="flabel">What kind of change?</span>
       ${r(false, "Words only (a typo, a caption, a teacher note)", "Children keep their place and their progress. Fast lane: checks, your approval, a PR to production.")}
       ${r(true, "Change what a step asks the child to do", "Same step id. You choose whether children who finished it do it again.")}
       ${r(false, "Add, remove or reorder steps", "A child partway through resumes at their next unfinished step. Full lane: staging first.")}
       <div class="radio on" style="margin-top:10px"><i></i><div><b>Children who finished step 6 do it again</b><div class="muted">Gives the step a new revision, so it no longer counts as done for them (<code>revision</code> in the lesson schema).</div></div></div>`,
      U.btn("Cancel", "#/module") + U.btn("Start a draft", "#/module", "primary"), "#/module") };
  } };
  SCREENS["lesson/n01"] = { nav: "modules", crumbs: [["Modules", "#/modules"], ["AI02 Teach the Machine", "#/module"], ["N01 Meet the guessing machine"]], render() {
    const p = S.ai02Progress["AI02-N01"];
    return `<div class="page">${U.ph(`Meet the guessing machine ${U.badge("AI02-N01", "mono")} ${U.badge("Approved up to Teacher", "green")}`, "AI02-N01 · 52 min · every content stage approved", U.btn("Edit lesson", "#/edit-live") + `<span class="btn primary off" title="Needs K1, K2, K3">Build PR</span>`)}
      <div class="banner red">⛔ Build is blocked. This lesson's files would not work on staging until K1 (teacher notes), K2 (each module keeps its own work) and K3 (look and rewards from the lesson file) are merged.<a href="#/releases">See releases</a></div>
      <div class="stages">${S.stageShort.map((n, i) => `<a class="${p[i] === "todo" ? "" : p[i]}" title="${S.stages[i]}"><i></i>${n}</a>`).join("")}</div>
      <div class="grid2"><div class="card"><div class="ch">Why each change matters here</div><div class="cb"><table class="kv"><tr><td>K1</td><td>Its teacher notes put the teaching line in the notes; without K1 the rail shows nothing for it</td></tr><tr><td>K2</td><td>It starts the Tricky List that N04 reads; without K2, N04 would see the benchmark's list</td></tr><tr><td>K3</td><td>Its standard look, "getting ready" cover and held rewards are decided by a list of benchmark ids today</td></tr></table></div></div>
        <div class="card"><div class="ch">When they land</div><div class="cb note">Build PR becomes available. Nothing in the lesson needs to change: its drafts are already approved.</div></div></div></div>`;
  } };
})();
