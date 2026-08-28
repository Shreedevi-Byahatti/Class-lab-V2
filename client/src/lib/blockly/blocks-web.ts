/**
 * WEB blocks (EduBlocks-style) — line-level blocks that GENERATE REAL
 * HTML/CSS/JS TEXT, not the `rt.*` stage commands the rest of the palette emits.
 *
 * Why a separate generator: the stage blocks (blocks*.ts) register on
 * `javascriptGenerator` and compile to `await rt.move()` etc. run in the Web
 * Worker against a stage (runCode.ts). Web blocks instead build a real web app:
 * each block's face IS the line of code it emits, and `generateWebFiles(ws)`
 * turns the workspace into `{ html, css, js }` strings written straight into the
 * project's `codeBuffers` — so the existing assembleDoc + phone preview +
 * source-based validators (html/css/js_contains + preview_ok) grade it UNCHANGED.
 *
 * A dedicated `webGenerator = new CodeGenerator("Web")` is the isolation
 * boundary: it shares no state with `javascriptGenerator`, so the K-2 maze /
 * Python paths cannot regress. The base CodeGenerator.scrub_ does NOT chain a
 * block's `next` — the language generators override it — so we replicate that
 * here or stacked blocks would silently drop to their first block only.
 */
import * as BlocklyNS from "blockly/core";

// Interop: the browser/Vite build exposes members on the namespace; under a
// raw-Node headless run (the generator proof harness) they arrive on `.default`.
// `?? BlocklyNS` keeps both working; typed as the namespace so members check.
const Blockly = ((BlocklyNS as unknown as { default?: typeof BlocklyNS }).default ?? BlocklyNS) as typeof BlocklyNS;

const COLOR_HTML = "#7C4DFF"; // purple — structure
const COLOR_JS = "#F59E0B"; // amber — behavior
const COLOR_CSS = "#0EA5E9"; // teal — style (reserved for the make-it-yours step)

type Blk = BlocklyNS.Block;

// ── The generator ───────────────────────────────────────────────────────────
export const webGenerator = new Blockly.CodeGenerator("Web");
webGenerator.INDENT = "  ";
// Replicate the language-generator scrub_: append the next block in the stack
// (+ nothing else — no variable DB / comments needed for static markup).
(webGenerator as unknown as { scrub_: (b: Blk, code: string, thisOnly?: boolean) => string }).scrub_ = function (
  block,
  code,
  thisOnly,
) {
  const next = block.nextConnection && block.nextConnection.targetBlock();
  const nextCode = thisOnly ? "" : webGenerator.blockToCode(next);
  return code + (typeof nextCode === "string" ? nextCode : "");
};

