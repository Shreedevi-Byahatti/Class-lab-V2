/* Lesson Studio D-1 mock, round 5: the lesson editor on the REAL Teach the Machine lessons. Each step is shown screen
 * by screen, the way the child sees it. You can edit a screen or a step's fields (one step or many), see your
 * unsaved changes, save some or all of them as a draft, stop and come back (kept in this browser), leave feedback
 * on any screen for Claude, see the file's real history and code, and play the lesson. Lesson 6 is an example draft
 * that Claude stopped halfway, written for this mock. Nothing here writes to a lesson file. */
(function () {
  const B = window.BENCH, U = window.U, SCREENS = window.SCREENS, st = U.st;
  const DAY = 86400000;

  // ── Lesson 6: an EXAMPLE draft, written for this mock (planned in teach-the-machine.json, not made yet) ──
  const plan = (n, id, title, stepType, minutes, line) => ({ id, title, stepType, minutes, plan: line, outlineOnly: true, beats: [], teacherPoints: ["", ""], teaches: "" });
  const L6 = { n: 6, id: "doodle-l6-wrong-names", title: "Lesson 6 · Can an Example Mislead It?", minutes: 55, draft: true, opening: [],
    versions: [{ sha: "d1", date: "Today", who: "Claude (Studio MCP)", subject: "Outline for 11 steps; steps 1 to 4 written" }],
    tasks: [
      { id: "something-looks-off", title: "Something looks off", stepType: "intro", minutes: 4, teaches: "A wrong name can fool a picture AI.", teacherPoints: ["Ask: what did we fix last time?", "Read today's question together."],
        beats: [{ type: "concept", term: "Today we will learn", text: "A wrong name can fool it. A person finds it and fixes it." }, { type: "story", caption: "Our practice booth says odd things today.", say: "What could be wrong?", needsPicture: true }] },
      { id: "wobbly-is-fine", title: "Wobbly is fine", stepType: "teach", minutes: 4, teaches: "A wobbly drawing with the right name still teaches it right.", teacherPoints: ["Show a wobbly circle named Circle.", "Ask: is that a good example?"],
        beats: [{ type: "concept", term: "Wobbly is fine", text: "A wobbly circle is still a circle.", reveal: { label: "Does wobbly fool it?", text: "Not by itself. The name is still right." } },
          { type: "question", caption: "This wobbly circle is named Circle. Is it a good example?", options: [{ label: "Yes", correct: true }, { label: "No" }] }] },
      { id: "a-wrong-name", title: "A wrong name", stepType: "teach", minutes: 5, teaches: "A drawing with the wrong name teaches it wrong.", teacherPoints: ["Point to the drawing, then the name.", "Ask: do they agree?"],
        beats: [{ type: "concept", term: "A wrong name", text: "This triangle is named Circle." }, { type: "concept", term: "What does it learn?", text: "It learns that this shape is a circle." }, { type: "example", interaction: "a new board: find the wrong name" }] },
      { id: "checkpoint-1", title: "Checkpoint 1", stepType: "checkpoint", minutes: 3, teaches: "A wrong name, not a wobbly drawing, is what fools it.", teacherPoints: ["Let each child answer first.", "Go back to step 3 if most miss question 1."],
        beats: [{ type: "concept", quizIntro: true, term: "Quiz time", text: "3 Questions" }, { type: "question", caption: "Which example has a wrong name?", options: [{ label: "A triangle named Triangle" }, { label: "A triangle named Circle", correct: true }, { label: "A wobbly circle named Circle" }] },
          { type: "question", caption: "Does a wobbly drawing fool it?", options: [{ label: "Not by itself", correct: true }, { label: "Always" }] }, { type: "question", caption: "Who fixes a wrong name?", options: [{ label: "A person", correct: true }, { label: "The AI" }] }] },
      plan(5, "paper-detectives", "Paper detectives", "unplugged", 6, "Partners swap paper examples and find the one wrong name."),
      plan(6, "find-the-wrong-name", "Find the wrong name", "practice", 8, "In the Lab: the practice booth's examples. Tap the one whose name doesn't fit."),
      plan(7, "fix-it-teach-again", "Fix it, Teach again", "practice", 7, "Fix the name, press Teach, ask again."),
      plan(8, "why-did-it-say-that", "Why did it say that?", "debug", 6, "A drawing it got wrong: is it the drawing, or a name?"),
      plan(9, "checkpoint-2", "Checkpoint 2", "checkpoint", 4, "Quiz time, 5 questions."),
      plan(10, "my-tricky-list", "My Tricky List", "practice", 5, "Add a wrong-name entry to the Tricky List."),
      plan(11, "you-did-it", "You did it!", "celebrate", 3, "Summary: a person finds and fixes wrong names. Next time: things it was never taught."),
    ] };
  function lessonByN(n) {
    if (n !== 6) return B.lessons.find((l) => l.n === n);
    if (st.l6 === "continued") L6.tasks.forEach((t) => { if (t.outlineOnly) { t.outlineOnly = false; t.beats = [{ type: "concept", text: t.plan }]; t.teaches = t.plan; } });
    if (st.l6 === "continued" && L6.versions.length === 1) L6.versions.unshift({ sha: "d2", date: "Today", who: "Claude (Studio MCP)", subject: "Your notes on step 2 addressed; steps 5 to 11 written" });
    return L6;
  }

  // ── values: the file, then saved drafts, then unsaved changes ────────────────
  const key = (t, b, f) => `${t}|${b}|${f}`;
  function orig(L, t, b, f) {
    if (t === 0) return (L.opening[b] || {})[f] ?? "";
    const task = L.tasks[t - 1];
    if (b < 0) return f === "point0" ? (task.teacherPoints || [])[0] || "" : f === "point1" ? (task.teacherPoints || [])[1] || "" : task[f] ?? "";
    const beat = task.beats[b];
    return /^opt\d+$/.test(f) ? beat.options[+f.slice(3)].label : beat[f] ?? "";
  }
  const savedVal = (L, t, b, f) => { const s = (st.saved[L.id] || {})[key(t, b, f)]; return s !== undefined ? s : orig(L, t, b, f); };
  const val = (L, t, b, f) => { const c = (st.changes[L.id] || {})[key(t, b, f)]; return c ? c.val : savedVal(L, t, b, f); };
  const changes = (L) => Object.entries(st.changes[L.id] || {});
  const countIn = (L, prefix) => changes(L).filter(([k]) => k.startsWith(prefix)).length;
  const fbOf = (L) => (st.feedback[L.id] = st.feedback[L.id] || []);
  const FIELD = { caption: "Words on screen", say: "Read-aloud line", term: "Heading", text: "Main text", narration: "Read-aloud line", title: "Step title", teaches: "What it teaches", point0: "Teacher point 1", point1: "Teacher point 2", instructions: "Instructions", minutes: "Minutes" };
  const fieldName = (f) => FIELD[f] || (f.startsWith("opt") ? `Answer ${+f.slice(3) + 1}` : f);

  // seed: one feedback Claude already answered, one still open (examples)
  if (!st.seeded) {
    const L2 = lessonByN(2); let best = null;
    L2.tasks.forEach((task, i) => task.beats.forEach((b, j) => { if (b.say && /[.!?]\s+\S/.test(b.say) && (!best || b.say.length > best.len)) best = { t: i + 1, b: j, len: b.say.length, say: b.say }; }));
    const first = best.say.split(/(?<=[.!?])\s+/)[0];
    st.feedback[L2.id] = [
      { id: "f1", t: best.t, b: best.b, by: "Suneet", at: Date.now() - DAY, text: "Shorter, please: one sentence a Grade 1 child can say back.", status: "done",
        reply: { f: "say", old: best.say, val: first, note: "Kept the first sentence. The rest can go in the teacher note." } },
      { id: "f2", t: 1, b: 0, by: "G1-5 lead", at: Date.now() - DAY + 3600000, text: "Does this picture make sense before the teacher reads the caption?", status: "open" },
    ];
    st.seeded = true; U.persist();
  }

  // ── actions (called from the page) ───────────────────────────────────────────
  const A = (window.A = {});
  A.set = (n, t, b, f, v) => {
    const L = lessonByN(n), k = key(t, b, f), o = savedVal(L, t, b, f);
    st.changes[L.id] = st.changes[L.id] || {};
    if (String(v) === String(o)) delete st.changes[L.id][k]; else st.changes[L.id][k] = { val: v, old: o, at: Date.now(), t, b, f };
    U.persist(); refresh(n, t);
    const live = document.getElementById(`v-${t}-${Math.max(b, 0)}`); if (live) live.innerHTML = view(L, t, Math.max(b, 0)); // the screen updates as you type
  };
  A.undo = (n, k) => { const L = lessonByN(n); delete st.changes[L.id][k]; U.persist(); U.render(); };
  A.discard = (n, t) => { const L = lessonByN(n); st.changes[L.id] = {}; U.persist(); location.hash = `#/lesson/${n}/${t}`; U.toast("Unsaved changes discarded."); };
  A.edit = (t, b) => { U.ui.editing = U.ui.editing === `${t}|${b}` ? "" : `${t}|${b}`; U.ui.fbOpen = ""; U.render(); };
  A.fb = (t, b) => { U.ui.fbOpen = U.ui.fbOpen === `${t}|${b}` ? "" : `${t}|${b}`; U.ui.editing = ""; U.render(); };
  A.addFb = (n, t, b) => {
    const L = lessonByN(n), el = document.getElementById(`fb-${t}-${b}`), text = ((el && el.value) || "").trim();
    if (!text) return;
    fbOf(L).push({ id: "f" + Date.now(), t, b, by: "Suneet", at: Date.now(), text, status: "open" });
    U.ui.fbOpen = ""; U.persist(); U.render(); U.toast("Feedback added. Send it to Claude when you're ready.");
  };
  A.sendFb = (n) => { const L = lessonByN(n); let k = 0; fbOf(L).forEach((f) => { if (f.status === "open") { f.status = "sent"; f.sentAt = Date.now(); k++; } }); U.persist(); U.render(); U.toast(`${k} sent. Claude reads them with get_feedback the next time you ask it to revise Lesson ${n}.`); };
  A.acceptFix = (n, id, yes) => {
    const L = lessonByN(n), f = fbOf(L).find((x) => x.id === id);
    f.accepted = yes;
    if (yes) {
      (st.saved[L.id] = st.saved[L.id] || {})[key(f.t, f.b, f.reply.f)] = f.reply.val;
      const d = (st.drafts[L.id] = st.drafts[L.id] || []); d.unshift({ id: `d${d.length + 1}`, at: Date.now(), who: "Claude, accepted by Suneet", note: `Fix for: "${f.text}"`, steps: [f.t], count: 1 });
    }
    U.persist(); U.render(); U.toast(yes ? "Claude's change accepted into your draft. Not live yet." : "Claude's change rejected. The screen stays as it was.");
  };
  A.save = (n, t) => {
    const L = lessonByN(n), picked = [...document.querySelectorAll("input[name=savestep]:checked")].map((x) => +x.value);
    const typed = ((document.getElementById("savenote") || {}).value || "").trim();
    const note = typed || (picked.length > 1 ? `Edits in steps ${picked.join(", ")}` : `Edit in ${picked[0] === 0 ? "the opening story" : `step ${picked[0]}`}`);
    const moved = changes(L).filter(([, c]) => picked.includes(c.t));
    if (!moved.length) return;
    st.saved[L.id] = st.saved[L.id] || {};
    moved.forEach(([k, c]) => { st.saved[L.id][k] = c.val; delete st.changes[L.id][k]; });
    const drafts = (st.drafts[L.id] = st.drafts[L.id] || []);
    drafts.unshift({ id: `d${drafts.length + 1}`, at: Date.now(), who: "Suneet", note, steps: picked, count: moved.length });
    U.persist(); location.hash = `#/lesson/${n}/${t}`;
    U.toast(`Saved as draft ${drafts[0].id}: ${moved.length} change${moved.length > 1 ? "s" : ""} in ${picked.length} step${picked.length > 1 ? "s" : ""}. Not live until you send it to staging.`);
  };
  A.stage = (n, t) => { const L = lessonByN(n); (st.drafts[L.id] || []).forEach((d) => (d.pr = true)); U.persist(); location.hash = `#/lesson/${n}/${t}`; U.toast("Mock: the pull request to staging would open now. CI runs the lesson checks; you play it on staging, then merge."); };
  A.continueL6 = () => { st.l6 = "continued"; (st.feedback["doodle-l6-wrong-names"] || []).forEach((f) => { f.status = "done"; }); U.persist(); U.render(); U.toast("Mock: Claude read your notes, fixed those screens and wrote steps 5 to 11 (draft d2)."); };
  A.play = (d) => { U.ui.play = Math.max(0, U.ui.play + d); U.render(); };

  // ── one screen, as the child sees it ─────────────────────────────────────────
  function view(L, t, b) {
    const v = (f) => U.esc(val(L, t, b, f));
    if (t === 0) { const s = L.opening[b]; return `<div class="view img" style="background-image:url(${U.img(s.image)})"><div class="cap">${v("caption")}</div></div><div class="say"><b>Read aloud:</b> ${v("narration")}</div>`; }
    const task = L.tasks[t - 1];
    if (task.outlineOnly) return `<div class="view"><span class="chip">Not written yet · outline only</span><div class="big" style="font-size:16px;color:var(--lc-subtext)">${U.esc(task.plan)}</div></div>`;
    if (!task.beats.length) return `<div class="view"><span class="chip">🧩 Lab board · ${U.esc(task.activity || task.stageType)}</span><div class="big">${U.esc(val(L, t, -1, "instructions"))}</div><div class="desc">The child does this on the real board, in the Lab tab.</div></div>`;
    const x = task.beats[b], say = x.say ? `<div class="say"><b>Read aloud:</b> ${v("say")}</div>` : "";
    let body;
    if (x.image) body = `<div class="view img" style="background-image:url(${U.img(x.image)})">${x.caption ? `<div class="cap">${v("caption")}</div>` : ""}</div>`;
    else if (x.quizIntro) body = `<div class="view"><div class="big">${v("term")}</div><div class="term">${v("text")}</div><span class="opts"><span>Start</span></span></div>`;
    else if (x.type === "question") body = `<div class="view"><div class="q">${v("caption")}</div><div class="opts">${x.options.map((o, i) => `<span class="${o.correct ? "ok" : ""}">${U.esc(val(L, t, b, "opt" + i))}${o.correct ? " ✓" : ""}</span>`).join("")}</div></div>`;
    else if (x.interaction) body = `<div class="view"><span class="chip">🧩 Board · ${U.esc(x.interaction)}</span><div class="desc">${U.esc(x.teacherNote || "An interactive board; the child plays it here.")}</div></div>`;
    else body = `<div class="view">${x.term ? `<div class="term">${v("term")}</div>` : ""}${x.text || x.caption ? `<div class="big">${x.text ? v("text") : v("caption")}</div>` : ""}
      ${x.needsPicture ? `<span class="chip">Picture not made yet</span>` : ""}${x.diagram ? `<span class="chip">Coded picture · ${U.esc(x.diagram)}</span>` : ""}${x.imageDescription && !x.image ? `<div class="desc">${U.esc(x.imageDescription)}</div>` : ""}
      ${x.reveal ? `<div class="reveal"><b>${U.esc(x.reveal.label)}</b> ${U.esc(x.reveal.text)}</div>` : ""}</div>`;
    return body + say;
  }
  const KIND_OF = (x) => x.quizIntro ? "Quiz start" : { story: "Story", concept: "Learn", example: "Board", question: "Question", celebrate: "Celebrate", recap: "Recap", cliffhanger: "Next time" }[x.type] || x.type;
  function fieldsOf(L, t, b) {
    if (t === 0) return ["caption", "narration"];
    const x = L.tasks[t - 1].beats[b]; if (!x) return [];
    return ["term", "text", "caption", "say"].filter((f) => x[f]).concat((x.options || []).map((_, i) => "opt" + i));
  }
  function screen(L, n, t, b, total, label) {
    const ed = U.ui.editing === `${t}|${b}`, fo = U.ui.fbOpen === `${t}|${b}`, ch = countIn(L, `${t}|${b}|`), fbs = fbOf(L).filter((f) => f.t === t && f.b === b);
    const fields = fieldsOf(L, t, b);
    const editor = ed ? `<div class="ed">${fields.map((f) => `<div><label>${fieldName(f)}</label>${f === "text" || f === "say" || f === "narration" ? `<textarea oninput="A.set(${n},${t},${b},'${f}',this.value)">${U.esc(val(L, t, b, f))}</textarea>` : `<input value="${U.esc(val(L, t, b, f))}" oninput="A.set(${n},${t},${b},'${f}',this.value)">`}</div>`).join("") || `<div class="muted">No words to edit here: this screen is a coded picture or a board. Ask Claude through feedback instead.</div>`}<div class="row" style="justify-content:flex-end"><span class="btn sm primary" onclick="A.edit(${t},${b})">Done</span></div></div>` : "";
    const fbList = fbs.length ? `<div class="fb">${fbs.map((f) => `<div class="fbi"><span class="tag ${f.status === "done" ? "done" : f.status}">${f.status === "done" ? "Claude answered" : f.status === "sent" ? "Sent to Claude" : "Open"}</span><div class="grow">${U.esc(f.text)} <span class="faint">· ${f.by}</span></div></div>`).join("")}</div>` : "";
    const compose = fo ? `<div class="fb"><textarea id="fb-${t}-${b}" placeholder="What should change on this screen?"></textarea><div class="row" style="justify-content:flex-end;margin-top:6px"><span class="btn sm" onclick="A.fb(${t},${b})">Cancel</span><span class="btn sm primary" onclick="A.addFb(${n},${t},${b})">Add feedback</span></div></div>` : "";
    const outlineOnly = t > 0 && L.tasks[t - 1].outlineOnly;
    return `<div class="screen ${ch ? "changed" : ""}"><div class="sh3"><b>Screen ${b + 1} of ${total}</b><span>${label}</span><span class="grow"></span>${ch ? `<span class="tag amber">edited</span>` : ""}
        ${outlineOnly ? "" : `<span class="btn sm plain" onclick="A.edit(${t},${b})">✎ Edit</span>`}<span class="btn sm plain" onclick="A.fb(${t},${b})">💬 Feedback${fbs.length ? ` (${fbs.length})` : ""}</span></div>
      <div id="v-${t}-${b}">${view(L, t, b)}</div>${editor}${fbList}${compose}</div>`;
  }

  // ── page parts ───────────────────────────────────────────────────────────────
  function lbar(L, n, t) {
    const c = changes(L).length, drafts = st.drafts[L.id] || [], fb = fbOf(L), open = fb.filter((f) => f.status === "open").length;
    const base = `#/lesson/${n}/${t}`;
    const primary = c ? `<a class="btn primary" href="${base}/save">Save…</a>` : open ? `<a class="btn primary" href="${base}/feedback">Send feedback to Claude</a>` : drafts.length && !drafts[0].pr ? `<a class="btn primary" href="${base}/stage">Send to staging</a>` : "";
    return `<h1>${U.esc(L.title)}</h1>${L.draft ? `<a class="pill amber" href="${base}/versions">Draft by Claude · ${st.l6 === "continued" ? "11" : "4"} of 11 steps written</a>` : `<span class="pill plain" style="color:var(--green)">● Live</span>`}
      ${drafts.length ? `<a class="pill amber" href="${base}/versions">${drafts.length} saved draft${drafts.length > 1 ? "s" : ""}${drafts[0].pr ? " · PR open" : " · not live"}</a>` : ""}
      ${c ? `<a class="pill amber" href="${base}/changes">${c} unsaved change${c > 1 ? "s" : ""}</a>` : ""}${fb.length ? `<a class="pill plain" href="${base}/feedback">💬 ${fb.length} feedback${open ? ` · ${open} to send` : ""}</a>` : ""}
      <div class="right"><a class="btn plain" href="#/play/${n}" onclick="U.ui.play=0">▶ Play</a><a class="btn plain" href="${base}/versions">Versions</a><a class="btn plain" href="${base}/code">Code</a>${primary}</div>`;
  }
  function outline(L, n, t) {
    const mark = (i) => { const c = countIn(L, `${i}|`), f = fbOf(L).filter((x) => x.t === i && x.status !== "done").length; return `${c ? `<span class="m" title="unsaved changes">✎${c}</span>` : ""}${f ? `<span class="f" title="feedback">💬${f}</span>` : ""}`; };
    const mins = L.tasks.reduce((a, x, i) => a + (+val(L, i + 1, -1, "minutes") || 0), 0);
    return `<div class="faint" style="padding:2px 8px 6px;font-size:12px">${L.tasks.length} steps · ${mins} min</div>
      ${L.opening.length ? `<a href="#/lesson/${n}/0" class="${t === 0 ? "on" : ""}"><span class="n"></span><span class="k" style="background:#a855f7"></span><span class="t">Opening story</span>${mark(0)}</a>` : ""}
      ${L.tasks.map((x, i) => `<a href="#/lesson/${n}/${i + 1}" class="${t === i + 1 ? "on" : ""}" title="${(U.KIND[x.stepType] || ["Step"])[0]}"><span class="n">${i + 1}</span><span class="k" style="background:${(U.KIND[x.stepType] || ["", "#999"])[1]}"></span><span class="t" style="${x.outlineOnly ? "color:var(--faint)" : ""}">${U.esc(val(L, i + 1, -1, "title"))}</span>${mark(i + 1)}</a>`).join("")}`;
  }
  function inspector(L, n, t) {
    if (t === 0) return `<h2>Opening story</h2><div style="padding:0 16px" class="muted"><p style="margin-top:0">${L.opening.length} pictures before step 1. Captions set the scene and never say what an AI answered.</p><p class="faint">Edit a caption with ✎ on its screen. In the app today these live in a TypeScript file (<span class="mono">${L.id}-slides.ts</span>); K3 moves them into the lesson file.</p></div>`;
    const x = L.tasks[t - 1];
    const inp = (f, label, ta) => { const v = String(val(L, t, -1, f)); return `<div class="field"><label>${label}${f === "title" ? `<span style="color:${v.length > 23 ? "var(--red)" : "var(--faint)"}">${v.length}/23</span>` : ""}</label>${ta ? `<textarea oninput="A.set(${n},${t},-1,'${f}',this.value)">${U.esc(v)}</textarea>` : `<input value="${U.esc(v)}" oninput="A.set(${n},${t},-1,'${f}',this.value)">`}</div>`; };
    return `<h2>Step ${t}<span class="faint" style="font-weight:500;font-size:12px">${(U.KIND[x.stepType] || ["Step"])[0]}</span></h2><div style="padding:0 16px 16px">
      ${inp("title", "Title")}<div class="two">${inp("minutes", "Minutes")}<div class="field"><label>Step id</label><input value="${x.id}" disabled title="Kept when the title changes: children's progress is saved under it"></div></div>
      ${x.outlineOnly ? `<p class="muted">Claude has planned this step but not written it yet.</p>` : `${inp("teaches", "What it teaches (teacher's rail)", true)}${inp("point0", "Teacher point 1")}${inp("point1", "Teacher point 2")}${!x.beats.length ? inp("instructions", "Instructions on the board", true) : ""}`}
      ${x.revision ? `<p class="faint" style="font-size:12px">Revision ${U.esc(x.revision)}. If you change what this step asks, you can make children who finished it do it again.</p>` : ""}</div>`;
  }
  function canvas(L, n, t) {
    if (t === 0) return `<div class="screens">${L.opening.map((_, b) => screen(L, n, 0, b, L.opening.length, "Opening picture")).join("")}</div>`;
    const x = L.tasks[t - 1], beats = x.beats.length ? x.beats : [null];
    return `<div class="screens"><div class="muted" style="font-size:12px">Step ${t} · ${U.esc(val(L, t, -1, "title"))} · ${(U.KIND[x.stepType] || ["Step"])[0]} · ${val(L, t, -1, "minutes")} min · ${beats.length} screen${beats.length > 1 ? "s" : ""}</div>
      ${beats.map((bt, b) => screen(L, n, t, b, beats.length, bt ? KIND_OF(bt) : x.outlineOnly ? "Planned" : "Lab")).join("")}</div>`;
  }
  function refresh(n, t) { const L = lessonByN(n), a = document.getElementById("lbar"), o = document.getElementById("outline"); if (a) a.innerHTML = lbar(L, n, t); if (o) o.innerHTML = outline(L, n, t); }
  function editorPage(L, n, t) {
    const old = changes(L).filter(([, c]) => c.at < U.ui.loadedAt);
    const banners = (L.draft ? `<div class="banner amber">Example draft, written for this mock. Claude planned 11 steps and ${st.l6 === "continued" ? "has written them all" : "wrote steps 1 to 4, then stopped so you can review before it writes the rest"}. To go on, tell Claude Code: "continue Lesson 6". New id <span class="mono">doodle-l6-wrong-names</span>: the planned id holds an October lesson children may have progress in.${st.l6 === "continued" ? "" : `<a onclick="A.continueL6()" style="cursor:pointer">Simulate: Claude continued</a>`}</div>`
        : `<div class="banner mock">The real Lesson ${n}, read from <span class="mono">client/src/data/projects/${L.id}.json</span>. Your edits and feedback stay in this browser; the benchmark lesson itself is never changed.</div>`)
      + (old.length ? `<div class="banner amber">You left ${old.length} unsaved change${old.length > 1 ? "s" : ""} here on ${U.when(Math.min(...old.map(([, c]) => c.at)))}. They wait until you save or discard them.<a href="#/lesson/${n}/${t}/changes">Review</a></div>` : "");
    return `<div style="display:flex;flex-direction:column;height:100%"><div class="lbar" id="lbar">${lbar(L, n, t)}</div>${banners}
      <div class="editor"><nav class="outline" id="outline">${outline(L, n, t)}</nav><div class="canvas">${canvas(L, n, t)}</div><aside class="inspector">${inspector(L, n, t)}</aside></div></div>`;
  }

  // ── panels and dialogs ───────────────────────────────────────────────────────
  const stepLabel = (L, t) => (t === 0 ? "Opening story" : `Step ${t} · ${U.esc(val(L, t, -1, "title"))}`);
  function changesPanel(L, n, t) {
    const by = {}; changes(L).forEach(([k, c]) => (by[c.t] = by[c.t] || []).push([k, c]));
    const steps = Object.keys(by).map(Number).sort((a, b) => a - b);
    const body = steps.length ? steps.map((s) => `<div class="chg"><div class="ch">${stepLabel(L, s)}<span class="faint" style="margin-left:auto;font-weight:500">${by[s].length}</span></div>${by[s].map(([k, c]) => `<div class="cl"><div class="faint">${c.b >= 0 ? `Screen ${c.b + 1} · ` : ""}${fieldName(c.f)} <a style="float:right;color:var(--accent);cursor:pointer" onclick="A.undo(${n},'${k}')">Undo</a></div><div class="del">${U.esc(c.old)}</div><div class="add">${U.esc(c.val)}</div></div>`).join("")}</div>`).join("")
      : `<p class="muted">No unsaved changes.</p>`;
    return U.side(`Unsaved changes · ${changes(L).length} in ${steps.length} step${steps.length === 1 ? "" : "s"}`, `<p class="faint" style="margin-top:0">Kept until you save or discard them, even if you close the page and come back tomorrow.</p>${body}`, `#/lesson/${n}/${t}`,
      steps.length ? `<span class="btn" onclick="A.discard(${n},${t})">Discard all</span><a class="btn primary" href="#/lesson/${n}/${t}/save" style="margin-left:auto">Save…</a>` : "");
  }
  function saveDialog(L, n, t) {
    const by = {}; changes(L).forEach(([, c]) => (by[c.t] = (by[c.t] || 0) + 1));
    const steps = Object.keys(by).map(Number).sort((a, b) => a - b);
    if (!steps.length) return U.dialog("Nothing to save", `<p class="muted" style="margin:0">Edit a screen (✎) or a step's fields first.</p>`, `<a class="btn" href="#/lesson/${n}/${t}">Close</a>`, `#/lesson/${n}/${t}`);
    const words = changes(L).every(([, c]) => c.f !== "minutes");
    return U.dialog("Save changes", `<div class="muted" style="margin-bottom:8px">Save every step, or only some. Steps you untick stay unsaved.</div>
      ${steps.map((s) => `<label class="radio on" style="align-items:center"><input type="checkbox" name="savestep" value="${s}" checked style="margin:0"><div><b>${stepLabel(L, s)}</b> <span class="faint">${by[s]} change${by[s] > 1 ? "s" : ""}</span></div></label>`).join("")}
      <div class="field" style="margin-top:10px"><label>What changed (for the history)</label><input id="savenote" placeholder="Leave empty to describe it from the steps you save"></div>
      <p class="faint" style="margin:0">${words ? "Words only: children keep their place and their progress." : "Minutes changed: this goes through staging first."} A save makes a draft; nothing is live until it goes to staging and is merged.</p>`,
      `<a class="btn" href="#/lesson/${n}/${t}">Cancel</a><span class="btn primary" onclick="A.save(${n},${t})">Save as draft</span>`, `#/lesson/${n}/${t}`);
  }
  function feedbackPanel(L, n, t) {
    const fb = fbOf(L), open = fb.filter((f) => f.status === "open").length;
    const item = (f) => `<div class="chg"><div class="ch" style="font-weight:500"><span class="tag ${f.status === "done" ? "done" : f.status}">${f.status === "done" ? "Claude answered" : f.status === "sent" ? "Sent to Claude" : "Open"}</span><a href="#/lesson/${n}/${f.t}" style="color:var(--ink)">${stepLabel(L, f.t)} · screen ${f.b + 1}</a></div>
      <div class="cl">${U.esc(f.text)} <span class="faint">· ${f.by}, ${U.when(f.at)}</span></div>
      ${f.reply ? `<div class="cl"><div class="faint">Claude's change · ${fieldName(f.reply.f)}</div><div class="del">${U.esc(f.reply.old)}</div><div class="add">${U.esc(f.reply.val)}</div><div class="faint" style="margin-top:4px">${U.esc(f.reply.note)}</div>
        ${f.accepted === undefined ? `<div class="row" style="justify-content:flex-end;margin-top:6px"><span class="btn sm" onclick="A.acceptFix(${n},'${f.id}',false)">Reject</span><span class="btn sm primary" onclick="A.acceptFix(${n},'${f.id}',true)">Accept</span></div>` : `<div style="margin-top:4px;color:${f.accepted ? "var(--green)" : "var(--red)"}">${f.accepted ? "Accepted into your draft" : "Rejected"}</div>`}</div>` : ""}</div>`;
    return U.side(`Feedback for Claude · ${fb.length}`, `<p class="faint" style="margin-top:0">Leave feedback on any screen with 💬. Claude reads it through the Studio MCP and answers with a change you accept or reject, screen by screen. The first item is an example of an answer.</p>${fb.map(item).join("") || `<p class="muted">No feedback yet.</p>`}`, `#/lesson/${n}/${t}`,
      open ? `<span class="btn primary" onclick="A.sendFb(${n})" style="margin-left:auto">Send ${open} to Claude</span>` : "");
  }
  function versionsPanel(L, n, t) {
    const ds = st.drafts[L.id] || [];
    const drafts = ds.map((d) => `<div class="li" style="padding:9px 0;border-bottom:1px solid var(--line2)"><span class="mono ink">${d.id}</span><div class="grow"><div>${U.esc(d.note)}</div><div class="faint">${d.who} · ${U.when(d.at)} · ${d.count} change${d.count > 1 ? "s" : ""}</div></div><span class="tag amber">${d.pr ? "PR open" : "not live"}</span></div>`).join("");
    const real = L.versions.map((v) => `<div class="li" style="padding:9px 0;border-bottom:1px solid var(--line2)"><span class="mono ink">${v.sha}</span><div class="grow"><div>${U.esc(v.subject)}</div><div class="faint">${U.esc(v.who)} · ${v.date}</div></div>${L.draft ? "" : `<a class="btn sm" target="_blank" href="https://github.com/loadingpeacefully/class-lab/commit/${v.sha}">Commit</a>`}</div>`).join("");
    return U.side("Versions", `${drafts ? `<div class="faint" style="margin-bottom:4px">Your saved drafts</div>${drafts}<div style="height:14px"></div>` : ""}<div class="faint" style="margin-bottom:4px">${L.draft ? "Claude's drafts" : "The lesson file's real history (git)"}</div>${real}`, `#/lesson/${n}/${t}`,
      ds.length && !ds[0].pr ? `<a class="btn primary" href="#/lesson/${n}/${t}/stage" style="margin-left:auto">Send to staging</a>` : "");
  }
  function codePanel(L, n, t) {
    const raw = t === 0 ? { opening: L.opening } : L.tasks[t - 1].raw || L.tasks[t - 1];
    const json = JSON.stringify(raw, null, 2).split("\n");
    const shown = json.slice(0, 160).map((l) => `<div>${U.esc(l)}</div>`).join("") + (json.length > 160 ? `<div class="faint">… ${json.length - 160} more lines</div>` : "");
    const file = t === 0 ? `client/src/data/projects/${L.id}-slides.ts` : `client/src/data/projects/${L.id}.json`;
    return `<a class="scrim" href="#/lesson/${n}/${t}"></a><aside class="side" style="width:620px"><div class="sh2"><div><b>Code · ${stepLabel(L, t)}</b><div class="faint mono" style="font-size:11px;margin-top:2px">${file}${t ? ` · tasks[${t - 1}]` : ""}</div></div><a class="close" href="#/lesson/${n}/${t}">✕</a></div>
      <div class="sb2"><div class="code" style="padding:8px 0">${shown}</div><p class="faint">${L.draft ? "Claude writes this file on its draft branch." : "The real file today. Unsaved edits are not in it; saved drafts are written into it on a branch when they go to staging."}</p></div>
      <div class="sf">${L.draft ? `<span class="btn off">Open on GitHub (draft PR)</span>` : `<a class="btn" target="_blank" href="https://github.com/loadingpeacefully/class-lab/blob/claude/relaxed-galileo-vspgn/${file}">Open on GitHub</a>`}<span class="btn">Edit JSON (admins)</span></div></aside>`;
  }
  function stageDialog(L, n, t) {
    const d = st.drafts[L.id] || [];
    return U.dialog("Send to staging", `<p style="margin:0 0 10px">${d.length} saved draft${d.length === 1 ? "" : "s"} go into one pull request to <span class="mono">staging</span>:</p>
      <ol style="margin:0 0 10px;padding-left:18px;line-height:1.7"><li>The Studio writes <span class="mono">${L.id}.json</span> on a branch and opens the PR.</li><li>CI runs <span class="mono">pnpm validate:lessons</span>, typecheck and build.</li><li>You play it on the staging app as a child and as a teacher, then merge.</li><li>A second PR takes it to production. You merge; it is live.</li></ol>
      <p class="faint" style="margin:0">${L.draft ? "" : "Mock only: the real Lessons 1-5 are the benchmark and are not changed."}</p>`, `<a class="btn" href="#/lesson/${n}/${t}">Cancel</a><span class="btn primary" onclick="A.stage(${n},${t})">Open pull request</span>`, `#/lesson/${n}/${t}`);
  }

  // ── routes ───────────────────────────────────────────────────────────────────
  SCREENS.lesson = { render(rest) {
    const n = +rest[0] || 2, L = lessonByN(n); if (!L) return "";
    const t = rest[1] === undefined ? (L.opening.length ? 0 : 1) : Math.min(+rest[1] || 0, L.tasks.length), panel = rest[2];
    if (panel === "edit" && !U.ui.editing) U.ui.editing = `${t}|0`;
    const crumbs = [["Modules", "#/modules"], [B.module.title, "#/module"], [`Lesson ${n}`]];
    const layer = { changes: changesPanel, save: saveDialog, feedback: feedbackPanel, versions: versionsPanel, code: codePanel, stage: stageDialog }[panel];
    return { under: editorPage(L, n, t), layer: layer ? layer(L, n, t) : "", crumbs };
  } };
  SCREENS.play = { render(rest) {
    const n = +rest[0] || 2, L = lessonByN(n);
    const seq = L.opening.map((_, b) => [0, b, "Opening story"]).concat(...L.tasks.map((x, i) => (x.beats.length ? x.beats : [null]).map((_, b) => [i + 1, b, `Step ${i + 1} · ${val(L, i + 1, -1, "title")}`])));
    const i = Math.min(U.ui.play, seq.length - 1), [t, b, where] = seq[i];
    return { under: editorPage(L, n, t), crumbs: [["Modules", "#/modules"], [B.module.title, "#/module"], [`Lesson ${n}`], ["Play"]],
      layer: `<div class="player"><div class="bar2"><b>${U.esc(L.title)}</b><span style="opacity:.7">${U.esc(where)} · ${i + 1} of ${seq.length}</span><span style="margin-left:auto"></span><span class="btn sm" onclick="A.play(-1)">← Back</span><span class="btn sm primary" onclick="A.play(1)">Next →</span><a class="btn sm" href="#/lesson/${n}/${t}">Close</a></div>
        <div class="stage"><div class="screen">${view(L, t, b)}</div></div><div style="color:#c9cbd6;font-size:12px">The words and pictures in order. Boards and coded pictures play in the real player.</div></div>` };
  } };
})();
