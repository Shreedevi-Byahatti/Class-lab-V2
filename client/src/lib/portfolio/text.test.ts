/**
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/portfolio/text.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPublicText, namesIn, nameTokens } from "./text.ts";

const ok = (s: string, own?: string[]) => checkPublicText(s, { ownNames: own });
const reason = (s: string, own?: string[]) => {
  const r = ok(s, own);
  return r.ok ? "ok" : r.reason;
};

test("plain captions pass, with whitespace collapsed", () => {
  const r = ok("  I made   Robo dance!\n");
  assert.deepEqual(r, { ok: true, value: "I made Robo dance!" });
});

test("refuses links, emails, @handles, long numbers, control characters", () => {
  assert.equal(reason("see www.example.com"), "link");
  assert.equal(reason("my site is robo.com"), "link");
  assert.equal(reason("mail me at a@b.co"), "email");
  assert.equal(reason("follow @robo_fan"), "handle");
  assert.equal(reason("call 98765 43210"), "long_number");
  assert.equal(reason("call 9876543210"), "long_number");
  assert.equal(reason("hi\u0007there"), "control");
  assert.equal(reason("hi\u200Bthere"), "control");
  assert.equal(reason("family 👨\u200D👩\u200D👧"), "ok"); // ZWJ joins emoji
  assert.equal(reason("I tried 3 times and got 1234"), "ok");
});

test("empty and too long", () => {
  assert.equal(reason("   "), "empty");
  assert.equal(reason("a".repeat(141)), "too_long");
  assert.equal(reason("😀".repeat(140)), "ok"); // code points, not UTF-16 units
});

test("the child's own name is refused in any case, unless it is a common word (B2)", () => {
  assert.equal(reason("me and aarav made it", ["Aarav Mehta"]), "own_name");
  assert.equal(reason("AARAV did this", ["Aarav"]), "own_name");
  assert.equal(reason("mehta family robot", ["Aarav Mehta"]), "own_name");
  assert.equal(reason("I hope it works", ["Hope"]), "ok");
  assert.equal(reason("Hope made this", ["Hope"]), "own_name");
  assert.equal(reason("Aaravs robot", ["Aarav"]), "ok"); // whole words only
});

test("namesIn finds classmates for the teacher's highlight", () => {
  assert.deepEqual(namesIn("I built it with priya and Will", ["Priya K", "Will", "Sam"]), ["Priya", "Will"]);
  assert.deepEqual(namesIn("it will work", ["Will"]), []);
  assert.deepEqual(nameTokens(["Jo", "Ana-Maria Lopez"]), ["Ana", "Maria", "Lopez"]);
});
