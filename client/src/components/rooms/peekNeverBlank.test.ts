// The teacher's preview must never be blank (docs/teacher-preview/PLAN.md). When a
// step has no saved work to draw, the panel shows the step's own words; this
// proves every step of every lesson HAS words to show, and a kind label.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { answersForStep, fileLabel, liveIsCarriedOver, lookingAtOf, plainText, stepKind, stepSnapshot } from "./PeekWorkViews.tsx";

const dir = join(dirname(fileURLToPath(import.meta.url)), "../../data/projects");
const lessons = readdirSync(dir)
  .filter((f) => f.endsWith(".json") && f !== "index.json")
  .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as { id: string; sidebarMode?: string; tasks?: Record<string, any>[] });

test("every step of every lesson has words for the teacher's fallback view", () => {
  const empty: string[] = [];
  let steps = 0;
  for (const l of lessons) {
    for (const t of l.tasks ?? []) {
      steps += 1;
      const look = lookingAtOf(t);
      const heading = look?.heading ?? t.title;
      const body = look?.text ?? (typeof t.instructions === "string" ? t.instructions : undefined);
      if (!heading?.trim() || !body?.trim()) empty.push(`${l.id}/${t.id}`);
    }
  }
  assert.ok(steps > 500, `read ${steps} steps`);
  assert.deepEqual(empty, [], `steps with nothing to show: ${empty.join(", ")}`);
});

test("every step gets a plain kind label, never empty", () => {
  for (const l of lessons) {
    for (const t of l.tasks ?? []) {
      const kind = stepKind({ id: t.id, title: t.title, stepType: t.stepType, stageType: t.stageType }, {
        codeLab: l.sidebarMode === "codeLab",
        hasBlocks: false,
        quiz: t.stepType === "checkpoint",
      });
      assert.ok(kind.trim().length > 0, `${l.id}/${t.id}`);
    }
  }
});

test("the fallback reads both lesson shapes: theory title/body, and a first beat", () => {
  assert.deepEqual(lookingAtOf({ theory: { title: "Every **hero**", body: "A  pipeline" } }), { heading: "Every hero", text: "A pipeline" });
  assert.deepEqual(lookingAtOf({ theory: { beats: [{ explainer: { term: "Make a variable", text: "A **box**" } }] } }), { heading: "Make a variable", text: "A box" });
  assert.equal(lookingAtOf({}), undefined);
});

test("the step's first words and its task are shown once when they say the same thing", async () => {
  const { sameWords } = await import("./PeekWorkViews.tsx");
  assert.equal(sameWords("Sort the Lab queue: name each card.", "**Sort the Lab queue**: name each card!"), true);
  assert.equal(sameWords("A variable is a box you name.", "Make one named power, then shoot."), false);
  assert.equal(sameWords(undefined, "x"), false);
});

// ── False data (G1-5 blocks stress test, 2026-10-29) ──────────────────────

test("a quiz answer from one lesson never shows on another lesson's step with the same id", () => {
  // tiny lessons all call their checks "quick-check"; the child took L1's, not L2's
  const ids = lessons.flatMap((l) => (l.tasks ?? []).map((t) => `${l.id}/${t.id}`));
  const shared = ids.filter((x) => x.endsWith("/quick-check")).length;
  assert.ok(shared > 1, `${shared} lessons share the step id quick-check`);
  const events = [
    { payload: { projectId: "tiny-l1-signal", taskId: "quick-check", beatIndex: 0, correct: true, optionLabel: "A" } },
    { payload: { projectId: "tiny-l1-signal", taskId: "quick-check", beatIndex: 0, correct: false, optionLabel: "B" } },
    { payload: { projectId: "tiny-l1-signal", taskId: "quick-check", beatIndex: 1, correct: true, optionLabel: "C" } },
  ];
  assert.deepEqual(answersForStep(events, "tiny-l2-kitchen", "quick-check"), [], "L2's untaken check stays empty");
  const l1 = answersForStep(events, "tiny-l1-signal", "quick-check");
  assert.deepEqual(l1.map((a) => [a.beatIndex, a.optionLabel]), [[0, "B"], [1, "C"]], "last answer per question wins");
  assert.deepEqual(answersForStep([{ payload: { taskId: "quick-check", beatIndex: 0 } }], "tiny-l1-signal", "quick-check"), [], "an answer with no lesson is not guessed");
  assert.deepEqual(answersForStep(events, null, "quick-check"), [], "no lesson known yet, nothing shown");
});

