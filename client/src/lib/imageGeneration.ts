/**
 * imageGeneration — the one place an AI picture is requested, so the wizard,
 * the legacy modal and the rail's "Try again" all behave the same.
 *
 * A failure leaves its placeholder in place, with the request attached, until
 * the learner acts on it. The old modal code erased the failed row after six
 * seconds, which took the only trace of the failure (and the words the child
 * had typed) with it -- the report's §4.
 */
import { useStore, type ImageGenRequest } from "@/store";
import { apiGenerateImage } from "./api";
import { isStudentSession } from "./studentSession";
import { CREDIT_COST, imageOpFor } from "./credits";

export type ImageGenOutcome = { ok: true; assetId: string } | { ok: false; error: string };

/** Child-legible failure text. The raw message is kept short rather than hidden. */
export function legibleGenError(e: unknown): string {
  const err = e as { message?: string; timeout?: boolean; status?: number } | null;
  const raw = String(err?.message ?? "");
  if (err?.timeout) return "The drawing took too long and we stopped waiting.";
  // The server answers a bad request with its validator's raw JSON (a child saw
  // `{"code":"too_big","maximum":2000…}` on staging). Say it in words instead.
  if (/too_big/.test(raw) && /prompt|maximum/.test(raw)) return "Those words are too long for the drawing service. Shorten your prompt and try again.";
  if (/^\s*\[?\s*\{[\s\S]*"code"\s*:/.test(raw)) return "The drawing service didn't accept that request. Change the words and try again.";
  if (err?.status === 429 || /capped|used up|rate/i.test(raw)) return "You've used up your AI pictures for now.";
  if (/Failed to fetch|NetworkError|network|ECONN/i.test(raw)) return "We couldn't reach the drawing service.";
  return raw ? raw.slice(0, 140) : "The picture didn't come back.";
}

export async function runImageGeneration(
  req: ImageGenRequest,
  opts: { retryOf?: string } = {},
): Promise<ImageGenOutcome> {
  const s = useStore.getState();
  // A student always gets the basic model (the play route sends no model), so
  // that is what they are charged, by the server.
  const op = isStudentSession() ? "image-basic" : imageOpFor(req.model);
  const charge = s.beginAiCharge(op);
  if (!charge.ok) {
    const error = `Not enough credits, this costs ${CREDIT_COST[op]}.`;
    if (opts.retryOf) s.failGeneration(opts.retryOf, error);
    return { ok: false, error };
  }
  let pendingId = opts.retryOf ?? null;
  if (pendingId) s.retryGeneration(pendingId);
  else {
    // A fresh attempt supersedes earlier FAILED rows for the same file. Until
    // then they stay: cancelling the wizard must leave the failure (and its
    // "use the sample" way out) on screen, not make it vanish.
    for (const g of s.pendingGenerations) {
      if (g.projectId === req.projectId && g.filename === req.filename && g.error) s.finishGeneration(g.id);
    }
    pendingId = s.startGeneration({ projectId: req.projectId, filename: req.filename, kind: "image", request: req });
  }
  // Remembered per filename so "make it again" and a retry reopen with the
  // learner's own words, not the template.
  s.noteArtRequest(req.projectId, req.filename, req);
  // set once the picture is paid for and delivered: a later throw below must
  // not show a refund the server never made
  let chargeSettled = false;
  try {
    const r = await apiGenerateImage({
      prompt: req.prompt,
      model: req.model,
      imageUrls: req.imageUrls,
      aspectRatio: req.aspectRatio,
      projectId: req.projectId,
      filename: req.filename,
      creditKey: charge.creditKey,
    });
    const st = useStore.getState();
    st.endAiCharge(op, charge.creditKey, { ok: true, balance: r.credits?.balance });
    chargeSettled = true;
    // Every row the server returned (one per generation now, on both routes),
    // so the cache never holds a stale record for any of them.
    if (r.assets?.length) st.putAssets(r.assets); else st.putAsset(r.asset);
    st.addAssetToProject(req.projectId, r.asset.id);
    st.bumpCost(req.projectId, r.costCents);
    st.finishGeneration(pendingId);
    return { ok: true, assetId: r.asset.id };
  } catch (e) {
    const st = useStore.getState();
    if (!chargeSettled) st.endAiCharge(op, charge.creditKey, { ok: false, error: e }, "Image gen failed");
    const error = legibleGenError(e);
    st.failGeneration(pendingId, error);
    return { ok: false, error };
  }
}
