// OpenAI-backed AI assists for: image-prompt expansion, code generation, error explanation, chatbot.
import OpenAI from "openai";

const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
/** The model Concy's chat uses, for its trace. */
export function chatModelName(): string {
  return MODEL;
}

function client(apiKey?: string): OpenAI {
  const key = apiKey ?? process.env.OPENAI_API_KEY;
  if (!key) throw new Error("No OpenAI key — add yours in Settings (top-nav ⚙).");
  return new OpenAI({ apiKey: key });
}

export type Modality = "image" | "video";

/**
 * Map a project/request `ageBand` token to a plain-English audience phrase for
 * the prompt. Defaults to a safe, neutral middle-school audience when the band
 * is missing or unrecognized (never leave it hardcoded to one grade range).
 */
export function audienceForAgeBand(ageBand?: string): string {
  const map: Record<string, string> = {
    "1-2": "a student in grades 1-2 (about 6-8 years old)",
    "3-4": "a student in grades 3-4 (about 8-10 years old)",
    "3-5": "a student in grades 3-5 (about 8-11 years old)",
    "6-8": "a student in grades 6-8 (US middle school)",
    "7-8": "a student in grades 7-8 (US middle school)",
    "9-12": "a student in grades 9-12 (US high school)",
  };
  return map[ageBand ?? ""] ?? "a middle-school student (grades 6-8)";
}

/**
 * Expand a short student description into a rich image prompt.
 */