test("a fast wrong-then-right answer that lands out of order still shows right", () => {
  // staging 2026-11-15, doodle-l2 final-check q2: "try 2 right" was saved a moment before "try 1 wrong"
  const at = (attempt: number, correct: boolean) => ({ payload: { projectId: "doodle-l2-make-examples", taskId: "final-check", beatIndex: 2, attempt, correct } });
  const [raced] = answersForStep([at(2, true), at(1, false)], "doodle-l2-make-examples", "final-check");
  assert.equal(raced.correct, true, "an earlier try does not overwrite a later right answer");
  assert.equal(raced.attempt, 2);
  const [inOrder] = answersForStep([at(1, false), at(2, true)], "doodle-l2-make-examples", "final-check");
  assert.equal(inOrder.correct, true);
  const [retake] = answersForStep([at(1, false), at(2, true), at(1, true)], "doodle-l2-make-examples", "final-check");
  assert.equal(retake.correct, true, "a retake still ends right");
});

const ws = (...blocks: Record<string, unknown>[]) => ({ blocks: { languageVersion: 0, blocks } });

test("a step the child only arrowed past does not show an earlier step's program", () => {
  // world-cup-penalties: worked step 3, arrowed 4 -> 11; every save stamped step 3's blocks
  const step3 = ws({ type: "event_when_flag_clicked", id: "a1", x: 40, y: 40, next: { block: { type: "kick_left", id: "a2" } } });
  const order = ["s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10"];
  const blocksByTask: Record<string, unknown> = { s3: step3, s5: step3, s6: step3, s7: step3, s8: step3, s10: step3 };
  const p = { blocksByTask, attempts: { s3: 2 }, won: new Set(["s3"]), done: new Set<string>(), order };
  assert.equal(stepSnapshot("s3", p), step3, "the worked step keeps its snapshot");
  for (const id of ["s5", "s6", "s7", "s8", "s10"]) assert.equal(stepSnapshot(id, p), null, `${id} shows its words, not step 3's program`);
  // the same program saved again with fresh block ids and a new position is still a copy
  const moved = ws({ type: "event_when_flag_clicked", id: "zz", x: 300, y: 9, next: { block: { type: "kick_left", id: "yy" } } });
  assert.equal(stepSnapshot("s5", { ...p, blocksByTask: { ...blocksByTask, s5: moved } }), null, "ids and positions don't make it new work");
  assert.equal(stepSnapshot("s5", { ...p, attempts: { s5: 1 } }), step3, "once they run a step, its blocks are theirs");
  assert.equal(stepSnapshot("s6", { ...p, done: new Set(["s6"]) }), step3, "a finished step keeps its snapshot");
  assert.equal(stepSnapshot("s9", p), null, "no snapshot at all, nothing shown");
});

test("going BACK through steps does not hide the work the child built later (G1-5 finding A)", async () => {
  const { mergedStepMap } = await import("./PeekWorkViews.tsx");
  // world-cup: built the kit on s11, then arrowed back to s4; the server stamped
  // s11's kit on s4..s10, while the child's own per-step map holds each step's canvas
  const kit = ws({ type: "event_when_flag_clicked", next: { block: { type: "paint_kit", next: { block: { type: "paint_number" } } } } });
  const s3 = ws({ type: "event_when_flag_clicked", next: { block: { type: "kick_left" } } });
  const order = ["s2", "s3", "s4", "s5", "s10", "s11"];
  const server = { s2: s3, s3, s4: kit, s5: kit, s10: kit, s11: kit };
  const child = { s3, s10: ws({ type: "event_when_flag_clicked", next: { block: { type: "read_keeper" } } }), s11: kit };
  const p = { attempts: { s2: 2 }, won: new Set(["s2"]), done: new Set<string>(), order };
  assert.equal(stepSnapshot("s11", { ...p, blocksByTask: server }), null, "server map alone: the kit looks like a copy of s10 and is hidden (the bug)");
  const merged = mergedStepMap(server, child);
  assert.equal(stepSnapshot("s11", { ...p, blocksByTask: merged }), kit, "with the child's own map the kit on s11 is theirs");
  assert.equal(stepSnapshot("s5", { ...p, blocksByTask: merged }), null, "the stamped copy on s5 stays hidden");
  assert.notEqual(stepSnapshot("s2", { ...p, blocksByTask: merged }), null, "a solved step only the server map holds still shows");
});

