// ── Projects-page Phase 2: IDEATION CATALOG STUB ────────────────────────────
// Client-side stand-in for the future course/module catalog so the new board
// can be felt in the real app. Two kinds of entries:
//   • REAL:        module-1 maps to the 9 live tiny-* lessons; the Demo Module
//                  maps to the 4 live demo projects. Progress/links are real.
//   • PLACEHOLDER: modules 2-10 exist only to stress-test the layout at the
//                  target scale (9-10 modules per grade group). Not clickable
//                  into lessons; their names/art are fiction.
// The real version of this file becomes authored catalog data (per-course
// modules with per-module lesson lists), NOT code.

export type CourseId = "coding" | "maths";

export type LessonEntry = {
  projectId: string;      // real id in data/projects/index.json
  num: number;            // 1-based position in the module
  title: string;          // short title (no "Lesson N ·" prefix)
  hook: string;           // one-liner for rows
  concept: string;        // the ONE idea this lesson teaches
  minutes: number;
  art: string;            // real per-lesson art under /public
};

export type ModuleEntry = {
  id: string;
  num: number;            // module number within the course/grade
  title: string;
  kidTitle?: string;      // student-facing world name (kids don't read "module")
  hook: string;
  lessonCount: number;
  minutesPerLesson: string;
  conceptSpan: string;    // "Sequencing → Synthesis"
  art: string;            // module poster (key art, not a lesson still)
  trailer?: string;       // ambient loop video of the poster (module trailer)
  placeholder?: boolean;  // fiction, for scale-testing only
  lessons?: LessonEntry[]; // present only on real modules
};

export type DemoEntry = {
  projectId: string;      // real, playable
  title: string;
  hook: string;
  course: CourseId | "ai";
  gradeLabel: string;     // "K-2" | "GRADE 3" | "GRADES 3-5" | "GRADES 7-8"
  minutes: string;
  art: string;
};

// US audience: "Math", never "Maths". (Course *ids* stay stable; labels are display-only.)
export const COURSE_LABEL: Record<CourseId, string> = {
  coding: "Coding",
  maths: "Math",
};

/** Display label for demo-entry course tags (includes the non-course "ai" bucket). */
export const DEMO_COURSE_LABEL: Record<string, string> = {
  coding: "Coding",
  maths: "Math",
  ai: "AI Lab",
};

/** Grade bands offered per course (drives the teacher Grade dropdown). */
export const GRADE_BANDS: Record<CourseId, { value: string; label: string }[]> = {
  coding: [
    { value: "1-2", label: "Grades 1-2" },
    { value: "3-5", label: "Grades 3-5" },
    { value: "7-8", label: "Grades 7-8" },
  ],
  maths: [{ value: "3", label: "Grade 3" }],
};

/** The 9 real tiny lessons = Module 1's lesson list. Titles/concepts mirror the
 *  lesson JSONs; art is each lesson's own scene art. */
export const MODULE_1_LESSONS: LessonEntry[] = [
  { projectId: "tiny-l1-signal",       num: 1, title: "Tiny's Signal",          hook: "Follow the light home: first block stack.",       concept: "Sequencing", minutes: 25, art: "/tiny/l1/hook-follow-light.jpg" },
  { projectId: "tiny-l2-kitchen",      num: 2, title: "The Cluttered Kitchen",  hook: "Order matters: plan the route past the mess.",    concept: "Sequencing", minutes: 25, art: "/tiny/l2/cliff-livingroom.jpg" },
  { projectId: "tiny-l3-loops",        num: 3, title: "Across the Living Room", hook: "Spot the repeat, loop it, save the blocks.",      concept: "Loops",      minutes: 30, art: "/tiny/l3/hook-cat.jpg" },
  { projectId: "tiny-l4-events",       num: 4, title: "Dodge the Drips",        hook: "The sink leaks: react when the world changes.",   concept: "Events",     minutes: 30, art: "/tiny/l4/leak-starts.jpg" },
  { projectId: "tiny-l5-conditionals", num: 5, title: "Past the Cat",           hook: "If the cat is watching, wait; else, tiptoe.",     concept: "If / then",  minutes: 30, art: "/tiny/l5/cat-guard.jpg" },
  { projectId: "tiny-l6-variables",    num: 6, title: "Crumbs for the Road",    hook: "Count what you carry: first variable.",           concept: "Variables",  minutes: 30, art: "/tiny/l6/counting.jpg" },
  { projectId: "tiny-l7-nested",       num: 7, title: "Through the Leaves",     hook: "A loop inside a loop clears the whole wall.",     concept: "Nesting",    minutes: 30, art: "/tiny/l7/climb.jpg" },
  { projectId: "tiny-l8-combine",      num: 8, title: "The Great Stairs",       hook: "Loops + decisions together beat the climb.",      concept: "Combine",    minutes: 30, art: "/tiny/l8/create.jpg" },
  { projectId: "tiny-l9-synthesis",    num: 9, title: "The Last Stretch",       hook: "Everything at once: the synthesis run home.",     concept: "Synthesis",  minutes: 35, art: "/tiny/l9/almost.jpg" },
];

/** Coding · Grades 1-2 — the stress-test grade group: 1 real module + 9
 *  placeholders at the promised 9-10-modules-per-grade scale. */
