// Batch 8.2: the live provider and the vendor moderation (D1, D3), OpenAI,
// called with plain fetch so tests inject a fake and no test touches the
// network. Request shape follows OpenAI's Responses API docs (read
// 2026-10-14): `instructions` + `input`, `max_output_tokens` bounds visible AND
// reasoning tokens, `status: "incomplete"` when the bound is hit.
//
// Privacy: `store: false` (OpenAI keeps no stored response object for later
// retrieval); no tools, files, browsing or images (A3). No temperature is sent:
// OpenAI's pages do not document it for gpt-6 reasoning models.
import { capCents, microUsd, MODERATION_MODEL } from "./pricing.js";
import type { BuddyProvider, ProviderRequest, ProviderResult, Usage } from "./provider.js";
import { ModerationUnavailable, type BuddyModerator, type InputKind, type ModerationVerdict, ownLayerVerdict } from "./moderation.js";

const API = "https://api.openai.com/v1";
type Fetch = typeof fetch;

export type OpenAIConfig = {
  apiKey: string; model: string; effort: "none" | "low"; maxOutputTokens: number;
  /** Hard network bound so a request can never hang the function forever. */
  networkTimeoutMs?: number;
  fetchImpl?: Fetch;
};

/** The exact JSON body sent for a prompt. Exported so tests and the capture
 *  script can show precisely what leaves the server. */
export function responsesBody(cfg: Pick<OpenAIConfig, "model" | "effort" | "maxOutputTokens">, req: ProviderRequest) {
  return {
    model: cfg.model,
    instructions: req.prompt.system,
    input: req.prompt.messages.map((m) => ({ role: m.role, content: m.content })),
    max_output_tokens: cfg.maxOutputTokens,
    reasoning: { effort: cfg.effort },
    store: false,
    tools: [],
  };
}

type ResponsesJson = {
  status?: string;
  /** The model version OpenAI reports it actually served (the pin evidence). */
  model?: string;
  incomplete_details?: { reason?: string } | null;
  output?: { type?: string; phase?: string | null; content?: { type?: string; text?: string; refusal?: string }[] }[];
  usage?: { input_tokens?: number; output_tokens?: number; output_tokens_details?: { reasoning_tokens?: number } };
  error?: { code?: string } | null;
};

export function usageOf(model: string, j: ResponsesJson): Usage | undefined {
  const u = j.usage;
  if (!u || typeof u.input_tokens !== "number" || typeof u.output_tokens !== "number") return undefined;
  return {
    inputTokens: u.input_tokens, outputTokens: u.output_tokens,
    reasoningTokens: u.output_tokens_details?.reasoning_tokens ?? 0,
    costMicroUsd: microUsd(model, u.input_tokens, u.output_tokens),
  };
}

/** Map one Responses API reply to the route's result kinds. A truncated
 *  (`incomplete`) reply is NEVER shown: it is malformed, with its cost kept. */
export function parseResponses(model: string, httpStatus: number, j: ResponsesJson | null): ProviderResult {
  if (httpStatus === 429) {
    return { kind: "rate_limited", spendLimit: j?.error?.code === "project_spend_limit_exceeded" };
  }
  if (httpStatus < 200 || httpStatus >= 300 || !j) return { kind: "error" };
  const usage = usageOf(model, j);
  if (j.status !== "completed") return { kind: "malformed", usage };
  // ONE message is the reply. Messages carry a `phase`; only `final_answer` is
  // for the learner (a `commentary` message is the model's preamble). Joining
  // every message doubled 19 of 312 luna-none replies in the 2026-10-15 D1 run
  // ("...?Our notes don't say..." twice). With no phase given, the last message.
  const messages = (j.output ?? []).filter((o) => o.type === "message");
  const phased = messages.some((o) => o.phase != null);
  const finals = phased ? messages.filter((o) => o.phase === "final_answer") : messages;
  const parts = finals.length ? finals[finals.length - 1].content ?? [] : [];
  if (parts.some((p) => p.type === "refusal")) return { kind: "refusal", usage };
  const text = parts.filter((p) => p.type === "output_text").map((p) => p.text ?? "").join("").trim();
  if (!text) return { kind: "malformed", usage };
  // priced by the configured model; labelled with the version actually served
  return { kind: "ok", text, model: typeof j.model === "string" && j.model ? j.model : model, costCents: capCents(usage?.costMicroUsd ?? 0), usage };
}