/** Escape a user-entered field value for safe placement in HTML text/attributes. */
function esc(s: string): string {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Boilerplate helpers — each block stays a one-liner of intent.
function stmt(opcode: string, label: string, colour: string, code: (b: Blk) => string, field?: { name: string; def: string }) {
  Blockly.Blocks[opcode] = {
    init(this: Blk) {
      const input = this.appendDummyInput().appendField(label);
      if (field) input.appendField(new Blockly.FieldTextInput(field.def), field.name);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(colour);
    },
  };
  webGenerator.forBlock[opcode] = (b: Blk) => code(b);
}
function container(opcode: string, label: string, colour: string, code: (inner: string, b: Blk) => string) {
  Blockly.Blocks[opcode] = {
    init(this: Blk) {
      this.appendDummyInput().appendField(label);
      this.appendStatementInput("BODY");
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(colour);
    },
  };
  webGenerator.forBlock[opcode] = (b: Blk) => code(webGenerator.statementToCode(b, "BODY"), b);
}

// ── HTML blocks → index.html ─────────────────────────────────────────────────
// The page hat emits the whole file skeleton (a title + a fixed header) with the
// student's blocks nested in <body>. The link/script refs are inlined by
// assembleDoc; kept so the file reads like a real one.
Blockly.Blocks["web_page"] = {
  init(this: Blk) {
    this.appendDummyInput().appendField("📄  index.html — title").appendField(new Blockly.FieldTextInput("My Planner"), "TITLE");
    this.appendStatementInput("BODY");
    this.setColour(COLOR_HTML);
  },
};
webGenerator.forBlock["web_page"] = (b: Blk) => {
  const title = esc((b.getFieldValue("TITLE") as string) || "My Planner");
  const body = webGenerator.statementToCode(b, "BODY");
  return (
    `<!doctype html>\n<html>\n<head>\n` +
    `  <meta charset="utf-8" />\n` +
    `  <meta name="viewport" content="width=device-width, initial-scale=1" />\n` +
    `  <title>${title}</title>\n` +
    `  <link rel="stylesheet" href="style.css" />\n` +
    `</head>\n<body>\n` +
    `  <header class="topbar"><h1 id="title">${title}</h1></header>\n` +
    body +
    `  <script src="script.js"></script>\n` +
    `</body>\n</html>\n`
  );
};

container("web_add_form", "📝  add-a-task form", COLOR_HTML, (inner) => `<form id="add-form" class="add-row">\n${inner}</form>\n`);
stmt(
  // The editable field on this block is the PLACEHOLDER, i.e. the grey hint that
  // disappears when you type. Labelled "text box to type in", children read the
  // field as the box's CONTENT and put their own first task there — so the
  // shipped app opens looking pre-filled while the list is empty, and pressing
  // Add (correctly) does nothing. Naming the field fixes the misread.
  "web_text_box",
  "⌨️  text box, grey hint says",
  COLOR_HTML,
  (b) => `<input id="new-item" placeholder="${esc((b.getFieldValue("PH") as string) || "Add something to do…")}" autocomplete="off" />\n`,
  { name: "PH", def: "Add something to do…" },
);
stmt(
  "web_add_button",
  "🔘  button that says",
  COLOR_HTML,
  (b) => `<button id="add-btn" type="submit">${esc((b.getFieldValue("LABEL") as string) || "Add")}</button>\n`,
  { name: "LABEL", def: "Add" },
);
stmt("web_task_list", "📋  empty task list", COLOR_HTML, () => `<ul id="list"></ul>\n`);

// ── JS blocks → script.js ────────────────────────────────────────────────────
// The script hat pre-declares the three handles the child's blocks use, then
// nests their behavior. De-indent one level so the top-level handler sits flush
// while the event body stays indented.
/** The helper `web_remember` calls. Emitted into the script prelude ONLY when
 *  that block is on the canvas, so a planner without it ships zero dead code.
 *  Lives in the prelude (like the list/form/box handles) because it is plumbing
 *  the child does not author: their block is the one honest line, `remember();`.
 *  Format is JSON, matching what the `web-storage` concept card teaches, and the
 *  key carries the planner title so two shipped planners cannot collide (every
 *  file:// page shares ONE storage bucket). try/catch because a browser opening
 *  a local file may refuse storage outright (Safari does): the planner then runs
 *  exactly as before, it just cannot remember. In the phone preview the sandbox
 *  has no allow-same-origin, so this catch is what keeps `preview_ok` green. */
const REMEMBER_HELPER =
  `// remember(): save the list in this browser, and put it back next time.\n` +
  `// Storage holds text only, so the list travels as JSON.\n` +
  `function remember() {\n` +
  `  const KEY = "planner:{planner_title}";\n` +
  `  try {\n` +
  `    JSON.parse(localStorage.getItem(KEY) || "[]").forEach(function (task) {\n` +
  `      const li = document.createElement("li");\n` +
  `      li.textContent = task.text;\n` +
  `      if (task.done) li.className = "done";\n` +
  `      list.appendChild(li);\n` +
  `    });\n` +
  `    new MutationObserver(function () {\n` +
  `      const tasks = Array.from(list.children).map(function (li) {\n` +
  `        return { text: li.textContent, done: li.classList.contains("done") };\n` +
  `      });\n` +
  `      localStorage.setItem(KEY, JSON.stringify(tasks));\n` +
  `    }).observe(list, { childList: true, subtree: true, attributes: true });\n` +
  `  } catch (e) {\n` +
  `    // this browser will not let a local file save. The planner still works.\n` +
  `  }\n` +
  `}\n\n`;

Blockly.Blocks["web_script"] = {
  init(this: Blk) {
    this.appendDummyInput().appendField("🧠  script.js");
    this.appendStatementInput("BODY");
    this.setColour(COLOR_JS);
  },
};
webGenerator.forBlock["web_script"] = (b: Blk) => {
  const body = webGenerator.statementToCode(b, "BODY").replace(/^ {2}/gm, "");
  const remembers = b.getDescendants(false).some((d) => d.type === "web_remember");
  return (
    `const list = document.getElementById("list");\n` +
    `const form = document.getElementById("add-form");\n` +
    `const box = document.getElementById("new-item");\n\n` +
    (remembers ? REMEMBER_HELPER : "") +
    body
  );
};

container("web_on_add", "▶  when the Add form is sent", COLOR_JS, (inner) => `form.addEventListener("submit", function (e) {\n${inner}});\n`);
stmt("web_stop_reload", "🚫  stop the page reloading", COLOR_JS, () => `e.preventDefault();\n`);
stmt("web_get_typed", "📥  get what they typed", COLOR_JS, () => `const text = box.value;\n`);
// A guard clause. Without it, pressing Add on an empty box appends a BLANK row
// — and because the text box carries a placeholder, the box LOOKS filled, so a
// blank row is the very first thing a child (and a teacher) sees. `return`
// leaves the handler early, so nothing after it runs.
stmt("web_skip_empty", "🙈  if the box is empty, stop", COLOR_JS, () => `if (text === "") return;\n`);
stmt("web_make_row", "🆕  make a new task row", COLOR_JS, () => `const li = document.createElement("li");\n`);
stmt("web_put_words", "✍️  put the words in the row", COLOR_JS, () => `li.textContent = text;\n`);
stmt("web_add_to_list", "➕  add the row to the list", COLOR_JS, () => `list.appendChild(li);\n`);
stmt("web_clear_box", "🧹  clear the box", COLOR_JS, () => `box.value = "";\n`);
// Cross-off via EVENT DELEGATION on the list, so it works for both the rows the
// student adds later AND any row already on the page. Goes at the top level of
// script.js (a sibling of the Add handler).
// The ship-it payoff: without this, a planner forgets every task the moment it
// is closed, so the app a child downloads is a demo, not a planner. One line,
// because the prelude carries the helper (see REMEMBER_HELPER).
stmt("web_remember", "💾  remember my tasks after I close it", COLOR_JS, () => `remember();\n`);
stmt(
  "web_cross_off",
  "☑️  let a tap cross off a task",
  COLOR_JS,
  () => `list.addEventListener("click", function (e) {\n  if (e.target.tagName === "LI") e.target.classList.toggle("done");\n});\n`,
);

// ── CSS blocks → style.css ────────────────────────────────────────────────────
// The base stylesheet gives the app its LAYOUT — deliberately NO theme colour on
// the top bar and NO cross-off style; those are exactly what the student adds via
// blocks (so the validators have something to check). Prefixed into the web_style
// hat so an EMPTY hat never blanks style.css. `{theme_color}` is filled from the
// pick downstream (fillTemplate in handleBlockSource), so `var(--theme)` resolves.
export const WEB_BASE_CSS =
  `:root { --theme: {theme_color}; }\n` +
  `* { box-sizing: border-box; }\n` +
  `body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background: #f4f2fb; color: #1e2233; }\n` +
  `.topbar { background: #c8ccd8; color: #fff; padding: 16px 18px; }\n` +
  `.topbar h1 { margin: 0; font-size: 20px; }\n` +
  `.add-row { display: flex; gap: 8px; padding: 12px 14px; }\n` +
  `.add-row input { flex: 1; min-width: 0; padding: 10px 12px; border: 2px solid #e2def4; border-radius: 10px; font-size: 15px; outline: none; }\n` +
  `.add-row button { padding: 10px 16px; border: 0; border-radius: 10px; background: #8b93a7; color: #fff; font-weight: 700; cursor: pointer; }\n` +
  `#list { list-style: none; margin: 0; padding: 0 14px 16px; }\n` +
  `#list li { background: #fff; margin: 8px 0; padding: 12px 14px; border-radius: 10px; box-shadow: 0 1px 2px rgba(30,20,60,0.06); font-size: 15px; cursor: pointer; }\n` +
  // ── PICK ONE LOOK (H1) — three named starter looks (bg + accent + font).
  // Mirrored in planner-blocks.json's style.css starter: the generated CSS
  // REPLACES that starter from the first block emit, so the looks must live
  // here too or they'd vanish at the first build step. Content only — after
  // the base so a look can restyle body/#list, BEFORE the kid's rules so
  // their .topbar paint always wins. MUST NOT contain the literal strings
  // "var(--theme)" or "line-through" (css_contains validators grade raw text,
  // comments included) and must not touch .topbar (painting it grey→theirs is
  // the paint-it step's whole payoff).
  `\n/* ── PICK ONE LOOK ─────────────────────────────────────\n` +
  `   Three ready-made looks for your planner. SUNNY is on.\n` +
  `   NIGHT and MINT are asleep inside comment marks — move\n` +
  `   the marks so exactly ONE look is awake.\n` +
  `   (A look = background + accent + font.) */\n` +
  `\n/* LOOK 1 — SUNNY ☀️ (on) */\n` +
  `body { background: #fff6e3; font-family: "Comic Sans MS", "Marker Felt", "Segoe UI", system-ui, sans-serif; }\n` +
  `#list li { border-left: 6px solid #ffb703; }\n` +
  `\n/* LOOK 2 — NIGHT 🌙 (asleep)\n` +
  `body { background: #1d2340; color: #f3f5ff; font-family: "Trebuchet MS", "Segoe UI", system-ui, sans-serif; }\n` +
  `#list li { background: #2a315c; color: #f3f5ff; border-left: 6px solid #7c93ff; }\n` +
  `*/\n` +
  `\n/* LOOK 3 — MINT 🌿 (asleep)\n` +
  `body { background: #e9f9f1; font-family: Georgia, "Times New Roman", serif; }\n` +
  `#list li { border-left: 6px solid #2f9e44; }\n` +
  `*/\n`;

Blockly.Blocks["web_style"] = {
  init(this: Blk) {
    this.appendDummyInput().appendField("🎨  style.css");
    this.appendStatementInput("BODY");
    this.setColour(COLOR_CSS);
  },
};
webGenerator.forBlock["web_style"] = (b: Blk) => WEB_BASE_CSS + webGenerator.statementToCode(b, "BODY");

Blockly.Blocks["web_rule"] = {
  init(this: Blk) {
    this.appendDummyInput().appendField("style").appendField(new Blockly.FieldTextInput(".topbar"), "SEL").appendField("{");
    this.appendStatementInput("BODY");
    this.appendDummyInput().appendField("}");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_CSS);
  },
};
webGenerator.forBlock["web_rule"] = (b: Blk) => {
  const decls = webGenerator.statementToCode(b, "BODY");
  return `${(b.getFieldValue("SEL") as string) || ".topbar"} {\n${decls}}\n`;
};
// One CSS declaration `property: value;` — plugs into web_rule's body. Value
// "your colour" = var(--theme) (the picked colour); "cross out" = line-through.
Blockly.Blocks["web_decl"] = {
  init(this: Blk) {
    this.appendDummyInput()
      .appendField(
        new Blockly.FieldDropdown([
          ["background", "background"],
          ["color", "color"],
          ["text-decoration", "text-decoration"],
          ["font-size", "font-size"],
          ["padding", "padding"],
          ["border-radius", "border-radius"],
        ]),
        "PROP",
      )
      .appendField(":")
      .appendField(
        new Blockly.FieldDropdown([
          ["your colour", "var(--theme)"],
          ["cross out (line-through)", "line-through"],
          ["white", "#fff"],
          ["dark", "#1e2233"],
          ["big (20px)", "20px"],
          ["round (12px)", "12px"],
        ]),
        "VAL",
      )
      .appendField(";");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_CSS);
  },
};
webGenerator.forBlock["web_decl"] = (b: Blk) => `${b.getFieldValue("PROP")}: ${b.getFieldValue("VAL")};\n`;

