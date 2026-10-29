import { test } from "node:test";
import assert from "node:assert/strict";
import { welcomeLink, sentTooRecently, SEND_LINK_GAP_MS } from "./authLinks.js";
import { buildInviteEmail } from "./inviteEmail.js";

test("welcome link points at our page, never Supabase's spend-on-GET verify", () => {
  const l = welcomeLink("https://classlab.example.com/", "a1b2c3d4e5", "invite");
  assert.equal(l, "https://classlab.example.com/auth/welcome?token_hash=a1b2c3d4e5&type=invite");
  assert.ok(!l.includes("/auth/v1/verify"));
  assert.equal(welcomeLink("https://x.test", "abc", "recovery"), "https://x.test/auth/welcome?token_hash=abc&type=recovery");
});

test("welcome link refuses types the page won't redeem and malformed hashes", () => {
  assert.throws(() => welcomeLink("https://x.test", "abc", "magiclink"));
  assert.throws(() => welcomeLink("https://x.test", "abc", "signup"));
  assert.throws(() => welcomeLink("https://x.test", "abc&type=invite", "recovery"));
  assert.throws(() => welcomeLink("https://x.test", "", "invite"));
});

test("send-link throttle: one email per address per gap, newest stamp wins", () => {
  const now = Date.parse("2026-10-14T10:00:00Z");
  assert.equal(sentTooRecently([], now), false);
  assert.equal(sentTooRecently([null, undefined], now), false);
  assert.equal(sentTooRecently(["2026-10-14T09:59:30Z"], now), true);
  assert.equal(sentTooRecently(["2026-10-14T09:58:00Z"], now), false);
  assert.equal(sentTooRecently(["2026-10-14T09:00:00Z", now - 5_000], now), true);
  assert.equal(sentTooRecently([now - SEND_LINK_GAP_MS], now), false);
  assert.equal(sentTooRecently(["not a date"], now), false);
});

test("emails say the link works once and only the newest one works", () => {
  for (const kind of ["invite", "reset"] as const) {
    const { subject, html, text } = buildInviteEmail("https://x.test/auth/welcome?token_hash=abc&type=invite", kind);
    assert.ok(subject.length > 0);
    assert.match(text, /works once/);
    assert.match(text, /newest/);
    assert.match(html, /Email me a new link/);
    assert.ok(html.includes("token_hash=abc&amp;type=invite"), "the link is HTML-escaped in the markup");
  }
  assert.notEqual(buildInviteEmail("https://x.test/a", "invite").subject, buildInviteEmail("https://x.test/a", "reset").subject);
});