test("rows saved before the stamping fix: a server-only copy on a step the child only passed stays hidden (G1-5 B3 verify)", async () => {
  const { mergedStepMap, liveCanvasIsAnotherStep } = await import("./PeekWorkViews.tsx");
  // tiny-l6: built on s9, arrowed back to s6; the old server stamped s9's program on s6..s8.
  // s9's program differs from s5's, so the copy rule alone cannot catch it.
  const s5 = ws({ type: "event_when_flag_clicked", next: { block: { type: "move" } } });
  const s9 = ws({ type: "event_when_flag_clicked", next: { block: { type: "set_var", next: { block: { type: "loop" } } } } });
  const order = ["s5", "s6", "s7", "s8", "s9"];
  const server = { s5, s6: s9, s7: s9, s8: s9, s9 };
  const child = { s5, s9 };
  const p = { attempts: { s5: 1, s9: 2 }, won: new Set<string>(), done: new Set<string>(), order };
  const worked = (id: string) => (p.attempts as Record<string, number>)[id] > 0;
  const map = mergedStepMap(server, child, worked);
  assert.equal(stepSnapshot("s6", { ...p, blocksByTask: map }), null, "s6 (only passed) shows its words, not s9's program");
  assert.equal(stepSnapshot("s9", { ...p, blocksByTask: map }), s9);
  assert.equal(stepSnapshot("s5", { ...p, blocksByTask: map }), s5);
  // a lesson with no per-step map keeps every server entry (its rules still apply)
  assert.ok("s6" in mergedStepMap(server, undefined, worked));
  // the live canvas named as another step's: the child just moved
  assert.equal(liveCanvasIsAnotherStep("s12", "s11", { s11: {} }), true, "world-cup live #12 with s11's kit");
  assert.equal(liveCanvasIsAnotherStep("s12", "s12", { s11: {} }), false);
  assert.equal(liveCanvasIsAnotherStep("s5", undefined, { s3: {} }), true, "older saves: falls back to the map test");
});

test("work the child built but never ran IS shown (workshop boards cost money to play)", () => {
  const prev = ws({ type: "event_when_flag_clicked", next: { block: { type: "move_right" } } });
  const built = ws({ type: "event_when_flag_clicked", next: { block: { type: "move_right", next: { block: { type: "jump" } } } } });
  const order = ["s4", "s5"];
  const p = { blocksByTask: { s4: prev, s5: built }, attempts: {}, won: new Set<string>(), done: new Set<string>(), order };
  assert.equal(stepSnapshot("s5", p), built, "half-built, never-run program on step 5 stays visible");
  assert.equal(stepSnapshot("s4", p), prev, "the first saved step has nothing before it to copy");
});

test("an untouched step (its starter, or a bare start block) shows the step's words", () => {
  const hat = ws({ type: "event_when_flag_clicked", id: "h", x: 40, y: 40 });
  const starter = ws({ type: "event_when_whistle", x: 40, y: 40, next: { block: { type: "aim_left" } } });
  const p = { attempts: {}, won: new Set<string>(), done: new Set<string>(), order: ["s1", "s2"] };
  assert.equal(stepSnapshot("s1", { ...p, blocksByTask: { s1: hat } }), null, "only 'when green flag clicked'");
  const webSeed = ws({ type: "web_page", fields: { TITLE: "My planner" } }, { type: "web_style" }, { type: "web_script" });
  assert.equal(stepSnapshot("s1", { ...p, blocksByTask: { s1: webSeed } }), null, "the web canvas's empty page, style and script");
  assert.equal(stepSnapshot("s2", { ...p, blocksByTask: { s2: { ...starter } }, starter }), null, "the step's own starter blocks");
  const changed = ws({ type: "event_when_whistle", next: { block: { type: "aim_right" } } });
  assert.equal(stepSnapshot("s2", { ...p, blocksByTask: { s2: changed }, starter }), changed, "a changed starter is their work");
});

// ── Batch 2: no false labels, no raw text (G1-5 stress test gaps 7-9, 19, 22) ──

const asPeek = (t: Record<string, any>) => ({
  id: t.id, title: t.title, stepType: t.stepType, stageType: t.stageType,
  blockCanvas: !!t.blockCanvas, boardKind: t.stageConfig?.mode ?? t.stageConfig?.kind, language: t.language,
  form: t.cta?.action === "character-sheet",
});
const lessonById = Object.fromEntries(lessons.map((l) => [l.id, l]));
const kindOf = (lessonId: string, taskId: string) => {
  const l = lessonById[lessonId];
  const t = l.tasks!.find((x) => x.id === taskId)!;
  return stepKind(asPeek(t), { codeLab: l.sidebarMode === "codeLab", hasBlocks: true, quiz: false });
};