// ── Palettes ─────────────────────────────────────────────────────────────────
// One category per file, composed into progressively larger toolboxes that the
// lesson unlocks step by step (HTML → +CSS → +JS). The three file hats
// (web_page / web_script / web_style) are pre-placed by starterBlocks and NOT in
// any palette — the student drags only the line-level blocks into them.
const CAT_HTML = {
  kind: "category",
  name: "🧱 HTML",
  colour: COLOR_HTML,
  contents: [
    { kind: "block", type: "web_add_form" },
    { kind: "block", type: "web_text_box" },
    { kind: "block", type: "web_add_button" },
    { kind: "block", type: "web_task_list" },
  ],
};
const CAT_CSS = {
  kind: "category",
  name: "🎨 CSS",
  colour: COLOR_CSS,
  contents: [
    { kind: "block", type: "web_rule" },
    { kind: "block", type: "web_decl" },
  ],
};
const CAT_JS = {
  kind: "category",
  name: "🧠 JavaScript",
  colour: COLOR_JS,
  contents: [
    { kind: "block", type: "web_on_add" },
    { kind: "block", type: "web_stop_reload" },
    { kind: "block", type: "web_get_typed" },
    { kind: "block", type: "web_skip_empty" },
    { kind: "block", type: "web_make_row" },
    { kind: "block", type: "web_put_words" },
    { kind: "block", type: "web_add_to_list" },
    { kind: "block", type: "web_clear_box" },
    { kind: "block", type: "web_cross_off" },
    { kind: "block", type: "web_remember" },
  ],
};

