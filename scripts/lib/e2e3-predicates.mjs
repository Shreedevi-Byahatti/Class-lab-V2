/**
 * Pure verdicts for the E2/E3 browser harness. Kept out of the harness so the
 * exact counterexamples a review raised can be fed in and shown to be rejected
 * without a signed-in browser. Every verdict returns { ok, why }.
 */
import { createHash } from "node:crypto";

/** Minimal PNG inspection: signature + IHDR. Enough to reject empty, stale-type
 *  and non-PNG bodies before any pixel claim is made. */
export function pngInfo(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes ?? []);
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 33 || !sig.every((v, i) => b[i] === v)) return { ok: false, why: "not a PNG" };
  if (String.fromCharCode(b[12], b[13], b[14], b[15]) !== "IHDR") return { ok: false, why: "no IHDR" };
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return { ok: true, width: dv.getUint32(16), height: dv.getUint32(20), sha256: createHash("sha256").update(b).digest("hex") };
}

/** The downloaded artifact must be a decodable PNG of the EXPECTED identity. */
export function artifactMatches(bytes, expected) {
  const info = pngInfo(bytes);
  if (!info.ok) return { ok: false, why: info.why };
  if (expected.width !== undefined && info.width !== expected.width) return { ok: false, why: `width ${info.width} != ${expected.width}` };
  if (expected.height !== undefined && info.height !== expected.height) return { ok: false, why: `height ${info.height} != ${expected.height}` };
  if (expected.sha256 && info.sha256 !== expected.sha256) return { ok: false, why: "content hash differs" };
  return { ok: true, why: "decoded PNG matches expected identity", info };
}

/** E3del. `controlDeletedEarlier` records that the control row was intentionally
 *  removed in an earlier attempt, so the assertion about it flips from
 *  "still present" to "absent, and that was expected". */
export function delVerdict(o) {
  const w = [];
  if (!o.dialogAccepted) w.push("fixture confirmation not captured/accepted");
  if (o.http !== 200) w.push(`DELETE http ${o.http}`);
  const aliasSet = new Set(o.aliasIds);
  if (!o.aliasIds.length) w.push("no alias ids known");
  if (!o.aliasIds.every((id) => (o.deletedIds ?? []).includes(id))) w.push("deletedIds omits an alias");
  if (!o.aliasIds.every((id) => o.removedFromListing.includes(id))) w.push("an alias survives in the listing");
  if (o.uiDeleteButtonsBefore - o.uiDeleteButtonsAfter !== o.aliasIds.length) w.push(`UI removed ${o.uiDeleteButtonsBefore - o.uiDeleteButtonsAfter} rows immediately, expected ${o.aliasIds.length}`);
  if (o.sharedObjectPresent) w.push("shared object still present");
  if (o.controlDeletedEarlier) {
    if (o.nextRows.some((r) => r.id === o.controlId)) w.push("control reappeared after being deleted");
  } else {
    if (!o.nextRows.some((r) => r.id === o.controlId)) w.push("control row was lost");
    if (!o.controlObjectPresent) w.push("control object was lost");
  }
  if ([...aliasSet].some((id) => o.nextRows.some((r) => r.id === id))) w.push("alias id still listed");
  return { ok: w.length === 0, why: w.join("; ") || "alias set removed, control state as expected" };
}

/** Identical rerun after an OBSERVED deletion of the same unique artifact. */
export function rerunVerdict(o) {
  const w = [];
  if (!o.deletionEstablished) return { ok: false, why: "prerequisite deletion not established", unrun: true };
  if (o.rowsForName !== 1) w.push(`expected exactly 1 row for ${o.name}, got ${o.rowsForName}`);
  const a = artifactMatches(o.blob, o.expected); if (!a.ok) w.push(`blob: ${a.why}`);
  if (o.pythonReadback !== o.expectedReadback) w.push(`python readback ${JSON.stringify(o.pythonReadback)} != ${JSON.stringify(o.expectedReadback)}`);
  return { ok: w.length === 0, why: w.join("; ") || "re-saved, single row, decoded and reopened as expected" };
}

/** Response lost after commit, then identical retry. */
export function lostVerdict(o) {
  const w = [];
  if (o.interceptedHits < 1) w.push("save was never intercepted");
  if (o.serverStatus !== 200) w.push(`server did not commit (status ${o.serverStatus})`);
  if (o.rowsForName !== 1) w.push(`expected exactly 1 row, got ${o.rowsForName}`);
  const a = artifactMatches(o.blob, o.expected); if (!a.ok) w.push(`blob: ${a.why}`);
  return { ok: w.length === 0, why: w.join("; ") || "server committed, reply dropped, retry converged to one correct row" };
}

/** Save rejected BEFORE forwarding, then identical retry of the SAME name. */
export function rejectVerdict(o) {
  const w = [];
  if (o.interceptedHits < 1) w.push("save was never intercepted");
  if (o.rowsAfterRejection !== 0) w.push(`rejected save persisted ${o.rowsAfterRejection} row(s)`);
  if (o.rowsAfterRetry !== 1) w.push(`retry produced ${o.rowsAfterRetry} row(s), expected 1`);
  const a = artifactMatches(o.blob, o.expected); if (!a.ok) w.push(`blob: ${a.why}`);
  return { ok: w.length === 0, why: w.join("; ") || "rejected save left nothing; identical retry saved once, correct bytes" };
}

/** E2 ordering: one restoration completed while the other was held; Run stayed
 *  disabled; after release Run enabled and the KNOWN artifact read back exactly. */
export function e2Verdict(o) {
  const w = [];
  if (o.heldHits < 1) w.push("held request never arrived");
  if (!o.otherCompleted) w.push("the un-held restoration did not complete while the gate was held");
  if (!o.whileHeld || !o.whileHeld.disabled) w.push("Run was not disabled while held");
  if (o.whileHeld && o.whileHeld.label !== "Restoring…") w.push(`label while held was ${JSON.stringify(o.whileHeld?.label)}`);
  if (!o.after || o.after.disabled) w.push("Run did not enable after release");
  if (o.expectedReadback !== undefined && o.readback !== o.expectedReadback) w.push(`readback ${JSON.stringify(o.readback)} != ${JSON.stringify(o.expectedReadback)}`);
  return { ok: w.length === 0, why: w.join("; ") || "held/completed ordering observed, Run gated, exact readback" };
}

export function e2FailureVerdict(o) {
  const w = [];
  if (o.interceptedHits < 1) w.push("library request never intercepted");
  if (!o.visibleNote) w.push("no visible failure explanation");
  if (!o.runUsable) w.push("Run never became usable (permanently pending)");
  return { ok: w.length === 0, why: w.join("; ") || "failure explained visibly and Run recovered" };
}

/** Reset: the artifact existed and was saved BEFORE reset; reset happened without
 *  navigation; identical rerun then reload yields exactly one correct row. */
export function resetVerdict(o) {
  const w = [];
  if (!o.savedBeforeReset) w.push("artifact was not saved before reset");
  if (!o.resetObservedWithoutNavigation) w.push("reset was not observed in-app without navigation");
  if (o.rowsAfterReload !== 1) w.push(`expected exactly 1 row after reload, got ${o.rowsAfterReload}`);
  const a = artifactMatches(o.blob, o.expected); if (!a.ok) w.push(`blob: ${a.why}`);
  if (o.pythonReadback !== o.expectedReadback) w.push("python readback mismatch");
  return { ok: w.length === 0, why: w.join("; ") || "pre-reset artifact re-persisted after reset and survived reload" };
}
