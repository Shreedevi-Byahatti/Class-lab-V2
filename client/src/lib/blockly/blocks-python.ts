/**
 * PYTHON blocks (EduBlocks-style) — line-level blocks that GENERATE REAL PYTHON
 * TEXT, the same way blocks-web.ts generates HTML/CSS/JS.
 *
 * Each block's face IS the line of Python it emits: `print( "…" )`,
 * `number = 7`, `def name( params ):` with a body. The student types the parts
 * that vary (a name, a value, a message) into the block's own text fields, and
 * `generatePython(ws)` turns the workspace into ONE Python program string. That
 * string is written into the SAME per-task `codeBuffers` the typed Python path
 * uses, so the existing Pyodide runner + grader (`runPython`, `gradeSolution`,
 * `validatorOps.ts`) run and grade it UNCHANGED.
 *
 * A dedicated `pyGenerator = new CodeGenerator("Py")` is the isolation boundary
 * (mirrors `webGenerator`): it shares no state with `javascriptGenerator`, so
 * the maze / stage block paths cannot regress, and it never touches
 * `webGenerator`. The base CodeGenerator.scrub_ does NOT chain a block's `next`
 * (the language generators override it), so we replicate that here.
 *
 * Node-headless: `scripts/pyblocks-check.mjs` imports this file under raw Node
 * (type-stripped), loads each lesson step's `solutionBlocks` into a headless
 * workspace, generates the program, runs it with python3 and grades it with the
 * step's own validator — the forcing proof for a Python-blocks lesson.
 */
import * as BlocklyNS from "blockly/core";

// Interop: the browser/Vite build exposes members on the namespace; under a
// raw-Node headless run (the proof harness) they arrive on `.default`.
const Blockly = ((BlocklyNS as unknown as { default?: typeof BlocklyNS }).default ?? BlocklyNS) as typeof BlocklyNS;
/** The SAME Blockly instance the blocks registered on, for the headless proof
 *  (scripts/pyblocks-check.mjs) so it never resolves a second copy. */
export const PyBlockly = Blockly;

// EduBlocks-flavoured palette: one colour per idea.
export const PY_COLOR_BASIC = "#F59E0B"; // amber — print
export const PY_COLOR_VAR = "#3B82F6"; // blue — variables + input
export const PY_COLOR_LOOP = "#8B5CF6"; // purple — loops
export const PY_COLOR_DEF = "#16A34A"; // green — functions
export const PY_COLOR_LIST = "#0EA5E9"; // teal — lists

type Blk = BlocklyNS.Block;

// ── The generator ───────────────────────────────────────────────────────────
export const pyGenerator = new Blockly.CodeGenerator("Py");
pyGenerator.INDENT = "  ";
(pyGenerator as unknown as { scrub_: (b: Blk, code: string, thisOnly?: boolean) => string }).scrub_ = function (
  block,
  code,
  thisOnly,
) {
  const next = block.nextConnection && block.nextConnection.targetBlock();
  const nextCode = thisOnly ? "" : pyGenerator.blockToCode(next);
  return code + (typeof nextCode === "string" ? nextCode : "");
};

/** A text field's raw value, trimmed. */
const f = (b: Blk, name: string): string => String(b.getFieldValue(name) ?? "").trim();
/** Wrap a message in double quotes as a Python string literal. */
const quote = (s: string): string => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
/** A container body: the nested statements, or `pass` so an empty block still
 *  compiles (a child mid-build sees a real program, not a SyntaxError). */
const body = (b: Blk): string => {
  const inner = pyGenerator.statementToCode(b, "BODY");
  return inner.trim().length ? inner : `${pyGenerator.INDENT}pass\n`;
};

// Boilerplate helpers — each block reads as the line it emits.
type Field = { name: string; def: string; width?: number };
function line(opcode: string, colour: string, parts: (string | Field)[], code: (b: Blk) => string) {
  Blockly.Blocks[opcode] = {
    init(this: Blk) {
      const input = this.appendDummyInput();
      for (const p of parts) {
        if (typeof p === "string") input.appendField(p);
        else input.appendField(new Blockly.FieldTextInput(p.def), p.name);
      }
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(colour);
    },
  };
  pyGenerator.forBlock[opcode] = (b: Blk) => code(b);
}
function container(opcode: string, colour: string, parts: (string | Field)[], code: (b: Blk) => string) {
  Blockly.Blocks[opcode] = {
    init(this: Blk) {
      const input = this.appendDummyInput();
      for (const p of parts) {
        if (typeof p === "string") input.appendField(p);
        else input.appendField(new Blockly.FieldTextInput(p.def), p.name);
      }
      this.appendStatementInput("BODY");
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(colour);
    },
  };
  pyGenerator.forBlock[opcode] = (b: Blk) => code(b);
}

