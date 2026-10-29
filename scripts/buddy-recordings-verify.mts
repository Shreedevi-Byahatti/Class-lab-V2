// Batch 8.2: every captured recording must match the manifest EXACTLY (request
// hash, card fingerprint, template version, packet), or it would never play.
// No network.  pnpm -F @class-lab/api exec tsx ../scripts/buddy-recordings-verify.mts
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildCaseManifest } from "../api/_buddy/manifest.js";

const dir = join(dirname(fileURLToPath(import.meta.url)), "../api/_buddy/recordings");
const manifest = new Map(buildCaseManifest().map((m) => [m.id, m]));
let bad = 0;
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort() : [];
for (const f of files) {
  const r = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const m = manifest.get(r.id);
  const problems = !m ? ["not in the manifest"] : [
    ["requestHash", r.requestHash, m.requestHash], ["cardFingerprint", r.cardFingerprint, m.cardFingerprint],
    ["templateVersion", r.templateVersion, m.templateVersion], ["packet", r.packet, m.packet],
  ].filter(([, a, b]) => a !== b).map(([k]) => `${k} differs`);
  if (r.kind !== "recording" || typeof r.reply !== "string" || !r.reply.trim()) problems.push("not a usable recording");
  if (problems.length) bad++;
  console.log(`${r.id}: ${problems.length ? problems.join(", ") : "matches the manifest"} (${r.candidate}, served ${r.servedModel})`);
}
console.log(files.length ? `${files.length} recordings, ${bad} mismatched` : "no recordings");
process.exit(bad ? 1 : 0);