test("block building is called BlockLab, even inside a code lesson or a 'teach' step", () => {
  for (const id of ["build-form", "build-list"]) assert.equal(kindOf("planner-blocks", id), "BlockLab", `planner ${id}`);
  const l8 = lessons.find((l) => l.id.startsWith("doodle-l8"))!;
  for (const t of (l8.tasks ?? []).filter((x) => x.stageType === "world")) {
    assert.equal(kindOf(l8.id, t.id), "BlockLab", `${l8.id}/${t.id}`);
  }
});

test("Doodle choice boards are not called a drawing bench", () => {
  const l3 = lessons.find((l) => l.id === "doodle-l3-tester")!; // the legacy tester (doodle-l3-how-it-answers also starts "doodle-l3")
  const choice = (l3.tasks ?? []).filter((x) => ["claim", "question", "nexttest"].includes(x.stageConfig?.mode));
  const draw = (l3.tasks ?? []).filter((x) => x.stageConfig?.mode === "test");
  assert.equal(choice.length, 3, "doodle-l3 has its claim, question and next-test boards");
  assert.ok(draw.length > 0, "doodle-l3 has a test bench");
  for (const t of choice) assert.equal(kindOf(l3.id, t.id), "Choice board", `${l3.id}/${t.id}`);
  for (const t of draw) assert.equal(kindOf(l3.id, t.id), "Drawing bench", `${l3.id}/${t.id}`);
  const l1 = lessons.find((l) => l.id === "doodle-l1-two-jobs")!; // the legacy Lesson 1 (doodle-l1-meet-ai also starts "doodle-l1")
  const practice = (l1.tasks ?? []).filter((x) => x.stageConfig?.mode === "practice");
  assert.ok(practice.length > 3);
  for (const t of practice) assert.equal(kindOf(l1.id, t.id), "Practice board", `${l1.id}/${t.id}`);
});