// ── The program hat ──────────────────────────────────────────────────────────
// `# Start code here` — the top of the program (EduBlocks opens every project
// with it). Blocks stack UNDER it; it has no previous connection.
Blockly.Blocks["py_start"] = {
  init(this: Blk) {
    this.appendDummyInput().appendField("# Start code here");
    this.setNextStatement(true, null);
    this.setColour("#64748B");
    this.setDeletable(false);
  },
};
pyGenerator.forBlock["py_start"] = () => "# Start code here\n";

// ── Basics ───────────────────────────────────────────────────────────────────
line("py_print_text", PY_COLOR_BASIC, ["print(", '"', { name: "TEXT", def: "Hello!" }, '"', ")"], (b) => `print(${quote(f(b, "TEXT"))})\n`);
line("py_print", PY_COLOR_BASIC, ["print(", { name: "EXPR", def: "number * 5" }, ")"], (b) => `print(${f(b, "EXPR") || '""'})\n`);

// ── Variables + input ────────────────────────────────────────────────────────
line("py_set", PY_COLOR_VAR, [{ name: "NAME", def: "number" }, "=", { name: "VALUE", def: "7" }], (b) => `${f(b, "NAME") || "value"} = ${f(b, "VALUE") || "0"}\n`);
line(
  "py_input_int",
  PY_COLOR_VAR,
  [{ name: "NAME", def: "number" }, "= int(input(", '"', { name: "PROMPT", def: "Which table? " }, '"', "))"],
  (b) => `${f(b, "NAME") || "value"} = int(input(${quote(String(b.getFieldValue("PROMPT") ?? ""))}))\n`,
);

// ── Loops ────────────────────────────────────────────────────────────────────
container("py_for_range", PY_COLOR_LOOP, ["for", { name: "VAR", def: "i" }, "in range(", { name: "ARGS", def: "1, 11" }, "):"], (b) => `for ${f(b, "VAR") || "i"} in range(${f(b, "ARGS") || "1, 11"}):\n${body(b)}`);
container("py_for_in", PY_COLOR_LOOP, ["for", { name: "VAR", def: "item" }, "in", { name: "SEQ", def: "table" }, ":"], (b) => `for ${f(b, "VAR") || "item"} in ${f(b, "SEQ") || "table"}:\n${body(b)}`);

// ── Functions ────────────────────────────────────────────────────────────────
container("py_def", PY_COLOR_DEF, ["def", { name: "NAME", def: "print_table" }, "(", { name: "PARAMS", def: "number" }, "):"], (b) => `def ${f(b, "NAME") || "my_function"}(${f(b, "PARAMS")}):\n${body(b)}`);
line("py_return", PY_COLOR_DEF, ["return", { name: "VALUE", def: "table" }], (b) => `return ${f(b, "VALUE")}\n`.replace(/ \n$/, "\n"));
line("py_call", PY_COLOR_DEF, [{ name: "NAME", def: "print_table" }, "(", { name: "ARGS", def: "number" }, ")"], (b) => `${f(b, "NAME") || "my_function"}(${f(b, "ARGS")})\n`);

// ── Lists ────────────────────────────────────────────────────────────────────
line("py_append", PY_COLOR_LIST, [{ name: "LIST", def: "table" }, ".append(", { name: "VALUE", def: "number * i" }, ")"], (b) => `${f(b, "LIST") || "table"}.append(${f(b, "VALUE")})\n`);

// ── Palettes ─────────────────────────────────────────────────────────────────
// One drawer per idea, composed into progressively larger toolboxes the lesson
// unlocks step by step. The `py_start` hat is pre-placed by starterBlocks and
// is NOT in any palette. Several drawers offer a block with its fields PRESET
// (the table row, the loop's print, start/end questions, the list blocks) so a
// 10-year-old spends the step on the idea, not on retyping a line.
const blk = (type: string, fields?: Record<string, string>) => (fields ? { kind: "block", type, fields } : { kind: "block", type });
const ROW1 = 'number, "x", 1, "=", number * 1';
const ROWI = 'number, "x", i, "=", number * i';

