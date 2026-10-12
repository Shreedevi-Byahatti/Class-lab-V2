// Deterministic hashes for Module 8: card fingerprints (content-based
// revisions, A2), the authoritative request hash a recording must match (E05,
// computed by the server, never accepted from a client) and the digest a retry
// is compared by (⟲R4).
import { createHash } from "node:crypto";

/** JSON with object keys sorted at every level, so equal content always
 *  serialises to the same string whatever order fields were set in. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value ?? null);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const o = value as Record<string, unknown>;
  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson(o[k])}`).join(",")}}`;
}

export const sha256 = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");

export type FingerprintInput = {
  fields: {
    name: string; learnerLevel: number; role: string; packetId: string; packetVersion: string;
    jobTemplate: string; criteria: string[]; sentenceIds: string[]; rules: Record<string, boolean>;
  };
  wording: { job: string | null; rules: Record<string, string> } | null;
};

/** A2 fingerprint: name, level, role, subject + packet version, job template +
 *  wording, criteria, sentence ids, rules. Order of criteria/sentences does not
 *  matter; notes, reasons, judgments and checks are not part of it. */
export function cardFingerprint(c: FingerprintInput): string {
  const f = c.fields;
  return sha256(canonicalJson({
    name: f.name, learnerLevel: f.learnerLevel, role: f.role, packetId: f.packetId, packetVersion: f.packetVersion,
    jobTemplate: f.jobTemplate, criteria: [...f.criteria].sort(), sentenceIds: [...f.sentenceIds].sort(),
    rules: f.rules, wording: c.wording ?? { job: null, rules: {} },
  }));
}

/** Retry comparison (⟲R4). Normalises only surrounding whitespace. */
export function messageDigest(message: string): string {
  return sha256(`buddy-message:${message.trim()}`);
}

/** E05: the hash a recording is bound to, from the authoritative request. */
export function requestHash(r: {
  templateVersion: string; cardFingerprint: string; packetId: string; packetVersion: string;
  history: { role: string; text: string }[]; request: string;
}): string {
  return sha256(canonicalJson({ ...r, request: r.request.trim() }));
}
