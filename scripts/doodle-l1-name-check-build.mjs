/**
 * Builds client/src/data/projects/doodle-l1-name-check.json (paid Doodle L1).
 * Source of truth: docs/ai-studio/g1-2/doodle-l1-name-check/MANUSCRIPT-REBUILD-2026-11-07.md
 * (the rebuild after Suneet rejected the 4 November preview), with the opening
 * (Steps 1-5) replaced by OPENING-PROPOSAL-2026-11-08.md §5 and §10. The JSON is the
 * deliverable; edit HERE, rerun, then `pnpm validate:lessons` (its copy-truth
 * gate pins every model claim against the real prepared model).
 *
 *   node scripts/doodle-l1-name-check-build.mjs [out.json]
 *
 * Task ids are stable on purpose (saved progress is keyed on them), even where a
 * step's content changed: Step 9 keeps `same-name-different-look` for the sign,
 * Step 4 keeps `be-the-namer` for "You and the picture AI". `inspect-one-guess`
 * was cut on 9 November (its run-and-check moved into Step 4).
 */
import { writeFileSync } from "node:fs";
const OUT = process.argv[2] ?? new URL("../client/src/data/projects/doodle-l1-name-check.json", import.meta.url);
const REV = "doodle-l1-name-check-2026-11";
// This branch (codex/doodle-l1-staging-preview) publishes the lesson for an
// ISOLATED staging preview only. A production PR must ship "teacher-preview".
const STATUS = "published";
const CLASSES = [{ id: "circle", label: "Circle", emoji: "⭕" }, { id: "triangle", label: "Triangle", emoji: "🔺" }];
const B = "/tiny/doodle/beats/", D = "/tiny/doodle/diagrams/";

/** A teaching slide: a short line above a coded diagram (never text on art). */
const learn = (term, text, image, imageDescription, extra = {}) => { const { say, ...ex } = extra; return { type: "concept", ...(say ? { say } : {}), explainer: { term, text, image: D + image, layout: "stack", ...ex }, imageDescription }; };
/** A live diagram the app draws from the real pack and a real classify run. */
const live = (term, text, diagram, imageDescription, extra = {}) => { const { say, ...ex } = extra; return { type: "concept", ...(say ? { say } : {}), explainer: { term, text, diagram, layout: "stack", ...ex }, imageDescription }; };
/** A diagram scene with no term: the line sits above the drawing (stack slide). */
const scene = (image, text, say, imageDescription) => ({ type: "concept", say, explainer: { text, image, layout: "stack" }, imageDescription });
/** A story picture, the production treatment (doodle-l1-two-jobs): full-bleed art,
 *  one-line caption in the bottom band, Concy's line in the bubble. */
const story = (image, caption, say, imageDescription) => ({ type: "story", image, caption, say, activityLayout: true, imageDescription });
/** Learn 5's "your turn" drawing: a new round drawing, never presented as hers. */
const LEARN_CIRCLE = "doodle-l1-name-check/l1n-intro-circle";
const LEARN_TRIANGLE = "doodle-l1-name-check/l1n-guest-triangle";
const q = (concept, level, caption, reveal, options, image, imageDescription) => ({ type: "question", concept, level, caption, say: "Take your time. Look at the picture.", reveal, options, submit: "confirm", readAloud: true, ...(image ? { image: D + image, imageDescription } : {}) });
const opt = (label, feedback, correct) => ({ label, feedback, ...(correct ? { correct: true } : {}) });
const puzzle = (l1Puzzle) => ({ stageType: "doodle", stageConfig: { mode: "practice", l1Puzzle, classes: CLASSES, activityLayout: true } });