test("no step of any lesson shows raw markdown or a word cut in half", () => {
  const raw: string[] = [];
  const cut: string[] = [];
  for (const l of lessons) {
    for (const t of l.tasks ?? []) {
      const look = lookingAtOf(t);
      for (const s of [look?.heading, look?.text, plainText(typeof t.instructions === "string" ? t.instructions : undefined)]) {
        if (!s) continue;
        if (/^#{1,6}\s|\[\[|!\[|```|\*\*/m.test(s)) raw.push(`${l.id}/${t.id}: ${s.slice(0, 50)}`);
      }
      // shortened text always says so with "…"
      const theory = t.theory as { body?: string; beats?: Record<string, any>[] } | undefined;
      const src = theory?.body ?? theory?.beats?.[0]?.explainer?.text ?? theory?.beats?.[0]?.caption ?? theory?.beats?.[0]?.say ?? theory?.beats?.[0]?.text;
      const full = plainText(typeof src === "string" ? src : undefined);
      if (look?.text && full && full !== look.text && !look.text.endsWith("…")) cut.push(`${l.id}/${t.id}: …${look.text.slice(-30)}`);
    }
  }
  assert.deepEqual(raw, [], `raw markup:\n${raw.join("\n")}`);
  assert.deepEqual(cut, [], `cut mid-sentence without "…":\n${cut.join("\n")}`);
  assert.equal(plainText("Made Robo think with a loop and a choice", 22), "Made Robo think with…");
  assert.equal(plainText("## Heading\n[[figure:x]] Look ![a](b.png){full} at [this](u) **now**"), "Heading Look at this now");
});

test("file names match the child's editor, and a just-opened live step is not shown with old blocks", () => {
  assert.equal(fileLabel("say-hello"), "say-hello.py");
  assert.equal(fileLabel("make-it", "javascript"), "make-it.js");
  assert.equal(fileLabel("code:notes.py"), "notes.py");
  assert.equal(fileLabel("index.html"), "index.html");
  // tiny-l7: per-step canvases for steps 3-4, the child just opened step 5
  assert.equal(liveIsCarriedOver("three-rows-across", { "loop-in-a-loop": {}, "climb-taller-rows": {} }), true);
  assert.equal(liveIsCarriedOver("three-rows-across", { "three-rows-across": {}, "loop-in-a-loop": {} }), false);
  // Times-Table Machine / Planner carry one canvas forward: no per-step map
  assert.equal(liveIsCarriedOver("ten-lines-in-one", undefined), false);
  assert.equal(liveIsCarriedOver("ten-lines-in-one", {}), false);
});

test("blocks only show where the child can build blocks; code files only where they belong", async () => {
  const { hasBlockSurface, filesForStep } = await import("./PeekWorkViews.tsx");
  const planner = lessonById["planner-blocks"];
  const t = (id: string) => asPeek(planner.tasks!.find((x) => x.id === id)!);
  assert.equal(hasBlockSurface(t("design")), false, "planner 'Design your planner' is a form");
  assert.equal(hasBlockSurface(t("build-form")), true);
  // every step that carries blocks in its lesson file has a block surface
  for (const l of lessons) for (const x of l.tasks ?? []) {
    if (x.solutionBlocks || x.starterBlocks) assert.ok(hasBlockSurface(asPeek(x)), `${l.id}/${x.id}`);
  }
  const order = ["intro", "f1", "read", "f2"];
  const keys = ["f1", "f2", "code:notes.py"];
  assert.deepEqual(filesForStep(keys, { id: "read", title: "", stepType: "learn" }, order), ["f1", "code:notes.py"], "no later file");
  assert.deepEqual(filesForStep(keys, { id: "intro", title: "", stepType: "story" }, order), [], "none on a story page");
  assert.deepEqual(filesForStep(["index.html", "style.css"], { id: "read", title: "" }, order), ["index.html", "style.css"], "project files belong everywhere");
});

test("a step that saves the child's choices names them (planner form, World Cup pickers, hero sheet)", async () => {
  const { choiceFieldsOf } = await import("./PeekWorkViews.tsx");
  const of = (lessonId: string, taskId: string) => choiceFieldsOf(lessonById[lessonId].tasks!.find((x) => x.id === taskId)!);
  assert.deepEqual(of("planner-blocks", "design").map((f) => [f.key, f.kind]), [["planner_title", "text"], ["theme_color", "colour"], ["first_item", "text"]]);
  assert.deepEqual(of("world-cup-penalties", "kickoff").map((f) => f.key), ["strikerSheet", "keeperSheet", "stadiumBg"]);
  assert.ok(of("hero-comic-studio", lessonById["hero-comic-studio"].tasks![0].id).some((f) => f.key === "hero_name"));
  assert.deepEqual(of("planner-blocks", "build-form"), [], "a block step saves no choices");
});

test("the Doodle bench never credits the child with Concy's work", async () => {
  const { doodleBench } = await import("./doodleBench.ts");
  const card = (id: string, source: string, drawnAs: string, cls: string | null = "circle") =>
    ({ id, lessonId: "L", createdAt: 1, source, drawnAs, intendedClassId: cls }) as any;
  const ledger = {
    v: 1, lessonId: "L", seq: 9, datasetVersions: [], trials: [], evidence: [], changes: [], programs: [],
    guestSessions: [], artifactEvents: [], audits: [], tricky: [],
    modelVersions: [{ id: "m1", lessonId: "L", createdAt: 1, datasetId: "d1", k: 3, classOrder: [], source: "prepared" }],
    cards: [
      card("p1", "prepared", "train"), card("p2", "prepared", "train", "triangle"),
      card("x1", "prepared", "practice"), card("x2", "prepared", "practice"), card("x3", "prepared", "practice"),
      card("t1", "child", "test"), card("t2", "child", "test"), card("t3", "child", "outside", null),
    ],
  } as any;
  const v = doodleBench(ledger, null)!;
  assert.equal(v.taught, "prepared", "doodle-l1: only Concy's prepared model, so not 'taught in this lesson'");
  assert.equal(v.tests, 3, "the child drew 3 test drawings; the 3 practice cards are Concy's");
  assert.equal(v.trained, 0, "none of the tray cards are the child's");
  assert.equal(v.preparedGroups.size, 2, "Concy's ready-made cards are shown apart");
  const earlier = { "doodle-l2-teach-it": { doodle: { modelVersions: [{ source: "child" }] } } };
  assert.equal(doodleBench(ledger, null, earlier)!.taught, "earlier", "taught in L2, so not 'not taught' in L3");
  ledger.modelVersions.push({ ...ledger.modelVersions[0], id: "m2", source: "child" });
  assert.equal(doodleBench(ledger, null)!.taught, "child");
});
