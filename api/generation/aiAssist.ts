// Claude-Haiku-backed AI assists for: image-prompt expansion, code generation, error explanation, chatbot.
import Anthropic from "@anthropic-ai/sdk";

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5";

function client(): Anthropic {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");
  return new Anthropic({ apiKey: key });
}

export type Modality = "image" | "video";

/**
 * Expand a short student description into a rich image prompt.
 */
export async function expandImagePrompt(opts: {
  shortDesc: string;
  modality: Modality;
  styleHint?: string;
}): Promise<{ prompt: string; costCents: number }> {
  const c = client();
  const system =
    opts.modality === "image"
      ? "You expand short student image-generation descriptions into rich, vivid prompts. Output ONLY the expanded prompt — no preamble, no explanation. Include subject, style cues, lighting, composition, mood, camera angle. Keep under 60 words. The student is in grades 9-12."
      : "You expand short student video-generation descriptions into rich prompts. Output ONLY the expanded prompt — no preamble. Include subject motion, camera movement, lighting, mood, style. Keep under 60 words.";

  const user =
    opts.styleHint
      ? `Description: ${opts.shortDesc}\nStyle preference: ${opts.styleHint}`
      : `Description: ${opts.shortDesc}`;

  const resp = await c.messages.create({
    model: MODEL,
    max_tokens: 250,
    system,
    messages: [{ role: "user", content: user }],
  });
  const text = resp.content
    .filter((b: any) => b.type === "text")
    .map((b: any) => b.text)
    .join("")
    .trim();
  return { prompt: text, costCents: 1 };
}

/**
 * Generate code in a specific language from a short natural-language description.
 */
export async function generateCode(opts: {
  language: "python" | "javascript" | "html" | "p5js";
  description: string;
  existingCode?: string;
  contextFiles?: { name: string; mime: string; widthPx?: number; heightPx?: number }[];
}): Promise<{ code: string; explanation: string; costCents: number }> {
  const c = client();
  const langLabel = {
    python: "Python (Pyodide-compatible — use Pillow for images, write outputs to current directory)",
    javascript: "JavaScript (runs in a Web Worker, no DOM)",
    html: "HTML/CSS (renders in an iframe)",
    p5js: "p5.js (canvas drawing)",
  }[opts.language];

  const filesContext = opts.contextFiles?.length
    ? "\n\nAvailable files in the working dir:\n" +
      opts.contextFiles
        .map((f) => `- ${f.name} (${f.mime}${f.widthPx ? `, ${f.widthPx}×${f.heightPx}` : ""})`)
        .join("\n")
    : "";

  const existing = opts.existingCode?.trim()
    ? `\n\nExisting code (modify or extend):\n\`\`\`\n${opts.existingCode}\n\`\`\``
    : "";

  const system = `You write short, correct ${langLabel} code for students in grades 9-12. Output a JSON object with exactly two keys: "code" (the runnable code, no markdown fences) and "explanation" (one sentence in plain English). Keep code under 20 lines. Use clear variable names. Add 1-2 brief comments only where the code is non-obvious. Never include preamble in "code".`;

  const user = `${opts.description}${filesContext}${existing}`;

  const resp = await c.messages.create({
    model: MODEL,
    max_tokens: 800,
    system,
    messages: [{ role: "user", content: user }],
  });
  const text = resp.content
    .filter((b: any) => b.type === "text")
    .map((b: any) => b.text)
    .join("")
    .trim();

  // Try to parse JSON; if that fails, fall back to treating the whole response as code.
  let code = text;
  let explanation = "";
  try {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) {
      const parsed = JSON.parse(m[0]);
      code = String(parsed.code ?? text);
      explanation = String(parsed.explanation ?? "");
    }
  } catch {
    // Leave defaults
  }
  return { code, explanation, costCents: 2 };
}

/**
 * Translate a Python/JavaScript traceback into a kid-friendly explanation.
 */
export async function explainError(opts: {
  language: string;
  code: string;
  traceback: string;
}): Promise<{ explanation: string; suggestedFix?: string; costCents: number }> {
  const c = client();
  const system = `You explain code errors to grade 9-12 students in plain English. Output JSON with keys "explanation" (2-3 sentences, no jargon dump) and "suggestedFix" (one concrete suggestion, can be empty string). Never blame the student.`;
  const user = `Language: ${opts.language}\n\nCode:\n\`\`\`\n${opts.code.slice(0, 4000)}\n\`\`\`\n\nError:\n\`\`\`\n${opts.traceback.slice(0, 2000)}\n\`\`\``;
  const resp = await c.messages.create({
    model: MODEL,
    max_tokens: 400,
    system,
    messages: [{ role: "user", content: user }],
  });
  const text = resp.content
    .filter((b: any) => b.type === "text")
    .map((b: any) => b.text)
    .join("")
    .trim();
  let explanation = text;
  let suggestedFix = "";
  try {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) {
      const parsed = JSON.parse(m[0]);
      explanation = String(parsed.explanation ?? text);
      suggestedFix = String(parsed.suggestedFix ?? "");
    }
  } catch {
    /* keep raw */
  }
  return { explanation, suggestedFix, costCents: 1 };
}

/**
 * Context-aware student chatbot.
 */
export async function chat(opts: {
  messages: { role: "user" | "assistant"; content: string }[];
  context?: {
    projectTitle?: string;
    currentTaskTitle?: string;
    currentCode?: string;
    recentError?: string;
  };
}): Promise<{ reply: string; costCents: number }> {
  const c = client();
  const ctx = opts.context ?? {};
  const ctxLines: string[] = [];
  if (ctx.projectTitle) ctxLines.push(`Project: ${ctx.projectTitle}`);
  if (ctx.currentTaskTitle) ctxLines.push(`Current task: ${ctx.currentTaskTitle}`);
  if (ctx.currentCode) ctxLines.push(`Current code (truncated):\n${ctx.currentCode.slice(0, 1200)}`);
  if (ctx.recentError) ctxLines.push(`Recent error:\n${ctx.recentError.slice(0, 800)}`);

  const system = `You are an always-available coding mentor inside a class-lab platform for students in grades 9-12. Be concise, warm, never preachy. When the student asks "how do I X" prefer to teach the approach over writing the full code. When they ask "what does this error mean", explain in plain English. When they're stuck, suggest the next concrete step. Never write more than 20 lines of code in one reply.${ctxLines.length ? "\n\nContext:\n" + ctxLines.join("\n") : ""}`;

  const resp = await c.messages.create({
    model: MODEL,
    max_tokens: 600,
    system,
    messages: opts.messages.slice(-12), // limit history
  });
  const reply = resp.content
    .filter((b: any) => b.type === "text")
    .map((b: any) => b.text)
    .join("")
    .trim();
  return { reply, costCents: 1 };
}