const tasks = [
  // ── 1 · Intro (Story): her drawing needs a name sign. No AI answer yet: the
  //    child meets the picture AI's way in Learn and finds her drawing's answer in Studio.
  { id: "welcome-to-the-booth", title: "The Picture Booth", stepType: "intro", stageType: "teach", estimatedMinutes: 3, conceptIds: ["teaching-example"],
    instructions: "Meet the girl and her drawing. Say what you would call it.",
    teacherNote: "Three minutes, three pictures, you advance them. Concy is the helper. The picture AI is the wooden box with the screen. Picture 3: let the child say their own name for her drawing; every idea is fine. Do not settle it; the whole lesson builds to her sign. Nothing here is graded or saved.",
    theory: { title: "The Picture Booth", body: "", beats: [
      story(B + "l1-the-invitation.jpg", "Concy's booth has a picture AI.", "It gives drawings a name!", "Concy floats beside the wooden picture AI box at the booth; two trays of picture cards sit beside it"),
      story(B + "l1-guest-arrives.jpg", "A girl wants a name sign for her drawing.", "What did she bring?", "The girl with the lavender bow arrives at the booth holding a drawing with its back to us; Concy waves"),
      story(B + "l1-guest-beside-cards.jpg", "What would you call her drawing?", "Say your idea out loud!", "The girl points at her drawing, a wide rounded box, laid beside six picture cards; Concy watches; no name is shown"),
    ] } },

  // ── 2 · Learn: a person's rule, then the picture AI's way, modelled (I do) then tried (we do)
  { id: "picture-name-clue", title: "How the AI picks a name", stepType: "teach", stageType: "teach", estimatedMinutes: 6, conceptIds: ["teaching-example", "ai-vs-rule-based"], introducesConcept: "teaching-example",
    instructions: "See how the picture AI picks a name. Point first, then see the card.",
    teacherNote: "Six minutes, five slides. Slide 1: say the rule together. Slide 2: count three Circle cards and three Triangle cards. Slide 3: you model it. The child points to a Circle card or a Triangle card first, then you press Show the card. Do not ask for the exact card: the three closest cards are nearly a tie. Slide 4: which way is the child's, which is the picture AI's? Slide 5: the child's turn, the same moves. Nothing is recorded.",
    theory: { title: "How the AI picks a name", body: "", beats: [
      learn("You use a rule", "Three pointy corners: Triangle. Round, no corners: Circle.", "l1n-person-rule.svg", "A person's rule in two rows: three pointy corners means Triangle; round with no corners means Circle", { say: "Say the rule with me." }),
      live("The picture AI has no rule", "It has six cards. People named them.", "doodle-l1-cards:names", "The picture AI's six cards with their names: three Circle cards and three Triangle cards", { say: "Count the Circle cards." }),
      live("Watch the picture AI", "A new drawing comes in. Which looks more like it: a Circle card or a Triangle card?", `doodle-l1-match:${LEARN_TRIANGLE}`, "A new triangle drawing above the six numbered cards; after the press, the card the picture AI really matched is marked",
        { say: "Point first!", reveal: { label: "Show the card", text: "Card 5 looks the most like it. Card 5 is named Triangle. So the picture AI says Triangle.", replacesText: true } }),
      live("Two ways, same name", "You count corners. The picture AI borrows a card's name.", "doodle-l1-two-ways", "The same new drawing named two ways: a person counts its corners; the picture AI uses the named card it matched", { say: "Which way is yours?" }),
      live("Your turn", "Which looks more like this drawing: a Circle card or a Triangle card? Point first.", `doodle-l1-match:${LEARN_CIRCLE}`, "A new round drawing above the six numbered cards; after the press, the card the picture AI really matched is marked",
        { reveal: { label: "Show the card", text: "Card 2. Its name is Circle. So the picture AI says Circle.", replacesText: true } }),
    ] } },

  // ── 3 · Unplugged: teacher and ONE child on video act out both jobs
  { id: "paper-partners", title: "Play both jobs", stepType: "unplugged", stageType: "teach", estimatedMinutes: 5, conceptIds: ["teaching-example", "ai-vs-rule-based"],
    instructions: "Draw on paper and show your teacher. Your teacher plays the picture AI. You check. Then switch jobs.",
    handsOnOffScreen: { leaves: "one learner drawing and one teacher drawing, each named by the player acting as the picture AI and checked by the other" },
    teacherNote: "Five minutes on the one-to-one video call. Hold up one Circle card and one Triangle card (paper or the shared board). Round 1: the student draws a circle or a triangle and shows it. You play the picture AI: do NOT count, just point to the more alike card and say its name. The student checks with the rule and a hand signal. Round 2, switch jobs: you draw a wide rounded box like the visitor's. The student plays the picture AI and must pick a card. You check with the rule: 'Neither card is just right. What should a person say?' If paper does not show on camera, draw on the shared board. Nothing here is saved by the app.",
    theory: { title: "Play both jobs", body: "", beats: [
      scene(D + "l1n-video-call-draw.svg", "Draw a circle or a triangle on paper. Hold it up. Your teacher plays the picture AI.", "Draw. Show. Listen!", "On the video lesson, the student holds up a drawing; the teacher sees it"),
      learn("Check, then switch", "Now you check. Point to your clue. Does the name fit? Then switch: your teacher draws, and you are the picture AI.", "l1n-paper-steps.svg", "Four moves on the video call: draw, show, pick the more alike named card, then check the clue"),
    ] } },

  // ── 4 · Studio A: the child names with a rule, then runs the real picture AI and compares
  //    (the id is kept: saved progress is keyed on it)
  { id: "be-the-namer", title: "You and the picture AI", stepType: "practice", track: "core", estimatedMinutes: 7, conceptIds: ["teaching-example", "ai-vs-rule-based"], ...puzzle("namer"),
    instructions: "Name each drawing with your rule and tap a clue. Then run the picture AI and compare.",
    success: "Three drawings named with a clue, three real runs, and Same or Different on her drawing.",
    teacherKey: { teaches: "A person names with a rule; the picture AI borrows the name of the most alike card." },
    teacherNote: "Seven minutes. For each drawing the child names it with the rule, taps a clue, then runs the picture AI. The real results: the circle gets Circle from card 2; the triangle gets Triangle from card 5; her drawing gets Circle from card 2. On the first two the row shows Same. On her drawing the child taps Same or Different. Not sure with a flat-side clue is honest, and then the picture AI's Circle is Different. A mark snaps to the nearest line or corner and the board says what is really there. The next step explains the split; do not settle her sign yet.",
    hints: ["Look for a round edge or for corners.", "Not sure is an honest answer."],
    theory: { title: "You and the picture AI", body: "", beats: [learn("You and the picture AI", "Name each drawing with your rule and tap a clue. Then run the picture AI.", "l1n-q-picture-and-name.svg", "A circle drawing (the picture) beside the word Circle (the name)")] } },

  // ── 5 · Learn: why a person checks (most alike is not the same as right). The
  //    child already found the card in Studio; this step explains the split.
  { id: "follow-a-guess", title: "Why a person checks", stepType: "teach", stageType: "teach", estimatedMinutes: 3, conceptIds: ["learning-from-examples", "guess-then-check"], introducesConcept: "learning-from-examples",
    instructions: "Find out why a person checks the picture AI's name.",
    teacherNote: "Three minutes, three slides. Slide 1 is the teaching pause: her drawing beside the card the picture AI matched in Studio. What is the same, what is different? Let the child find the flat sides before you reveal. Slide 2: the picture AI only has Circle and Triangle cards, so it always picks one, even when no card is just right. Slide 3: hand signal and one clue. Do not settle her sign yet; that is the sign step.",
    theory: { title: "Why a person checks", body: "", beats: [
      learn("Her drawing and card 2", "The picture AI matched her drawing to this card. What is the same? What is different?", "l1n-her-vs-card-hold.svg", "Her drawing beside the card the picture AI matched",
        { say: "Point with your finger.", reveal: { label: "Show me", text: "Neither has a pointy corner. But her drawing has long flat sides. The card is round all over.", image: D + "l1n-her-vs-card.svg", replacesText: true } }),
      live("Only two names", "The picture AI only has Circle cards and Triangle cards. It always picks the most alike card, even if no card is just right.", "doodle-l1-cards:names", "The picture AI's six cards with their names: three Circle cards and three Triangle cards"),
      learn("A person checks", "The AI's name is a guess. A person looks and decides: fits, doesn't fit, or not sure.", "l1n-her-check.svg", "Her drawing, the picture AI's name for it, and three hand signals: fits, doesn't fit, not sure", { say: "You are the checker." }),
    ] } },

  // ── 6 · Studio B: one change, a new name
  { id: "compare-two-guesses", title: "One change, new name", stepType: "practice", track: "core", estimatedMinutes: 5, conceptIds: ["learning-from-examples", "guess-then-check", "predict-then-run"], introducesConcept: "predict-then-run", ...puzzle("compare"),
    instructions: "Guess: will two triangles get the same name? Run both. Then find what changed.",
    success: "Your guess, two real runs with their cards, and the change you found.",
    teacherKey: { teaches: "One change to a drawing can change which card is most alike, and so the name." },
    teacherNote: "Five minutes. The real results: the pointy triangle gets Triangle from card 4. The triangle with rounded-off corners gets Circle from card 2. After the runs, ask: what is different about the two drawings? Both have three sides and the same ink; the corners changed. Size is not graded: the rounded one is a little smaller, and the picture AI does not use size.",
    hints: ["Guess before you run.", "Look at the corners."],
    theory: { title: "One change, new name", body: "", beats: [learn("Two triangles", "Will the picture AI give these two drawings the same name? Guess, then run both.", "l1n-compare-two.svg", "Two triangle drawings with no names yet: one with pointy corners, one with rounded-off corners")] } },

  // ── 7 · Checkpoint 1 (native quiz, 3)
  { id: "first-checkpoint", title: "Checkpoint 1", stepType: "checkpoint", stageType: "teach", estimatedMinutes: 3, conceptIds: ["teaching-example", "learning-from-examples", "guess-then-check"],
    instructions: "Answer 3 questions.",
    teacherKey: { teaches: "A drawing has a name, a new drawing gets compared, and a person checks." },
    teacherNote: "Three minutes. Read each question aloud. A tap only selects; the Check button submits. The first checked answer is saved apart from later tries.",
    theory: { title: "Checkpoint 1", body: "", beats: [
      { type: "concept", assessmentIntro: true, explainer: { term: "Checkpoint time", text: "Three questions about names, cards and checking. Take your time." } },
      q("teaching-example", "recognize", "Which part is the name?", "The word Circle is the name. The drawing is the picture.", [opt("The word Circle", "Yes. The word is the name.", true), opt("The round drawing", "That is the picture. The name is the word."), opt("The box around it", "The box just holds the card.")], "l1n-quiz-drawing-and-word.svg", "A round drawing beside the word Circle"),
      q("learning-from-examples", "apply", "The picture AI already had the cards on the left. What is the drawing on the right?", "It is a new drawing. The picture AI compares it with its cards.", [opt("A new drawing to check", "Yes. It is not one of the cards.", true), opt("One of the AI's cards", "Look again. It is on its own, not with the cards."), opt("A card the AI drew", "People made these drawings, not the AI.")], "l1n-quiz-group-and-one.svg", "Six cards grouped together on the left, and one drawing on its own on the right"),
      q("guess-then-check", "apply", "The picture AI gives a name. Who checks if it fits?", "A person looks at the drawing and checks the name.", [opt("A person looks and checks", "Yes. People check the name.", true), opt("Nobody. The AI is always right", "The AI can be wrong, so people check."), opt("The drawing checks itself", "A drawing cannot check. A person does.")], "l1n-human-name-check.svg", "A drawing, the picture AI's name for it, and three hand signals"),
    ] } },

  // ── 8 · Debug: fix a person's wrong check; the AI does not change
  { id: "fix-the-checker", title: "Fix the checker", stepType: "debug", track: "core", estimatedMinutes: 3, conceptIds: ["guess-then-check"], ...puzzle("debug"),
    instructions: "A checker made a mistake. Find a clue, fix the check, and run the same drawing again.",
    success: "A clue, a fixed check, and the same drawing run again with the same answer.",
    teacherKey: { teaches: "A drawing does not need to be perfect for its name to fit." },
    teacherNote: "Three minutes. The checker's wrong tick is planted; it is not the child's mistake. The real result: the lumpy drawing has a round edge and no corners; running it again gives Circle, from card 3, a Circle card, both times. Fixing a person's check does not change the AI.",
    hints: ["Does it have corners?", "A lumpy circle is still round."],
    theory: { title: "Fix the checker", body: "", beats: [learn("Fix the checker", "A checker said the name doesn't fit. Find a clue on the drawing. Then fix the check.", "l1n-q-person-check.svg", "A lumpy round drawing, the picture AI's name for it, and the checker's mark: doesn't fit")] } },

  // ── 9 · Studio D: make her sign (replaces the old draw-twice board; the id is kept)
  { id: "same-name-different-look", title: "Make her sign", stepType: "practice", track: "core", estimatedMinutes: 5, conceptIds: ["guess-then-check", "learning-from-examples"], ...puzzle("sign"),
    instructions: "Look at her drawing and the picture AI's name. Pick what her sign says. Tap a clue.",
    success: "Her sign, your choice, and a clue on her drawing.",
    teacherKey: { teaches: "The AI's name is a suggestion. A person decides what goes on the sign." },
    teacherNote: "Five minutes. The real result: her drawing gets Circle from card 2. Two answers are honest: Circle with a round-corner clue (no pointy corners), or Ask her with a flat-side clue (the AI only knows Circle and Triangle). Triangle gets a look-again: her drawing has no pointy corners. Ask: what would you tell her, and why?",
    hints: ["Look for pointy corners and flat sides.", "Ask her is an honest answer."],
    theory: { title: "Make her sign", body: "", beats: [learn("Make her sign", "You know how the AI chose Circle, and how to check. Now you decide what her sign says.", "l1n-her-sign.svg", "Her drawing and her blank name sign, with three choices: Circle, Triangle, or Ask her")] } },

  // ── 10 · Checkpoint 2 (native quiz, 5; Q4 is the transfer)
  { id: "final-checkpoint", title: "Checkpoint 2", stepType: "checkpoint", stageType: "teach", estimatedMinutes: 5, conceptIds: ["learning-from-examples", "ai-vs-rule-based", "guess-then-check", "predict-then-run"],
    instructions: "Answer 5 questions.",
    teacherKey: { teaches: "The AI borrows the name of the most alike card, and a person decides if it fits." },
    teacherNote: "Five minutes. Read each question aloud. Question 4 is new: a star, which no card is like. The AI can still only say Circle or Triangle.",
    theory: { title: "Checkpoint 2", body: "", beats: [
      { type: "concept", assessmentIntro: true, explainer: { term: "Final checkpoint", text: "Five questions. Think about what you saw today." } },
      q("learning-from-examples", "apply", "How does the picture AI choose a name?", "It finds the card most like the drawing and borrows that card's name.", [opt("It borrows the name of the most alike card", "Yes. It compares with named cards.", true), opt("It counts the corners", "Counting corners is a person's rule."), opt("It picks any name", "It does not pick at random. It compares.")], "l1n-quiz-one-card-ringed.svg", "A drawing above six named cards; one card has a ring around it"),
      q("ai-vs-rule-based", "recognize", "Which one is a person's rule?", "Counting corners is a rule a person can follow.", [opt("Count the corners", "Yes. That is a rule.", true), opt("Compare with named cards", "That is what the picture AI does."), opt("Ask the drawing", "A drawing cannot answer.")], "l1n-quiz-two-ways.svg", "Left: a triangle with its corners numbered. Right: a drawing next to six small cards"),
      q("guess-then-check", "reason", "The picture AI says Circle. The drawing is lumpy but has no corners. Does the name fit?", "It fits. A lumpy circle is still round with no corners.", [opt("Yes, the name fits", "Yes. Round edge, no corners.", true), opt("No, it is not perfect", "A drawing does not need to be perfect."), opt("The AI is broken", "The AI gave a fair name here.")], "l1n-quiz-lumpy-ai-says.svg", "A lumpy round drawing, and the picture AI's name for it"),
      q("learning-from-examples", "reason", "The picture AI only has these six cards. What name can it give a star?", "It can only borrow Circle or Triangle. It has no Star card.", [opt("Circle or Triangle", "Yes. It can only borrow a name from its cards.", true), opt("Star", "It has no Star card, so it cannot say Star."), opt("No name at all", "It always picks the most alike card.")], "l1n-quiz-star.svg", "A star drawing above the picture AI's six cards: three named Circle and three named Triangle"),
      q("predict-then-run", "apply", "You guessed Circle. The picture AI said Triangle. What do you do?", "A guess is what you think first. Now look at the drawing and check the name.", [opt("Look at the drawing and check", "Yes. Then decide if the name fits.", true), opt("Change the drawing", "You check the name, not change the drawing."), opt("Say my guess was bad", "Guessing first is good. Then you check.")], "l1n-quiz-guess-vs-ai.svg", "A drawing to look at, with the guess Circle and the picture AI's different answer"),
    ] } },

  // ── 11 · Recap: three ideas, the child's own sign, then who makes the cards next
  { id: "expo-bridge", title: "What we found", stepType: "celebrate", stageType: "teach", estimatedMinutes: 3, conceptIds: ["guess-then-check"],
    instructions: "Tell your teacher what you decided for her sign, and how you know.",
    teacherNote: "Three minutes, three slides. Slide 1: the child points to each idea as you read it. Slide 2 shows what this child really saved today, her sign first: hold it while the child explains their choice and clue. If nothing was saved, ask for one result they remember. Slide 3 opens Lesson 2: today the cards were ready; next time the child draws them.",
    theory: { title: "What we found", body: "", beats: [
      learn("Three things we learned", "People name the cards. The picture AI borrows the name of the most alike card. A person checks.", "l1n-three-ideas.svg", "Three pictures in order: a named card; a drawing borrowing a card's name; a person checking with a hand signal", { say: "Point to each one." }),
      live("Your sign", "Tell your teacher: what did you decide? How do you know?", "doodle-l1-recap", "This child's own saved result from today, her sign first: the picture AI's real answer, the child's choice and clue. If nothing was saved, it says so", { say: "Tell me about it." }),
      story(B + "l1-her-turn-single-child.jpg", "Next time, you draw the cards.", "Whose cards should teach it?","The girl draws a new card at the booth: a round shape on one sheet, a blank sheet beside it; Concy waves"),
    ] } },
];
for (const t of tasks) { t.revision = REV; if (!t.track) t.track = "core"; }
const lesson = {
  id: "doodle-l1-name-check", thumbnail: "/tiny/doodle/beats/l1-the-invitation.webp",
  title: "Lesson 1 · Check the Name", subtitle: "The picture AI borrows a card's name. You check if it fits.",
  ageBand: "1-2", estimatedMinutes: tasks.reduce((n, t) => n + t.estimatedMinutes, 0), stage: "doodle", sidebarMode: "stepFocus", focusMode: true, railCollapsible: true, strictOrder: true,
  mentor: { name: "Concy", image: "/tiny/doodle/concy-wave.webp" }, status: STATUS, badge: "Checker",
  outcomes: {
    skills: ["Name a drawing with a rule and show a clue", "Follow a guess to the card it matched", "Check whether the name fits", "Decide a name sign from the AI's name and a clue"],
    concepts: ["People name the cards", "The picture AI borrows the name of the most alike card", "A person checks the name"],
    tools: ["Concy's prepared picture AI"],
  },
  tasks,
};
writeFileSync(OUT, JSON.stringify(lesson, null, 2) + "\n");
