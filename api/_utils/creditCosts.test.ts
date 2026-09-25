/**
 * The server's price table must equal the one the app shows the child
 * (client/src/lib/credits.ts). They are two copies because the api cannot
 * import client code; this test is what keeps them one number.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CREDIT_COST as SERVER } from "./creditCosts.js";
import { CREDIT_COST as CLIENT } from "../../client/src/lib/credits.js";

test("server and app charge the same credits for every action", () => {
  assert.deepEqual({ ...SERVER }, { ...CLIENT });
});