const tb = (...cats: unknown[]) => ({ kind: "categoryToolbox", contents: cats });
export const WEB_TB_HTML = tb(CAT_HTML);
export const WEB_TB_HTML_CSS = tb(CAT_HTML, CAT_CSS);
export const WEB_TB_ALL = tb(CAT_HTML, CAT_CSS, CAT_JS);
/** The prototype's palette (HTML + JS, no CSS) — kept so planner-blocks-proto's
 *  `blockCanvas.toolbox: "web-core"` is unchanged. */
export const WEB_CORE_TOOLBOX = tb(CAT_HTML, CAT_JS);

/** Name → toolbox: the per-step palette a lesson names via `blockCanvas.toolbox`.
 *  Mirrors toolbox.ts's TOOLBOXES_BY_NAME. Fallback = HTML+JS (today's default). */
export const WEB_TOOLBOXES: Record<string, unknown> = {
  "web-html": WEB_TB_HTML,
  "web-html-css": WEB_TB_HTML_CSS,
  "web-all": WEB_TB_ALL,
  "web-core": WEB_CORE_TOOLBOX,
};
export function resolveWebToolbox(name?: string): unknown {
  return (name && WEB_TOOLBOXES[name]) || WEB_CORE_TOOLBOX;
}

/** Walk the (up to) three per-file hats and produce the file buffers. Only files
 *  whose hat is present are returned; the rest keep their seeded starter. */
export function generateWebFiles(ws: BlocklyNS.Workspace): { html?: string; css?: string; js?: string } {
  webGenerator.init(ws);
  const tops = ws.getTopBlocks(true);
  const emit = (type: string): string | undefined => {
    const hat = tops.find((t) => t.type === type);
    if (!hat) return undefined;
    const c = webGenerator.blockToCode(hat);
    return webGenerator.finish(Array.isArray(c) ? String(c[0]) : String(c));
  };
  const out: { html?: string; css?: string; js?: string } = {};
  const html = emit("web_page");
  const css = emit("web_style");
  const js = emit("web_script");
  if (html !== undefined) out.html = html;
  if (css !== undefined) out.css = css;
  if (js !== undefined) out.js = js;
  return out;
}