const cat = (name: string, colour: string, contents: unknown[]) => ({ kind: "category", name, colour, contents });
const PRINT_NAME = cat("🖨️ Print", PY_COLOR_BASIC, [blk("py_print_text")]);
const PRINT_ROW = cat("🖨️ Print", PY_COLOR_BASIC, [blk("py_print_text"), blk("py_print", { EXPR: ROW1 })]);
const INPUT_ONE = cat("⌨️ Input", PY_COLOR_VAR, [blk("py_input_int")]);
const INPUT_THREE = cat("⌨️ Input", PY_COLOR_VAR, [
  blk("py_input_int"),
  blk("py_input_int", { NAME: "start", PROMPT: "Start at? " }),
  blk("py_input_int", { NAME: "end", PROMPT: "End at? " }),
]);
const LOOPS = cat("🔁 Loops", PY_COLOR_LOOP, [blk("py_for_range"), blk("py_print", { EXPR: ROWI })]);
const FUNCS = cat("🧰 Functions", PY_COLOR_DEF, [blk("py_def"), blk("py_call")]);
const LISTS = cat("📋 Lists", PY_COLOR_LIST, [
  blk("py_set", { NAME: "table", VALUE: "[]" }),
  blk("py_append"),
  blk("py_print", { EXPR: "table" }),
  // Everything else that works on a whole list lives here too, so a child never
  // meets `for item in table` or `return table` before lists are taught.
  blk("py_for_in"),
  blk("py_return"),
]);

const tb = (...cats: unknown[]) => ({ kind: "categoryToolbox", contents: cats });
// Cumulative, in the order the lesson meets the ideas.
export const PY_TB_BASICS = tb(PRINT_NAME);
export const PY_TB_INPUT = tb(PRINT_ROW, INPUT_ONE);
export const PY_TB_LOOPS = tb(PRINT_ROW, INPUT_ONE, LOOPS);
export const PY_TB_FUNCTIONS = tb(PRINT_ROW, INPUT_ONE, LOOPS, FUNCS);
export const PY_TB_RANGE = tb(PRINT_ROW, INPUT_THREE, LOOPS, FUNCS);
export const PY_TB_LISTS = tb(PRINT_ROW, INPUT_THREE, LOOPS, FUNCS, LISTS);

/** Name → toolbox: the per-step palette a lesson names via `blockCanvas.toolbox`.
 *  A python lesson's toolbox names all start with `py-`. */
export const PY_TOOLBOXES: Record<string, unknown> = {
  "py-basics": PY_TB_BASICS,
  "py-input": PY_TB_INPUT,
  "py-loops": PY_TB_LOOPS,
  "py-functions": PY_TB_FUNCTIONS,
  "py-range": PY_TB_RANGE,
  "py-lists": PY_TB_LISTS,
};
export function resolvePyToolbox(name?: string): unknown {
  return (name && PY_TOOLBOXES[name]) || PY_TB_BASICS;
}
/** The block types a named palette offers (for the authoring check: every block
 *  a step's solution uses must be reachable from that step's palette). */
export function pyToolboxBlockTypes(name?: string): string[] {
  const t = resolvePyToolbox(name) as { contents: { contents: { type: string }[] }[] };
  return t.contents.flatMap((c) => c.contents.map((b) => b.type));
}

/** The whole workspace as ONE Python program. The `py_start` hat is the root
 *  when present; otherwise every top-level stack is emitted top-to-bottom, so a
 *  stray stack the child dropped beside the program still runs (and shows up
 *  in the code panel) rather than vanishing silently. */
export function generatePython(ws: BlocklyNS.Workspace): string {
  pyGenerator.init(ws);
  const tops = ws.getTopBlocks(true);
  const hat = tops.find((t) => t.type === "py_start");
  const roots = hat ? [hat, ...tops.filter((t) => t !== hat)] : tops;
  let out = "";
  for (const r of roots) {
    const c = pyGenerator.blockToCode(r);
    out += Array.isArray(c) ? String(c[0]) : String(c);
  }
  return pyGenerator.finish(out);
}
