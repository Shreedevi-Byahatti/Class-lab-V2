#!/usr/bin/env node
// Fresh STAGING students for the M8 8.1 L1 preview, in one class whose room
// lesson is voice-l1-hatchs-voice (class "M8 8.1 L1 preview (delete me)",
// recreated on each run; deleting its students cascades to their buddy rows).
// Plaintext play tokens are written ONLY to the given local file.
//   node scripts/buddy-sql/staging-preview-student.mjs <out.json> [count]
import { spawnSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const [out, countArg] = process.argv.slice(2);
if (!out) { console.error("usage: staging-preview-student.mjs <out.json> [count]"); process.exit(2); }
const sql = (q) => {
  const r = spawnSync("node", [join(ROOT, "scripts/buddy-sql/staging-gate.mjs"), "sql", q], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`sql failed: ${r.stderr}`);
  return r.stdout.trim();
};
const NAME = "M8 8.1 L1 preview (delete me)";
sql(`delete from students where class_id in (select id from classes where name='${NAME}'); delete from classes where name='${NAME}';`);
const teacher = sql("select teacher_id from classes order by created_at desc limit 1;");
const classId = randomUUID();
sql(`insert into classes (id, teacher_id, name, type, project_id) values ('${classId}', '${teacher}', '${NAME}', 'demo', 'voice-l1-hatchs-voice');`);
const students = [];
for (let i = 0; i < Number(countArg ?? 4); i++) {
  const token = randomBytes(16).toString("base64url"), h = createHash("sha256").update(token).digest("hex"), id = randomUUID();
  sql(`insert into students (id, class_id, name, token, token_hash, token_prefix) values ('${id}', '${classId}', 'Preview kid ${i + 1}', 'preview:${h}', '${h}', '${token.slice(0, 6)}');`);
  students.push({ id, token });
}
writeFileSync(out, JSON.stringify({ classId, students }, null, 1));
console.log(`class ${classId}: ${students.length} staging students → ${out}`);
