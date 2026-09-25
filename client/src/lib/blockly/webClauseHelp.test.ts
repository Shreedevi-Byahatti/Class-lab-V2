/**
 * Every clause a runtime:"web" lesson's block step checks must have a
 * child-facing line in WEB_CLAUSE_HELP, so a failed Check names the missing
 * block instead of "peek at the hints". Also: every behaviour op a lesson uses
 * is a known grader op.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { helpForClause } from "./webClauseHelp";
import { parseValidatorRule, VALIDATOR_OP_SET } from "../validatorOps";

const DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../../data/projects");
const slugs: string[] = JSON.parse(readFileSync(resolve(DIR, "index.json"), "utf8"));

for (const slug of slugs) {
  const lesson = JSON.parse(readFileSync(resolve(DIR, `${slug}.json`), "utf8"));
  if (lesson.runtime !== "web") continue;
  for (const task of lesson.tasks) {
    if (!task.blockCanvas || !task.validator) continue;
    test(`${slug}/${task.id}: every clause names what is missing`, () => {
      for (const c of parseValidatorRule(task.validator)) {
        assert.ok(VALIDATOR_OP_SET.has(c.op), `unknown op ${c.op}`);
        assert.ok(helpForClause(c), `no WEB_CLAUSE_HELP entry for "${c.payload ? `${c.op}:${c.payload}` : c.op}"`);
      }
    });
  }
}