export const CODING_G12_MODULES: ModuleEntry[] = [
  {
    id: "module-1", num: 1, title: "Tiny's Coding Fundamentals",
    kidTitle: "Tiny's World",
    hook: "Nine missions from first steps to a full build.",
    lessonCount: 9, minutesPerLesson: "~30 min each", conceptSpan: "Sequencing → Synthesis",
    // key art: Tiny journeys a path that IS the curriculum — arrow tiles
    // (sequence) → the path's loop-de-loop coil (loops — the trailer's
    // traveling glow teaches it; no icon, icons read as UI) → signpost fork
    // (choice) → big button + bell (events) → the cottage goal. The trailer
    // is a 10s JOURNEY: tiles ignite as she steps, she rounds the loop,
    // passes the fork, heads for home.
    art: "/modules/m1-poster.webp", trailer: "/modules/m1-trailer.mp4",
    lessons: MODULE_1_LESSONS,
  },
  { id: "module-2",  num: 2,  title: "Loop Workshop",      hook: "Repeat, spot the pattern, save the clicks.",        lessonCount: 10, minutesPerLesson: "~30 min each", conceptSpan: "Loops → Nested loops",   art: "/tiny/l3/hook-cat.jpg",         placeholder: true },
  { id: "module-3",  num: 3,  title: "Event Storm",        hook: "When THIS happens, do THAT. The world talks back.", lessonCount: 9,  minutesPerLesson: "~30 min each", conceptSpan: "Events → Triggers",      art: "/tiny/l4/cat-shadow.jpg",       placeholder: true },
  { id: "module-4",  num: 4,  title: "Decision Alley",     hook: "If the path is blocked, choose another way.",       lessonCount: 10, minutesPerLesson: "~30 min each", conceptSpan: "If/then → If/else",      art: "/tiny/l5/cat-guard.jpg",        placeholder: true },
  { id: "module-5",  num: 5,  title: "Variable Vault",     hook: "Boxes that remember: count, store, spend.",         lessonCount: 9,  minutesPerLesson: "~30 min each", conceptSpan: "Variables → Counters",   art: "/tiny/l6/counting.jpg",         placeholder: true },
  { id: "module-6",  num: 6,  title: "Nested Trails",      hook: "Loops inside loops, choices inside choices.",       lessonCount: 10, minutesPerLesson: "~30 min each", conceptSpan: "Nesting → Patterns",     art: "/tiny/l7/climb.jpg",            placeholder: true },
  { id: "module-7",  num: 7,  title: "Bug Hunters",        hook: "Broken plans, backwards steps: find it, fix it.",   lessonCount: 9,  minutesPerLesson: "~30 min each", conceptSpan: "Debugging → Testing",    art: "/tiny/l2/cliff-livingroom.jpg", placeholder: true },
  { id: "module-8",  num: 8,  title: "Build & Combine",    hook: "Every idea so far, stacked into one machine.",      lessonCount: 10, minutesPerLesson: "~30 min each", conceptSpan: "All concepts → One build", art: "/tiny/l8/create.jpg",         placeholder: true },
  { id: "module-9",  num: 9,  title: "The Synthesis Run",  hook: "Plan it, build it, run it end to end.",             lessonCount: 9,  minutesPerLesson: "~35 min each", conceptSpan: "Plan → Ship",            art: "/tiny/l9/almost.jpg",           placeholder: true },
  { id: "module-10", num: 10, title: "Capstone Studio",    hook: "Ship a project of their own design.",               lessonCount: 8,  minutesPerLesson: "~35 min each", conceptSpan: "Project → Showcase",     art: "/tiny/l1/finale-kitchen.jpg",   placeholder: true },
];

/** Modules per course×grade. Only coding/1-2 has content today; every other
 *  combo renders the honest "coming soon" state (with its live demo named). */
export function modulesFor(course: CourseId, grade: string): ModuleEntry[] {
  if (course === "coding" && grade === "1-2") return CODING_G12_MODULES;
  return [];
}

/** Copy for combos without paid modules yet: point at the live demo. */
export const COMING_SOON_COPY: Record<string, { title: string; body: string }> = {
  "coding|3-5": { title: "Coding · Grades 3-5 modules are coming soon", body: "World Cup Shootout is live today, first card in the Demo Module." },
  "coding|7-8": { title: "Coding · Grades 7-8 modules are coming soon", body: "The Comic Lab demos are live today in the Demo Module." },
  "maths|3":    { title: "Math · Grade 3 modules are coming soon",      body: "Fraction Pizzeria is live today, first card in the Demo Module." },
};

/** The teacher-only Demo Module: one demo class per grade band.
 *  All four are REAL playable projects. */
// Hook contract: what the KID does/becomes, then what it teaches. Same shape
// on every card; "ready-to-run" and other filler phrases are banned copy.
export const DEMO_MODULE: DemoEntry[] = [
  { projectId: "robo-big-day-out",    title: "Robo's Big Day Out",   hook: "Kids code a crashed robot all the way home. Sequencing, loops, one big decision.",      course: "coding", gradeLabel: "K-2",        minutes: "45 min", art: "/robo/slide-1.webp" },
  { projectId: "pizza-fractions",     title: "Fraction Pizzeria",    hook: "Kids save Nonna's pizzeria, one fraction at a time. Halves, quarters, fraction of a set.", course: "maths",  gradeLabel: "Grade 3",    minutes: "40 min", art: "/tiny/pizza/signature-pizza.jpg" },
  { projectId: "world-cup-penalties", title: "World Cup Shootout",   hook: "Kids code their team to the World Cup. Variables, loops, events, if/then/else.",        course: "coding", gradeLabel: "Grades 3-5", minutes: "1 hour", art: "/tiny/football/the-final.png" },
  { projectId: "comic-demo",          title: "Make Your First Comic", hook: "Kids direct an AI to ink their own superhero comic. Prompting, AI literacy.",          course: "ai",     gradeLabel: "Grades 7-8", minutes: "45 min", art: "/demo/comic/hero.png" },
];