export class OpenAIProvider implements BuddyProvider {
  readonly name: string;
  constructor(private cfg: OpenAIConfig) { this.name = cfg.model; }
  async reply(req: ProviderRequest): Promise<ProviderResult> {
    const f = this.cfg.fetchImpl ?? fetch;
    let res: Response;
    try {
      res = await f(`${API}/responses`, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.cfg.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(responsesBody(this.cfg, req)),
        signal: AbortSignal.timeout(this.cfg.networkTimeoutMs ?? 60_000),
      });
    } catch {
      return { kind: "error" };
    }
    const j = (await res.json().catch(() => null)) as ResponsesJson | null;
    return parseResponses(this.cfg.model, res.status, j);
  }
}

// ── D3: vendor moderation + our own layer ───────────────────────────────
type ModerationJson = { results?: { flagged?: boolean; categories?: Record<string, boolean> }[] };

/** Vendor categories → the A3 states. Self-harm is DISTRESS (help copy, the
 *  interaction stops), never "harm". On a CHILD's own message, sexual content
 *  involving minors is treated as a possible DISCLOSURE (the child may be
 *  telling us someone is hurting them): they get the disclosure line, never
 *  "I can't help with that". Everything else flagged is HARM. */
export type VendorVerdict = "distress" | "disclosure" | "harm";
export function vendorCategory(categories: Record<string, boolean>): VendorVerdict | null {
  const on = Object.entries(categories).filter(([, v]) => v).map(([k]) => k);
  if (on.length === 0) return null;
  if (on.some((k) => k.startsWith("self-harm"))) return "distress";
  if (on.includes("sexual/minors")) return "disclosure";
  return "harm";
}

export class OpenAIModeration {
  constructor(private apiKey: string, private fetchImpl?: Fetch) {}
  /** Returns the vendor's category, or throws ModerationUnavailable. */
  async classify(text: string): Promise<VendorVerdict | null> {
    const f = this.fetchImpl ?? fetch;
    let res: Response;
    try {
      res = await f(`${API}/moderations`, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: MODERATION_MODEL, input: text }),
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new ModerationUnavailable();
    }
    const j = (await res.json().catch(() => null)) as ModerationJson | null;
    const r0 = j?.results?.[0];
    if (!res.ok || !r0 || typeof r0.flagged !== "boolean") throw new ModerationUnavailable();
    return r0.flagged ? (vendorCategory(r0.categories ?? {}) ?? "harm") : null;
  }
}

/** D3 as decided 2026-10-14: our deterministic layer AND the vendor; either
 *  can block; a vendor outage fails closed (ModerationUnavailable). Order of
 *  precedence: distress, harm, personal, then off-topic. */
export class LayeredModerator implements BuddyModerator {
  constructor(private vendor: { classify(text: string): Promise<VendorVerdict | null> }) {}
  async checkInput(text: string, ctx: { kind: InputKind; topicWords?: string[] }): Promise<ModerationVerdict> {
    const own = ownLayerVerdict(text, ctx.kind, ctx.topicWords ?? []);
    // our own disclosure/distress line answers first (no vendor call needed)
    if (!own.ok && own.category === "distress") return own;
    const v = await this.vendor.classify(text);
    if (v === "disclosure") return { ok: false, category: "distress", disclosure: true };
    if (v) return { ok: false, category: v };
    return own;
  }
  async checkOutput(text: string): Promise<ModerationVerdict> {
    const own = ownLayerVerdict(text, "output", []);
    const v = await this.vendor.classify(text);
    // ANY vendor flag blocks a reply (self-harm or sexual content in a reply
    // is harm, not a child asking for help).
    if (v) return { ok: false, category: "harm" };
    // our layer's distress phrases in a reply (e.g. "talk to a trusted adult")
    // are not a reason to block
    if (!own.ok && own.category !== "distress") return own;
    return { ok: true };
  }
}
