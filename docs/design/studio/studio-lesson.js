/* Lesson Studio D-1 mock, round 4: the lesson editor. Steps on the left, the chosen step on the canvas as a child (or
 * the teacher) sees it, its fields on the right. Changes save as you type. Everything else opens from the lesson bar:
 * the status pill (stages, what's next), the issues pill (checks), Ask AI, Play, and the "more" menu (versions, code).
 * Static: no backend. */
(function () {
  const S = window.STUDIO, U = window.U, SCREENS = window.SCREENS, L = S.lesson;
  const CRUMB = [["Modules", "#/modules"], ["Teach the Machine", "#/module"], ["Teach your own AI"]];
  const boardOf = (s) => L.boards.find((b) => b.id === s.board);
  const picOf = (s) => { const m = s.beats.map((b) => /picture: ([\w/-]+)/.exec(b[1])).find(Boolean); return m ? m[1] : null; };
  const short = (t) => (t.length > 23 ? t.slice(0, 22) + "…" : t);
  const clean = (t) => t.replace(/\s*\([^)]*\)/g, "");
  const issue = (s) => s.titleFail || (!s.teaches && !s.summary) || picsFor(s.n).some((p) => p.fit === "no");
  const PIC_AT = { 5: "Step 5 (unplugged)", 6: "Step 6 (Lab)", 9: "Step 9 (Lab)", 12: "Summary" };
  const picsFor = (n) => L.pictures.filter((p) => PIC_AT[n] && p.where.startsWith(PIC_AT[n]));
  const OPENING = L.pictures.filter((p) => p.where.startsWith("Onboarding"));
  const SIZES = { 1470: ["1470 / 695", 1], 1194: ["1194 / 834", .9], 1920: ["1920 / 907", .85] };

  // ── the canvas: a drawing of the real player with this step (the Studio mounts the real player) ──
  function board(st, sc) {
    const opt = (k, id) => `<div class="opt ${st === "wrong" && id === "A" ? "wrong" : st === "right" && id === "B" ? "right" : ""}" style="width:${92 * sc}px">${U.grid(k, 60 * sc)}<span>${id}</span></div>`;
    const strip = st === "wrong" ? `<span style="color:var(--wrong-ink)">Look again: which squares make a round shape?</span>` : st === "right" ? `<span style="color:var(--right-ink)">Yes! Those are the squares it sees for your circle.</span>` : "Tap one";
    return `<div class="lb">💡 How the machine sees</div><div class="bd"><div class="edit on" style="font-weight:700;font-size:${16 * sc}px">This is the drawing. Which squares does the machine see?</div>
      <div class="look">${U.circle(54 * sc)}</div><div class="row" style="gap:${14 * sc}px">${opt("triangle", "A")}${opt("circle", "B")}${opt("square", "C")}</div></div><div class="strip">${strip}</div>`;
  }
  function slide(s) {
    const b = boardOf(s), pic = picOf(s);
    let body;
    if (b && b.id === "b7") body = `<div style="border:2px dashed var(--lc-opt-line);border-radius:12px;padding:20px;color:var(--lc-subtext);font-weight:600">Waits for the Before-and-after pair template</div>`;
    else if (b) body = `<div class="edit" style="font-weight:700;font-size:16px">${U.esc(b.name)}</div><div style="color:var(--lc-subtext)">${b.source === "reuse" ? "A benchmark board, used as it is" : U.esc(b.template)}</div>`;
    else if (pic) body = `<img src="${U.pic(pic)}" alt="" style="max-width:70%;max-height:58%;border-radius:10px"><div class="edit" style="font-weight:700;font-size:15px">${U.esc(clean(s.beats[0][1]))}</div>`;
    else body = `<div class="edit" style="font-weight:700;font-size:17px;max-width:80%;line-height:1.4">${U.esc(clean((s.beats.find((x) => x[0] !== "story") || s.beats[0])[1]))}</div>`;
    return `<div class="lb">${U.KIND[s.tag][0]} · ${U.esc(short(s.title))}</div><div class="bd">${body}</div><div class="strip">${s.tag === "checkpoint" ? "Quiz time · Start" : "Continue"}</div>`;
  }
  function rail(view, s) {
    const i = L.steps.indexOf(s), from = Math.max(0, Math.min(i - 2, L.steps.length - 6));
    const list = L.steps.slice(from, from + 6).map((x) => `<div class="s ${x === s ? "cur" : ""}"><b>${x.n}</b>${U.esc(short(x.title))}</div>`).join("");
    if (view !== "teacher") return `<div class="rail">${list}</div>`;
    const b = boardOf(s), key = s.quiz ? `${s.quiz} answers, from the quiz` : b ? U.esc(b.answer) : "";
    return `<div class="rail"><div class="brief"><b>${s.min} min</b> · ${s.teaches ? U.esc(s.teaches) : `<span style="color:var(--wrong-ink)">No teaching line yet</span>`}<div style="margin-top:3px;color:#7a5b3a">1. ${U.esc(s.points[0])}</div></div>${key ? `<div class="brief key">🗝️ ${key}</div>` : ""}${list}</div>`;
  }
  const frame = (view, s, st, size, ratioW = "100%") => { const [ar, sc] = SIZES[size];
    return `<div class="frame" style="aspect-ratio:${ar};max-width:${ratioW}"><div class="play">${rail(view, s)}<div class="lab">${s.board === "b4" ? board(st, sc) : slide(s)}</div></div></div>`; };

  // ── the inspector: the selected step's fields, in sections that open when needed ──
  const sec = (title, count, open, body) => `<div class="sec"><div class="sh">${open ? "▾" : "▸"} ${title}<span class="c">${count || ""}</span></div>${open ? `<div class="sb">${body}</div>` : ""}</div>`;
  function inspector(s, view) {
    const b = boardOf(s), over = s.title.length > 23;
    let boardBody = "";
    if (b && b.id === "b4") boardBody = `<div class="field"><label>Question</label><textarea>This is the drawing. Which squares does the machine see?</textarea></div><label class="muted" style="font-size:12px">Choices</label>
      ${[["triangle", "A", 0], ["circle", "B", 1], ["square", "C", 0]].map(([k, l, r]) => `<div class="choice ${r ? "on" : ""}"><span class="r"></span>${U.grid(k, 22)}<span class="grow">${l}</span>${r ? `<span style="color:var(--green);font-size:12px">Right</span>` : ""}</div>`).join("")}
      <div class="field" style="margin-top:8px"><label>If wrong</label><input value="Look again: which squares make a round shape?"></div><div class="field"><label>If right</label><input value="Yes! Those are the squares it sees for your circle."></div>`;
    else if (b && b.id === "b7") boardBody = `<p class="muted" style="margin:0">Needs a template that does not exist yet (the Before-and-after pair). It has been requested.</p>`;
    else if (b && b.source === "reuse") boardBody = `<p class="muted" style="margin:0">A benchmark board (<span class="mono">${b.ref}</span>), used as it is. It reads no other lesson's work, so it is safe to reuse.</p>`;
    else if (b) boardBody = `<p class="muted" style="margin:0">${U.esc(b.template)} · ${U.esc(b.answer)}</p>`;
    const notes = `<div class="field"><label>What this step teaches</label><input class="${s.teaches || s.summary ? "" : "err"}" value="${U.esc(s.teaches)}" placeholder="One plain line">${s.teaches || s.summary ? "" : `<div class="hint">Missing. The teacher sees this line on the rail.</div>`}</div>
      <div class="field"><label>Point 1</label><input value="${U.esc(s.points[0])}"></div><div class="field"><label>Point 2</label><input value="${U.esc(s.points[1])}"></div>`;
    const cards = s.beats.map((x) => `<div class="field"><label>${x[0]}</label><textarea>${U.esc(clean(x[1]))}</textarea></div>`).join("") + `<span class="btn sm plain">+ Add a card</span>`;
    return `<h2>Step ${s.n}<span class="faint" style="font-weight:500;font-size:12px">Saved</span></h2><div style="padding:0 16px 6px">
        <div class="field"><label>Title <span class="${over ? "" : "faint"}" style="${over ? "color:var(--red)" : ""}">${s.title.length}/23</span></label><input class="${over ? "err" : ""}" value="${U.esc(s.title)}">${over ? `<div class="hint">Too long for the rail. Try "Think, then Teach".</div>` : ""}</div>
        <div class="two"><div class="field"><label>Kind</label><select><option>${U.KIND[s.tag][0]}</option></select></div><div class="field"><label>Minutes</label><input value="${s.min}"></div></div></div>
      ${b ? sec(`Board · ${U.esc(b.name)}`, "", view !== "teacher", boardBody) : ""}
      ${picsFor(s.n).length ? sec("Picture", picsFor(s.n).some((p) => p.fit !== "ok") ? `<span style="color:var(--red)">${picsFor(s.n).some((p) => p.fit === "no") ? "doesn't match" : "needs your OK"}</span>` : "", picsFor(s.n).some((p) => p.fit !== "ok"), picsFor(s.n).map((p) => `<div class="row" style="margin-bottom:8px"><span style="width:72px;height:45px;border-radius:6px;flex-shrink:0;background:${p.file ? `#eee url(${U.pic(p.file)}) center/cover` : "repeating-linear-gradient(45deg,#f4f5f7,#f4f5f7 6px,#eaecef 6px,#eaecef 12px)"}"></span><div style="flex:1"><div>${U.esc(p.words)}</div><div class="faint">${p.fit === "no" ? "Shows the Expo; the words don't" : p.fit === "new" ? "New art · cost quote waiting" : "Matches the words"}</div></div><span class="btn sm">${p.fit === "new" ? "Quote" : "Swap"}</span></div>`).join("")) : ""}
      ${sec("Cards", s.beats.length, !b && view !== "teacher", cards)}
      ${sec("Teacher notes", s.teaches || s.summary ? "" : `<span style="color:var(--red)">1 missing</span>`, view === "teacher", notes)}`;
  }

  // ── the editor page ──────────────────────────────────────────────────────────
  function editor(n = 7, mode = "child", size = "1470", banner = "") {
    if (n === 0) return opening();
    const s = L.steps.find((x) => x.n === n) || L.steps[6];
    const view = mode === "teacher" ? "teacher" : "child", st = ["wrong", "right"].includes(mode) ? mode : "start";
    const outline = L.steps.map((x) => `<a href="#/lesson/s/${x.n}${view === "teacher" ? "/teacher" : ""}" class="${x === s ? "on" : ""}" title="${U.KIND[x.tag][0]}"><span class="n">${x.n}</span><span class="k" style="background:${U.KIND[x.tag][1]}"></span><span class="t">${U.esc(x.title)}</span>${issue(x) ? `<span class="x" title="Needs a fix"></span>` : ""}</a>`).join("");
    const base = `#/lesson/s/${s.n}`;
    return `<div style="display:flex;flex-direction:column;height:100%">
      <div class="lbar"><h1>Teach your own AI</h1><a class="pill" href="#/lesson/status">Boards in review ▾</a><a class="pill red" href="#/lesson/issues">3 issues</a>
        <div class="right"><a class="btn plain" href="#/lesson/ai">✨ Ask AI</a><a class="btn plain" href="#/lesson/play">▶ Play</a><a class="btn plain" href="#/lesson/more">⋯</a><a class="btn primary" href="#/lesson/status">Approve boards</a></div></div>
      ${banner}
      <div class="editor"><nav class="outline"><div class="faint" style="padding:2px 8px 6px;font-size:12px">12 steps · 55 min</div><a href="#/lesson/s/0"><span class="n"></span><span class="k" style="background:#a855f7"></span><span class="t">Opening story</span></a>${outline}<a class="add">+ Add step</a></nav>
        <div class="canvas"><div class="ctl">${U.seg([["Child", base, view === "child"], ["Teacher", `${base}/teacher`, view === "teacher"]])}
            ${s.board === "b4" && view === "child" ? U.seg([["Start", base, st === "start"], ["Wrong", `${base}/wrong`, st === "wrong"], ["Right", `${base}/right`, st === "right"]]) : ""}<span class="sp"></span>
            ${U.seg([["Laptop", `${base}/${mode}/1470`, size === "1470"], ["Tablet", `${base}/${mode}/1194`, size === "1194"], ["Big", `${base}/${mode}/1920`, size === "1920"]])}</div>
          ${frame(view, s, st, size, size === "1194" ? "72%" : "100%")}<div class="faint" style="text-align:center;font-size:12px">Click any words to edit them, or use the fields on the right.</div></div>
        <aside class="inspector">${inspector(s, view)}</aside></div></div>`;
  }
  function opening() {
    const cards = OPENING.map((p, i) => `<div style="background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden"><div style="aspect-ratio:16/10;background:#eee url(${U.pic(p.file)}) center/cover"></div><div style="padding:8px 10px" class="edit">${U.esc(p.words)}</div></div>`).join("");
    const rows = OPENING.map((p, i) => `<div class="field"><label>Picture ${i + 1}</label><input value="${U.esc(p.words)}"></div>`).join("");
    return `<div style="display:flex;flex-direction:column;height:100%">
      <div class="lbar"><h1>Teach your own AI</h1><a class="pill" href="#/lesson/status">Boards in review ▾</a><a class="pill red" href="#/lesson/issues">3 issues</a>
        <div class="right"><a class="btn plain" href="#/lesson/ai">✨ Ask AI</a><a class="btn plain" href="#/lesson/play">▶ Play</a><a class="btn plain" href="#/lesson/more">⋯</a><a class="btn primary" href="#/lesson/status">Approve boards</a></div></div>
      <div class="editor"><nav class="outline"><div class="faint" style="padding:2px 8px 6px;font-size:12px">12 steps · 55 min</div><a class="on"><span class="n"></span><span class="k" style="background:#a855f7"></span><span class="t">Opening story</span></a>
        ${L.steps.map((x) => `<a href="#/lesson/s/${x.n}"><span class="n">${x.n}</span><span class="k" style="background:${U.KIND[x.tag][1]}"></span><span class="t">${U.esc(x.title)}</span>${issue(x) ? `<span class="x"></span>` : ""}</a>`).join("")}<a class="add">+ Add step</a></nav>
        <div class="canvas"><div class="faint">The pictures a child sees before step 1, in order. Captions never say what an AI answered.</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:760px">${cards}</div></div>
        <aside class="inspector"><h2>Opening story<span class="faint" style="font-weight:500;font-size:12px">Saved</span></h2><div style="padding:0 16px">${rows}<span class="btn sm plain">+ Add a picture</span><p class="faint">4 pictures (at least 4). All reused from the benchmark, so no art cost.</p></div></aside></div></div>`;
  }
  const page = (layer = "", n, mode, size, banner) => ({ under: editor(n, mode, size, banner), layer, crumbs: CRUMB });
  SCREENS.lesson = { crumbs: CRUMB, render() { return page(); } };
  SCREENS["lesson/s"] = { crumbs: CRUMB, render(rest) { return page("", rest[0] === "0" ? 0 : +rest[0] || 7, rest[1] || "child", SIZES[rest[2]] ? rest[2] : "1470"); } };

  // ── entry paths from the lesson bar ──────────────────────────────────────────
  SCREENS["lesson/status"] = { crumbs: CRUMB, render() {
    const todo = (t, d, h) => `<a class="li" href="${h}"><span class="st accent"></span><div class="grow"><div class="ink" style="font-weight:500">${t}</div><div class="faint">${d}</div></div></a>`;
    return page(U.pop("top:96px;left:200px;width:360px", `<div class="ph2">Where this lesson is</div>
      <div class="phases"><div class="done"><i></i>Drafted</div><div class="now"><i></i>In review</div><div><i></i>On staging</div><div><i></i>Live</div></div>
      <div class="sep"></div><div class="li faint" style="padding-bottom:2px">To finish the review</div>
      ${todo("Approve board \"Which squares?\"", "Back after your change", "#/lesson")}${todo("OK the cost of 2 new pictures", "Steps 5 and 12", "#/lesson/s/5")}${todo("Write step 10's teaching line", "Teacher notes", "#/lesson/s/10/teacher")}
      <div class="li faint">Already approved: plan, learning, examples, story</div><a class="li" href="#/lesson/status" style="color:var(--accent);font-weight:600;padding-top:0">See all 14 stages and who approves each</a>`, "#/lesson", `<span class="btn primary">Approve boards</span>`));
  } };
  SCREENS["lesson/issues"] = { crumbs: CRUMB, render() {
    const it = (t, d, h, a) => `<a class="li" href="${h}"><span class="st red"></span><div class="grow"><div class="ink" style="font-weight:500">${t}</div><div class="faint">${d}</div></div><span class="btn sm">${a}</span></a>`;
    return page(U.pop("top:96px;left:340px;width:380px", `<div class="ph2">3 issues</div>
      ${it("Step 9's title is too long", "29 characters; the rail shows 23", "#/lesson/s/9", "Fix")}${it("Step 10 has no teaching line", "The teacher sees it on the rail", "#/lesson/s/10/teacher", "Write")}
      ${it("A picture doesn't match its words", "The summary picture shows the Expo", "#/lesson/s/12", "Swap")}
      <div class="sep"></div><div class="li faint">19 other checks pass. The same checks run again on the build PR.</div>`, "#/lesson"));
  } };
  SCREENS["lesson/more"] = { crumbs: CRUMB, render() {
    const li = (t, h, d, off) => `<a class="li" ${h ? `href="${h}"` : ""} style="${off ? "opacity:.45" : ""}"><div class="grow">${t}${d ? `<div class="faint">${d}</div>` : ""}</div></a>`;
    return page(U.pop("top:96px;right:120px;width:250px", `${li("Versions", "#/lesson/versions", "6 · the newest is from Claude Code")}${li("View code", "#/lesson/code", "The lesson's JSON")}${li("Open in GitHub", "", "After the first build", true)}
      <div class="sep"></div>${li("Duplicate lesson")}${li("Archive", "", "Lessons that reached staging are never deleted")}`, "#/lesson"));
  } };
  SCREENS["lesson/ai"] = { crumbs: CRUMB, render() {
    const diff = `<div class="code"><div class="del">- "Guess first, then press Teach"</div><div class="add">+ "Think, then Teach"</div></div>`;
    return page(U.side("Ask AI", `<div class="msg me">Step 9's title is too long for the rail.</div><div class="msg ai">Here is a shorter one that keeps the order: think first, then Teach.</div>
      <div class="muted" style="margin:10px 0 6px">Step 9 · title</div>${diff}<p class="faint" style="margin:8px 0 12px">Reopens Boards only. Every other approval stays.</p>
      <div class="row" style="justify-content:flex-end">${U.btn("Reject", "#/lesson/s/9")}${U.btn("Accept", "#/lesson/s/9", "primary")}</div>`, "#/lesson/s/9",
      `<div class="search" style="flex:1;width:auto">Ask for a change to this lesson</div>`), 9);
  } };
  SCREENS["lesson/versions"] = { crumbs: CRUMB, render() {
    const v = (n, who, what, when) => `<div class="li" style="padding:9px 0;border-bottom:1px solid var(--line2)"><span class="mono ink">${n}</span><div class="grow"><div>${what}</div><div class="faint">${who} · ${when}</div></div><span class="btn sm">Restore</span></div>`;
    const diff = `<div class="code" style="margin:8px 0"><div>  "type": "question",</div><div class="del">- "caption": "You expect circle and it says triangle. What is the best next step?",</div><div class="add">+ "caption": "I guessed circle. My AI said triangle. What do I do?",</div><div class="del">- { "label": "Verify the examples", "correct": true,</div><div class="add">+ { "label": "Check my examples", "correct": true,</div></div>`;
    return page(U.side("Versions", `<div style="border:1px solid #d8c3fb;background:var(--accent-soft);border-radius:10px;padding:12px;margin-bottom:12px">
        <div class="row"><span class="mono ink">v6</span><span class="ink">Checkpoint 2, question 4 in Grade 1 words</span></div><div class="faint">Claude Code, from Suneet's session · 16:20 · waiting for you</div>${diff}
        <div class="faint">It read the lesson, proposed this change and ran the checks (no new failures). It tried to open a build PR and was refused: only a person approves.</div>
        <div class="row" style="justify-content:flex-end;margin-top:10px">${U.btn("Reject", "#/lesson")}${U.btn("Accept", "#/lesson", "primary")}</div></div>
      ${v("v5", "Studio AI", "Teacher notes drafted", "15:58")}${v("v4", "Suneet", "Story approved", "15:40")}${v("v3", "Suneet", "Board \"Name them all\" approved", "15:12")}${v("v2", "Studio AI", "Learning drafted", "14:48")}${v("v1", "Studio AI", "Plan drafted from the curriculum row", "14:31")}`, "#/lesson"));
  } };
  SCREENS["lesson/code"] = { crumbs: CRUMB, render() {
    const k = (key, val, ind = 2) => `<div>${" ".repeat(ind)}<span class="k">"${key}"</span>: ${typeof val === "string" ? `<span class="s">"${U.esc(val)}"</span>` : `<span class="v">${val}</span>`},</div>`;
    const json = `<div class="code" style="padding:8px 0"><div>{</div>${k("id", "ai02-n02-teach-your-own-ai")}${k("title", "Teach your own AI")}${k("ageBand", "1-2")}${k("estimatedMinutes", 55)}${k("sidebarMode", "stepFocus")}${k("strictOrder", true)}${k("quizLook", "play")}
      <div>  <span class="k">"tasks"</span>: [</div><div>    {</div>${k("id", "my-own-picture-ai", 6)}${k("title", "My own picture AI", 6)}${k("stepType", "intro", 6)}${k("estimatedMinutes", 4, 6)}<div>      <span class="faint">teacherPoints, teacherKey, theory</span></div><div>    },</div><div>    <span class="faint">11 more steps</span></div><div>  ]</div><div>}</div></div>`;
    return page(U.side("Code", `<div class="row" style="margin-bottom:10px">${U.seg([["Draft", "#/lesson/code", true], ["Staging", "#/lesson/code", false], ["Live", "#/lesson/code", false]])}<span style="margin-left:auto" class="faint mono">ai02-n02-teach-your-own-ai.json</span></div>${json}
      <p class="faint" style="line-height:1.5">Build writes this file, one line in <span class="mono">index.json</span> and one entry in the module file, and opens a pull request. Onboarding slides need K3 first.</p>`, "#/lesson",
      `${U.btn("Copy")}${U.btn("Edit JSON")}<span class="faint" style="align-self:center">Admins only; same checks</span>`));
  } };
  SCREENS["lesson/play"] = { crumbs: CRUMB, render() {
    const s1 = L.steps[0];
    return page(`<a class="scrim dim" href="#/lesson" style="background:rgba(20,22,30,.6)"></a><div style="position:fixed;inset:72px 60px 40px;z-index:11;display:flex;flex-direction:column;gap:10px">
      <div class="row" style="color:#fff;font-weight:600">Playing draft v6 as a child · step 1 of 12<span style="margin-left:auto" class="row">${U.seg([["Child", "#/lesson/play", true], ["Teacher", "#/lesson/play", false]])}<a class="btn" href="#/lesson">Close</a></span></div>
      <div class="frame" style="flex:1;max-width:none"><div class="play">${rail("child", s1)}<div class="lab">${slide(s1)}</div></div></div>
      <div style="color:#dfe1e8;font-size:12px">Playing a whole draft needs "draft preview" on staging (P1): today the app only plays lessons that are built in.</div></div>`);
  } };

  // ── things that appear only when they happen ─────────────────────────────────
  SCREENS["lesson/conflict"] = { crumbs: CRUMB, render() {
    return page("", 7, "child", "1470", `<div class="banner">ⓘ This lesson's file was changed outside the Studio (commit 4f2a9c1, "fix a typo in step 3"). Nothing was overwritten.<a href="#/lesson/versions">Compare and bring it in</a></div>`);
  } };
  SCREENS["lesson/live"] = { crumbs: CRUMB, render() {
    return page(U.dialog("This lesson is live", `<p class="muted" style="margin:0 0 12px">Example for later: no AI02 lesson is live yet. 41 children have progress in it.</p>
      ${U.radio(false, "Words only", "Typos, captions, notes. Children keep their place. Goes straight to a production PR.")}
      ${U.radio(true, "Change what a step asks", "Children who finished it: keep it done, or do it again (a new revision).")}
      ${U.radio(false, "Add, remove or reorder steps", "Children resume at their next unfinished step. Goes through staging first.")}`,
      U.btn("Cancel", "#/lesson") + U.btn("Start editing", "#/lesson", "primary"), "#/lesson"));
  } };
})();
