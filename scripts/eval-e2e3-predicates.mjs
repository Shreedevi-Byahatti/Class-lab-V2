#!/usr/bin/env node
/** Feeds the review's exact counterexamples to the browser-harness verdicts.
 *  Each must be REJECTED; the control-first-then-aliases order must PASS. */
import { delVerdict, rerunVerdict, lostVerdict, artifactMatches, pngInfo } from "./lib/e2e3-predicates.mjs";
import { deflateSync } from "node:zlib";

function png(w, h, [r, g, b]) {
  const T = [...Array(256)].map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = T[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const ch = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  const raw = Buffer.concat([...Array(h)].map(() => Buffer.concat([Buffer.from([0]), ...Array(w).fill(Buffer.from([r, g, b]))])));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), ch("IHDR", ih), ch("IDAT", deflateSync(raw)), ch("IEND", Buffer.alloc(0))]);
}
const good = png(12, 6, [255, 0, 255]);
const exp = { width: 12, height: 6, sha256: pngInfo(good).sha256 };

let fails = 0;
const expect = (id, what, v, wantOk) => {
  const ok = v.ok === wantOk;
  if (!ok) fails++;
  console.log(`  ${id.padEnd(5)} ${(ok ? "pass" : "FAIL").padEnd(5)} ${what}  — verdict ${v.ok ? "ACCEPTED" : "REJECTED"}${v.ok ? "" : ": " + v.why}`);
};
console.log("\nreview counterexamples → must be REJECTED\n");
expect("C1", "E3rerun: unchanged TWO rows + HTTP 200 body 'not a png'",
  rerunVerdict({ deletionEstablished: true, name: "x.png", rowsForName: 2, blob: Buffer.from("not a png"), expected: exp, pythonReadback: "(12, 6) (255, 0, 255)", expectedReadback: "(12, 6) (255, 0, 255)" }), false);
expect("C2", "E3lost: one row with HTTP 200 EMPTY blob",
  lostVerdict({ interceptedHits: 1, serverStatus: 200, rowsForName: 1, blob: Buffer.alloc(0), expected: exp }), false);
expect("C3", "E3rerun without an established prior deletion",
  rerunVerdict({ deletionEstablished: false, name: "x.png", rowsForName: 1, blob: good, expected: exp, pythonReadback: "(12, 6) (255, 0, 255)", expectedReadback: "(12, 6) (255, 0, 255)" }), false);
expect("C4", "artifact: right dims, WRONG content (stale/other colour)",
  artifactMatches(png(12, 6, [0, 255, 0]), exp), false);
expect("C5", "artifact: valid PNG, wrong dimensions",
  artifactMatches(png(8, 8, [255, 0, 255]), exp), false);

console.log("\nreview false-fail → must now PASS\n");
const base = { dialogAccepted: true, http: 200, aliasIds: ["a", "b"], deletedIds: ["a", "b"], removedFromListing: ["a", "b"], uiDeleteButtonsBefore: 2, uiDeleteButtonsAfter: 0, sharedObjectPresent: false, controlId: "c", controlObjectPresent: false };
expect("P1", "E3del: control deliberately deleted earlier, aliases then correctly removed",
  delVerdict({ ...base, controlDeletedEarlier: true, nextRows: [] }), true);
expect("P2", "E3del: control kept, aliases removed, control intact",
  delVerdict({ ...base, controlDeletedEarlier: false, controlObjectPresent: true, nextRows: [{ id: "c" }] }), true);
expect("P3", "E3del: aliases removed but UI kept a row until reload (broken client reconciliation)",
  delVerdict({ ...base, controlDeletedEarlier: true, nextRows: [], uiDeleteButtonsAfter: 1 }), false);
expect("P4", "the good artifact matches its own identity", artifactMatches(good, exp), true);

console.log(`\n  ${fails === 0 ? "ALL PREDICATE CHECKS PASS" : fails + " PREDICATE CHECK(S) FAILED"}\n`);
process.exit(fails ? 1 : 0);
