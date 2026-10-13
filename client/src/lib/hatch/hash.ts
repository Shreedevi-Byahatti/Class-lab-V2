/** FNV-1a 32-bit over a string, hex. Content identity for packed cards and
 *  collection fingerprints: stable across devices and in node. */
export function fnv1a(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Content hash of one packed 32×32 card (the 1368-char base64). */
export function cardHash(b64: string): string {
  return `px-${fnv1a(b64)}`;
}
