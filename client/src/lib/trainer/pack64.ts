/**
 * 32×32 grid ⇄ base64 — the on-the-wire form of one drawing.
 *
 * A grid of floats is 4KB raw; one byte per pixel, base64'd, is exactly
 * 1368 chars and rides in the project blob with everything else. The loss is
 * invisible to a cosine k-NN over a blurred grid (verified by eval:trainer,
 * which runs the real engine over this encoder).
 *
 * Pure, DOM-free: `btoa`/`atob` are globals in every supported browser and in
 * Node ≥ 16, so the same module serves TrainerStage, the doodle ledger and
 * the headless proof scripts. TrainerStage re-exports these for its callers.
 */

/** Length of a packed 32×32 card: 1024 bytes → ceil(1024/3)·4 = 1368 chars. */
export const PACKED_CARD_LEN = 1368;

export function packPixels(px: Float32Array): string {
  const bytes = new Uint8Array(px.length);
  for (let i = 0; i < px.length; i++) bytes[i] = Math.max(0, Math.min(255, Math.round(px[i] * 255)));
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function unpackPixels(b64: string): Float32Array {
  const bin = atob(b64);
  const out = new Float32Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i) / 255;
  return out;
}
