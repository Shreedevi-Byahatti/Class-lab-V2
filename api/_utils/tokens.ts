// Student play-link token hashing.
//
// We persist sha256(token) in students.token_hash (and the first 6 chars
// of the plaintext in students.token_prefix, for support tooling — never
// enough to log in with). The plaintext token is what the student's
// browser holds in the URL; the server hashes incoming tokens and
// compares against token_hash. This means a DB leak doesn't leak any
// active student credential.
//
// During the 006a→006c transition we dual-read: prefer the hash, fall
// back to plaintext for any row that hasn't been backfilled yet. Once
// 006c drops the plaintext column the fallback dies on its own.
import { createHash, randomBytes } from "node:crypto";

/** 128-bit URL-safe student token — the student's permanent credential. */
export function mintTokenPlaintext(): string {
  return randomBytes(16).toString("base64url");
}

export function hashToken(plaintext: string): string {
  return createHash("sha256").update(plaintext).digest("hex");
}

export function tokenPrefix(plaintext: string): string {
  return plaintext.slice(0, 6);
}

/** Mint a fresh token + the row fields we persist for it. */
export function mintTokenFields(): {
  plaintext: string;
  token_hash: string;
  token_prefix: string;
} {
  const plaintext = mintTokenPlaintext();
  return {
    plaintext,
    token_hash: hashToken(plaintext),
    token_prefix: tokenPrefix(plaintext),
  };
}
