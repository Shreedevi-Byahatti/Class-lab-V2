/**
 * webClauseHelp — turn the FIRST failing validator clause on a web block step
 * into the words a child needs: the name of the block that is missing, exactly
 * as it reads on the block. Before this, every miss said only "Not done yet,
 * peek at the hints", so the child had to guess which of seven blocks it was.
 *
 * A static table on purpose (not "find the generator that emits this code"):
 * `addEventListener` is emitted by two different blocks, `list.appendChild(li)`
 * also comes from the 💾 remember helper, and CSS checks depend on dropdowns.
 * Keyed by the WHOLE clause string, as written in the lesson's validator.
 * webClauseHelp.test.ts fails if a planner clause has no entry here.
 *
 * Dependency-free so node tests can import it (blocks-web.ts pulls in Blockly).
 */

export const WEB_CLAUSE_HELP: Record<string, string> = {
  'html_contains:id="add-form"': "Missing: 📝 add-a-task form, inside index.html.",
  'html_contains:id="new-item"': "Missing: ⌨️ text box, inside the 📝 add-a-task form.",
  'html_contains:id="add-btn"': "Missing: 🔘 button that says Add, inside the 📝 add-a-task form.",
  "html_inside:#add-form|#new-item,#add-btn": "The ⌨️ text box and the 🔘 Add button must go INSIDE the 📝 add-a-task form. Drag them into its gap.",
  "html_outside:#add-form|#list": "The 📋 empty task list is INSIDE the 📝 add-a-task form, so the text box gets squashed. Drag the list out and drop it just BELOW the form.",
  'html_contains:id="list"': "Missing: 📋 empty task list, just below the form.",
  "css_rule:.topbar|background: var(--theme)": "Missing: a style rule for .topbar with background: your colour.",
  "css_contains:var(--theme)": "Missing: your .topbar rule with background: your colour (from Paint your planner).",
  'js_contains:form.addEventListener("submit"': "Missing: ▶ when the Add form is sent, inside script.js.",
  "js_contains:e.preventDefault();": "Missing: 🚫 stop the page reloading.",
  "js_contains:const text = box.value;": "Missing: 📥 get what they typed.",
  'js_contains:if (text === "") return;': "Missing: 🙈 if the box is empty, stop.",
  'js_contains:document.createElement("li")': "Missing: 🆕 make a new task row.",
  "js_contains:li.textContent = text;": "Missing: ✍️ put the words in the row.",
  "js_contains:list.appendChild(li);": "Missing: ➕ add the row to the list.",
  'js_contains:box.value = "";': "Missing: 🧹 clear the box.",
  'js_contains:list.addEventListener("click"': "Missing: ☑️ let a tap cross off a task, in script.js.",
  'js_contains:classList.toggle("done")': "Missing: ☑️ let a tap cross off a task, in script.js.",
  "css_rule:.done|text-decoration: line-through": "Missing: a style rule for .done with text-decoration: cross out (line-through).",
  "js_contains:remember();": "Missing: 💾 remember my tasks after I close it.",
  add_works:
    "All the blocks are there, but Add doesn't work right yet. Check the order inside ▶ when the Add form is sent: 🚫 → 📥 → 🙈 → 🆕 → ✍️ → ➕ → 🧹. (🙈 goes right after 📥, so an empty box adds nothing.)",
  crossoff_works:
    "Tapping a task doesn't cross it off yet. Use ONE ☑️ block, in script.js on its own, not inside ▶ when the Add form is sent.",
  remember_works:
    "Your app doesn't bring your tasks back right yet. Use ONE 💾 block, in script.js on its own, not inside ▶ when the Add form is sent.",
  preview_ok: "Your app hit an error when it opened. Check the order of your blocks.",
};

/** The child-facing line for a failing clause, or null if none is known. */
export function helpForClause(clause: { op: string; payload: string }): string | null {
  const key = clause.payload ? `${clause.op}:${clause.payload}` : clause.op;
  return WEB_CLAUSE_HELP[key] ?? null;
}
