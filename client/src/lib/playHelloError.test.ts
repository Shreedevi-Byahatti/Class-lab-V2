/**
 * /play/:token failure classification. Runs headless under
 * `node --import tsx --test`; excluded from the client build by tsconfig.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyPlayHelloError } from "./playHelloError";

// Shaped like playRequest's thrown error (client/src/lib/api.ts).
function apiError(status: number, body: unknown): Error {
  const err: any = new Error((body as any)?.error ?? `play api ${status}`);
  err.status = status;
  err.body = body;
  return err;
}

test("429 too_many_attempts is busy, not a dead link", () => {
  assert.equal(classifyPlayHelloError(apiError(429, { error: "too_many_attempts" })), "busy");
});

test("429 with a non-JSON body (platform edge) is still busy", () => {
  assert.equal(classifyPlayHelloError(apiError(429, null)), "busy");
});

test("404 invalid_or_revoked_link is an invalid link", () => {
  assert.equal(classifyPlayHelloError(apiError(404, { error: "invalid_or_revoked_link" })), "invalid");
});

test("400 invalid_link_token is an invalid link", () => {
  assert.equal(classifyPlayHelloError(apiError(400, { error: "invalid_link_token" })), "invalid");
});

test("non-API failures keep today's invalid screen", () => {
  assert.equal(classifyPlayHelloError(new TypeError("Failed to fetch")), "invalid");
  assert.equal(classifyPlayHelloError(undefined), "invalid");
  assert.equal(classifyPlayHelloError(null), "invalid");
});