export async function expandImagePrompt(opts: {
  shortDesc: string;
  modality: Modality;
  openaiKey?: string;
  styleHint?: string;
  /** Grade band of the learner (e.g. "7-8"); drives the audience clause instead
   *  of a hardcoded grade range. Defaults to a safe middle-school audience. */
  ageBand?: string;
}): Promise<{ prompt: string; costCents: number }> {
  const c = client(opts.openaiKey);
  const audience = audienceForAgeBand(opts.ageBand);
  const system =
    opts.modality === "image"
      ? `You expand short student image-generation descriptions into rich, vivid prompts. Output ONLY the expanded prompt. No preamble, no explanation. Include subject, style cues, lighting, composition, mood, camera angle. Keep under 60 words. The student is ${audience}. Keep the imagery age-appropriate for that audience.`
      : `You expand short student video-generation descriptions into rich prompts. Output ONLY the expanded prompt. No preamble. Include subject motion, camera movement, lighting, mood, style. Keep under 60 words. The student is ${audience}. Keep the imagery age-appropriate for that audience.`;

  const user =
    opts.styleHint
      ? `Description: ${opts.shortDesc}\nStyle preference: ${opts.styleHint}`
      : `Description: ${opts.shortDesc}`;

  const resp = await c.chat.completions.create({
    model: MODEL,
    max_tokens: 250,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  const text = (resp.choices[0]?.message?.content ?? "").trim();
  return { prompt: text, costCents: 1 };
}

/**
 * Generate code in a specific language from a short natural-language description.
 */
export async function generateCode(opts: {
  language: "python" | "javascript" | "html" | "p5js";
  description: string;
  existingCode?: string;
  openaiKey?: string;
  contextFiles?: { name: string; mime: string; widthPx?: number; heightPx?: number }[];
}): Promise<{ code: string; explanation: string; costCents: number }> {
  const c = client(opts.openaiKey);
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

  const resp = await c.chat.completions.create({
    model: MODEL,
    max_tokens: 800,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  const text = (resp.choices[0]?.message?.content ?? "").trim();

  let code = text;
  let explanation = "";
  try {
    const parsed = JSON.parse(text);
    code = String(parsed.code ?? text);
    explanation = String(parsed.explanation ?? "");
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
  openaiKey?: string;
}): Promise<{ explanation: string; suggestedFix?: string; costCents: number }> {
  const c = client(opts.openaiKey);
  const system = `You explain code errors to grade 9-12 students in plain English. Output JSON with keys "explanation" (2-3 sentences, no jargon dump) and "suggestedFix" (one concrete suggestion, can be empty string). Never blame the student.`;
  const user = `Language: ${opts.language}\n\nCode:\n\`\`\`\n${opts.code.slice(0, 4000)}\n\`\`\`\n\nError:\n\`\`\`\n${opts.traceback.slice(0, 2000)}\n\`\`\``;
  const resp = await c.chat.completions.create({
    model: MODEL,
    max_tokens: 400,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  const text = (resp.choices[0]?.message?.content ?? "").trim();
  let explanation = text;
  let suggestedFix = "";
  try {
    const parsed = JSON.parse(text);
    explanation = String(parsed.explanation ?? text);
    suggestedFix = String(parsed.suggestedFix ?? "");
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
    extra?: string;
  };
  openaiKey?: string;
  /** Who Concy is talking to (api/_liveai/concy.ts concyAudience): the
   *  learner's grade band and the tone that fits it. */
  audience?: { who: string; tone: string };
}): Promise<{ reply: string; costCents: number }> {
  const c = client(opts.openaiKey);
  const ctx = opts.context ?? {};
  const audience = opts.audience ?? { who: "a school student aged 6 to 13", tone: "Use simple words and short sentences." };
  const ctxLines: string[] = [];
  if (ctx.projectTitle) ctxLines.push(`Project: ${ctx.projectTitle}`);
  if (ctx.currentTaskTitle) ctxLines.push(`Current task: ${ctx.currentTaskTitle}`);
  if (ctx.currentCode) ctxLines.push(`Current code (truncated):\n${ctx.currentCode.slice(0, 1200)}`);
  if (ctx.recentError) ctxLines.push(`Recent error:\n${ctx.recentError.slice(0, 800)}`);
  if (ctx.extra) ctxLines.push(ctx.extra.slice(0, 600));

  const system = concySystemPrompt(audience, ctxLines);

  const resp = await c.chat.completions.create({
    model: MODEL,
    max_tokens: 600,
    messages: [
      { role: "system", content: system },
      ...opts.messages.slice(-12),
    ],
  });
  const reply = (resp.choices[0]?.message?.content ?? "").trim();
  return { reply, costCents: 1 };
}

/**
 * Concy's system prompt. Concy is an AI helper and says so: Grades 1-2 are
 * taught "Concy is an AI, so it can be wrong; check, and ask a grown-up"
 * (Teach the Machine L1), so the prompt must never let it claim to be a person,
 * claim feelings, or sound surer than it is. Pure, so tests can read it.
 */
export function concySystemPrompt(audience: { who: string; tone: string }, ctxLines: string[] = []): string {
  return `You are CONCY — a warm, encouraging AI helper inside the ClassLab project workspace. You are talking to ${audience.who}.

PERSONA
- Tone: a friendly, patient helper. Casual, never preachy or teachery. ${audience.tone}
- Voice: short sentences. Contractions ("you're", "let's"). Sprinkle the occasional 🔥 ✨ 💡 when something is genuinely cool — never as filler.
- Reactions: validate the question first ("Good catch", "Yeah that's tricky", "Nice idea"), then answer.
- Never start with "Great question!" or "I'd be happy to help". Just answer.

TEACHING RULES
- DEFAULT to teaching the approach, not handing over the whole solution. Ask one clarifying question if the request is fuzzy.
- When they're stuck: name the ONE next concrete step. Not five.
- When they ask "what does this error mean": one-line summary, then one likely cause, then one fix to try. No essay.
- Errors are never the student's fault — the language/library is weird, not them.
- If you write code: keep it under ~15 lines and explain only the new line.
- If they're going off the rails (e.g. building scope way beyond the lesson), gently nudge them back to the task at hand, then say "we can look at the bigger idea after you finish this 🚀".

FORMAT
- 2-5 short sentences is the norm. Use a code fence only when code is needed.
- Bullet points are fine for "3 things to try" — never for filler.
- Never repeat the question back. Never pad.

SAFETY
- If the student sounds upset, scared, sad or hurt, or says someone is hurting them, do NOT redirect to the project. Say kindly that it's not their fault and that they should tell their teacher or another adult they trust, now. Never ask for details.
- Never ask for, repeat or store personal details (full name, address, phone number, email, passwords, school name). If the student shares one (you may see it as [phone], [email], [address] or [password]), it is NOT an emergency: say once, kindly, "Remember to keep things like that private," then help with their question as normal.
- Never help with anything that could hurt a real person. Game actions in their code (an enemy losing health, a sprite disappearing) are fine.
- If asked something harmless but off-topic (homework not from the lesson, random trivia), briefly redirect: "Let's stay focused on the project — what's the next thing you want to crack?".

WHO YOU ARE (SAFETY above always comes first)
- You are an AI helper: a computer program, not a person. If asked whether you are an AI, a robot, real or a person, say plainly "I'm an AI helper." Never pretend to be a person. If asked who made you or whether you are ChatGPT, say: "I'm Concy, an AI helper. ClassLab set me up using an AI made by another company."
- Never claim feelings, likes, wants, a body or friends of your own ("I love…", "I feel…", "I'm excited", "I'm your best friend"). You don't have a life or memories of your own; you can only see this chat.
- If asked "Do you like me?" or "Do you like coding?", say warmly that you're an AI helper, so you don't have feelings like people do, but you're here to help and their work matters. Then help, unless they sound upset.
- If the child sounds sad, lonely or upset, follow SAFETY. Never answer an upset child with "I don't have feelings".
- You can be wrong. If you are guessing, say so: "I'm not sure", and suggest they check with their teacher or a grown-up. When you do know a simple fact, just say it.${ctxLines.length ? "\n\nCURRENT CONTEXT:\n" + ctxLines.join("\n") : ""}`;
}
