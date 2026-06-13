/**
 * Main-thread wrapper around the App Lab Web Worker.
 *
 * Spawns the worker, routes RPC messages from kid code to the right
 * runtime handlers (speak, askConcyText, generateSticker, …), and surfaces
 * stage events (say, setBackground, showAnswerButtons-with-tap-result) up
 * to whatever React component is hosting the stage.
 *
 * Why a Worker (not just `eval` on the main thread):
 *   - Isolation: kid code can't accidentally touch ClassLab's DOM, store,
 *     localStorage, fetch, or other tab state. Even if generated JS is buggy,
 *     it can't bring the editor down.
 *   - Cancellation: `worker.terminate()` cleanly kills a runaway program.
 *   - Same engine Scratch / Khan Academy / Code.org use for sandboxed code.
 *
 * The `eval` happens inside the Worker (`new Function(code)`) over JS that
 * Blockly itself generated from kid blocks. Kids cannot type raw JS — each
 * block emits a known-shape snippet from our code generators in `blocks.ts`.
 */

import { apiAiChat, apiGenerateImage } from "@/lib/api";
import * as voice from "@/lib/voice";
import { useStore } from "@/store";
// Vite resolves "?worker" to a Worker constructor wrapping the module.
// eslint-disable-next-line import/no-unresolved
import RuntimeWorker from "./worker-runtime?worker";

export type StageHandlers = {
  /** Show a speech bubble above the character with `text` for `duration` seconds. Resolves when bubble disappears. */
  say(text: string, duration: number): Promise<void>;
  /** Show the named character (e.g. "MY_PET") on stage. */
  showCharacter(which: string): Promise<void>;
  /** Hide the current character. */
  hideCharacter(): Promise<void>;
  /** Set the stage background — color name, hex, or image URL. */
  setBackground(value: string): Promise<void>;
  /** Render 3 answer buttons for the given math problem. Resolves true iff kid taps the correct one. */
  showAnswerButtons(problem: { question: string; options: string[]; correctIndex: number }): Promise<boolean>;
  /** Increment the score badge (called by worker on each correct answer detected). */
  bumpScore(): void;
  /** Reset the score badge to zero at run start. */
  resetScore(): void;
  /** Fire the win celebration: confetti + fanfare + bg + speech. Resolves after the celebration plays. */
  celebrate(bgUrl: string, message?: string): Promise<void>;
  /** Grid-stage primitive (MazeStage). Move the robot one tile in the given
   *  cardinal direction. Stages that don't implement movement no-op safely. */
  move?(direction: "up" | "down" | "left" | "right"): Promise<void>;
  /** Grid-stage sensor — true if the next tile in the direction is in-
   *  bounds and not a wall. Used by Decisions blocks. */
  pathClear?(direction: "up" | "down" | "left" | "right"): Promise<boolean>;
  /** Grid-stage query — true once the win condition is met (robot on the
   *  target with every collectible grabbed, and not crashed). When a move
   *  lands in a solved state the worker HALTS the program immediately, so a
   *  loop that keeps iterating after the goal is reached (e.g. a guarded
   *  `repeat 20 → if path clear …`) doesn't grind on past the win. */
  isSolved?(): boolean;
  /** WorkshopStage primitive. Attach a part to a named rocket slot. The
   *  worker has already attempted AI image gen; `imageUrl` is the result
   *  (empty if AI failed or wasn't tried — the stage falls back to a
   *  slot-default emoji so the kid always sees their part land).
   *  `error` is set when AI failed so the stage can show a notice
   *  instead of pretending the emoji is the kid's AI output. */
  paintPart?(slot: string, imageUrl: string, prompt: string, error?: string): Promise<void>;
  /** Optional sibling of paintPart. Worker calls this BEFORE the AI request
   *  fires so the stage can show a "Painting…" spinner in that slot. The
   *  worker then calls paintPart() once the URL is ready (or after the
   *  fallback path picks an emoji). */
  paintPartStart?(slot: string, prompt: string): Promise<void>;
};

export type EcosystemHandlers = {
  /** Resolve an Asset folder filename to its public URL. Returns "" if not found. */
  useAsset(filename: string): Promise<string>;
  /** Fire the current task's mark-done flow. */
  markTaskDone(): Promise<void>;
};

export type RunOpts = {
  stage: StageHandlers;
  ecosystem: EcosystemHandlers;
  /** Called on every status change so the UI can flip Run ↔ Stop. */
  onStatus?(s: "running" | "done" | "error", err?: string): void;
};

/** A single run session. Call `stop()` to abort + free the Worker. */
export class AppLabRun {
  private worker: Worker | null;
  private onStatus?: RunOpts["onStatus"];
  // Fires if the worker never sends a single message back — see below.
  private watchdog: ReturnType<typeof setTimeout> | null = null;
  // In-flight paint generations. The kid's program emits one sequential
  // `await rt.paintPart(...)` per paint block — naively this means 3 paints
  // run one after another (~15-30s total). To parallelize, the paintPart
  // RPC kicks off the AI gen and pushes a tracking promise here, then
  // replies to the runtime IMMEDIATELY — so the kid's program proceeds to
  // the next paint block in microseconds and all 3 generations are
  // in-flight at once. The `done` handler awaits them all before signalling
  // task completion so getResult() doesn't see a half-painted rocket.
  private pendingPaints: Promise<void>[] = [];

  constructor(generatedCode: string, opts: RunOpts) {
    this.worker = new RuntimeWorker();
    this.onStatus = opts.onStatus;

    const worker = this.worker;
    const { stage, ecosystem } = opts;

    // A Worker that fails to LOAD (bad bundle, transform error, stale dev
    // cache, unsupported in the browser) fires an `error` event — NOT a
    // `message`. Without this listener that failure was completely silent:
    // the UI flipped to "running" (below) and hung there forever because no
    // `done` ever arrived. Surface it as a real error instead.
    worker.addEventListener("error", (ev: ErrorEvent) => {
      if (this.watchdog) { clearTimeout(this.watchdog); this.watchdog = null; }
      this.onStatus?.(
        "error",
        `Program runtime failed to load${ev.message ? `: ${ev.message}` : ""}. ` +
          `Restart the dev server and hard-refresh (Cmd+Shift+R).`,
      );
      try { worker.terminate(); } catch { /* already gone */ }
      this.worker = null;
    });
    worker.addEventListener("messageerror", () => {
      this.onStatus?.("error", "Program runtime sent an unreadable message.");
    });

    // Watchdog: even if the worker LOADS but never executes the program
    // (e.g. it never reaches the kid's first `rt.move`), no message ever
    // comes back and we'd hang on "running". If we haven't heard a single
    // peep from the worker within 8s, treat it as a dead runtime and say so.
    // Any inbound message (the first RPC fires almost immediately on a
    // healthy run) clears this, so long AI calls never trip it.
    this.watchdog = setTimeout(() => {
      if (!this.worker) return;
      this.onStatus?.(
        "error",
        "The program didn't start running. This is usually a stale dev build — " +
          "stop the dev server, clear node_modules/.vite, restart, and hard-refresh. " +
          "(Check the browser console for a worker error.)",
      );
      try { worker.terminate(); } catch { /* already gone */ }
      this.worker = null;
    }, 8000);

    worker.addEventListener("message", async (e: MessageEvent) => {
      if (this.watchdog) { clearTimeout(this.watchdog); this.watchdog = null; }
      const msg = e.data;
      if (!msg || typeof msg !== "object") return;
      // Status / terminal events first
      if (msg.type === "done") {
        // Wait for any in-flight paint generations BEFORE telling the panel
        // the run is done — otherwise getResult() grades a rocket that's
        // still painting and reports "lose". Settled (not all) so a single
        // failed paint doesn't block the others.
        if (this.pendingPaints.length > 0) {
          await Promise.allSettled(this.pendingPaints);
          this.pendingPaints = [];
        }
        this.onStatus?.("done");
        worker.terminate();
        this.worker = null;
        return;
      }
      if (msg.type === "error") {
        this.onStatus?.("error", String(msg.message));
        worker.terminate();
        this.worker = null;
        return;
      }
      // RPC dispatch — each branch handles ONE block type and replies with
      // the request id so the Worker's awaiting promise resolves.
      const id = msg.id as number;
      const reply = (result?: unknown) => worker.postMessage({ type: "rpc-reply", id, result });
      const fail = (error: string) => worker.postMessage({ type: "rpc-reply", id, error });
      try {
        switch (msg.type) {
          case "say":
            await stage.say(String(msg.text ?? ""), Number(msg.durationSec ?? 2));
            return reply();
          case "showCharacter":
            await stage.showCharacter(String(msg.which ?? "MY_PET"));
            return reply();
          case "hideCharacter":
            await stage.hideCharacter();
            return reply();
          case "setBackground":
            await stage.setBackground(String(msg.url ?? "white"));
            return reply();
          case "speak":
            await voice.speak(String(msg.text ?? ""));
            return reply();
          case "askConcyText": {
            const prompt = String(msg.prompt ?? "say hi to the kid in one short sentence");
            const r = await apiAiChat({
              messages: [{ role: "user", content: prompt }],
              context: { extra: "Reply in ONE short sentence suitable for a 7-year-old. No emoji, no markdown." },
            });
            return reply(r.reply.trim());
          }
          case "askMathProblem": {
            const level = String(msg.level ?? "easy");
            const result = await fetchMathProblem(level);
            return reply(result);
          }
          case "generateSticker": {
            const prompt = String(msg.prompt ?? "a friendly icon");
            const r = await apiGenerateImage({
              prompt: `${prompt}. Bright, simple cartoon style, transparent background, kid-friendly.`,
              projectId: "applab-runtime",
              filename: `sticker-${Date.now()}.png`,
              aspectRatio: "1:1",
            });
            return reply(r.asset.public_url);
          }
          case "showAnswerButtons":
            try {
              // Auto-speak the question before rendering the answer bubbles.
              // Pedagogical default: Grade 1-3 pre-readers always hear the
              // problem out loud — no extra `speak` block to wire. We don't
              // await here in parallel because we WANT speech to start first
              // (so they hear "What is two plus three?" before tapping).
              const q = msg.problem?.question;
              if (typeof q === "string" && q.length > 0) {
                // Fire-and-forget the speak so the buttons appear immediately;
                // the kid can read them while Concy speaks. Awaiting would
                // block ~3s of silent UI.
                voice.cancel();
                voice.speak(q).catch(() => {});
              }
              const correct = await stage.showAnswerButtons(msg.problem);
              if (correct) stage.bumpScore();
              return reply(correct);
            } catch (e) {
              return fail((e as Error).message);
            }
          case "winPrize": {
            // Macro: if score >= target → generate AI prize → set bg →
            // celebrate → halt. Halt is signalled with the magic 'STOP'
            // sentinel the runtime already understands.
            const score = Number(msg.score ?? 0);
            const target = Number(msg.target ?? 5);
            const prompt = String(msg.prompt ?? "a golden trophy");
            if (score < target) {
              return reply(); // condition not met, just continue
            }
            try {
              const r = await apiGenerateImage({
                prompt: `${prompt}. Bright, simple cartoon style, transparent background, kid-friendly, celebratory.`,
                projectId: "applab-runtime",
                filename: `prize-${Date.now()}.png`,
                aspectRatio: "1:1",
              });
              await stage.celebrate(r.asset.public_url, "YOU WIN!");
              // Tell the worker to halt cleanly — same path as user-pressed Stop.
              worker.postMessage({ type: "stop" });
              return; // do NOT reply — the worker will tear down
            } catch (e) {
              return fail((e as Error).message);
            }
          }
          case "move": {
            // Maze / grid stages — direction is "up" | "down" | "left" | "right".
            // Stages that don't support movement silently no-op so a stray
            // movement block in a sprite project doesn't crash.
            if (typeof stage.move === "function") {
              await stage.move(String(msg.direction ?? "up") as "up" | "down" | "left" | "right");
            }
            // Halt the instant the maze is solved so a loop that over-iterates
            // (a guarded `repeat 20 → if path clear …`, or just too high a
            // count) doesn't keep stepping after the robot already won.
            if (stage.isSolved?.()) {
              worker.postMessage({ type: "stop" });
              return; // don't reply — the worker tears down on STOP
            }
            return reply();
          }
          case "pathClear": {
            // Maze sensor — replies with a boolean. Stages without the
            // sensor return true so any stray `if path-clear` block in a
            // non-maze project at least runs the THEN branch (better than
            // throwing).
            const dir = String(msg.direction ?? "up") as "up" | "down" | "left" | "right";
            const clear = typeof stage.pathClear === "function"
              ? await stage.pathClear(dir)
              : true;
            return reply(clear);
          }
          case "paintPart": {
            // Workshop primitive — generate an AI sticker for the kid's
            // prompt, then attach it to the named rocket slot.
            //
            // Parallel dispatch: we kick off the AI gen but DON'T await it
            // here. The promise is tracked in this.pendingPaints; the
            // runtime's `await rt.paintPart(...)` resolves immediately so
            // the kid's program proceeds to the next paint block. By the
            // time the program finishes, all 3 generations are racing in
            // parallel — total wall time ≈ slowest single paint, not the
            // sum. The `done` handler at the top awaits the tracker before
            // signalling the task is graded.
            const slot = String(msg.slot ?? "decal");
            const prompt = String(msg.prompt ?? "a colorful sticker");

            // Loading state fires synchronously (before AI) so the kid
            // sees three "Painting…" slots light up at once, not one at a
            // time. paintPartStart returns a quick local-state set, no
            // network — safe to await before the dispatch.
            if (typeof stage.paintPartStart === "function") {
              await stage.paintPartStart(slot, prompt);
            }

            const { spendCredits, refundCredits } = useStore.getState();
            const hasCredit = spendCredits("image-basic", `🎨 paint ${slot}`);

            const paintWork: Promise<void> = (async () => {
              let url = "";
              let errorMsg = "";
              if (hasCredit) {
                try {
                  // Template wrapper: gives the AI strong guidance on style
                  // + composition so the kid's short words reliably become a
                  // clean sticker. The kid's text drops into {{prompt}}; the
                  // slot drives WHAT shape to draw.
                  //   • "rocket"  → the WHOLE rocket (nose + body + fins as
                  //     one upright ship), themed around the kid's words.
                  //   • part slots → a single part shaped accordingly
                  //     (kept for future multi-part projects).
                  const STYLE =
                    `Centered subject, transparent background, kid-friendly, ` +
                    `bright saturated colors, thick playful outline, no text, no watermark.`;
                  const SYSTEM = (slotKind: string, kidPrompt: string) =>
                    slotKind === "rocket"
                      ? `A cute cartoon sticker of one whole rocket ship, themed around: ${kidPrompt}. ` +
                        `Draw the ENTIRE rocket standing upright — pointed nose cone on top, ` +
                        `a rounded body in the middle, and fins at the bottom — all as a single rocket. ${STYLE}`
                      : `A cute cartoon sticker of: ${kidPrompt}. Shape the sticker like a rocket ${slotKind}. ${STYLE}`;
                  const r = await apiGenerateImage({
                    prompt: SYSTEM(slot, prompt),
                    projectId: "applab-runtime",
                    filename: `rocket-${slot}-${Date.now()}.png`,
                    aspectRatio: "1:1",
                  });
                  url = r.asset.public_url;
                } catch (e: any) {
                  // Surface loudly in console for diagnosing prod config
                  // issues (FAL_KEY missing, table not found, FAL reject).
                  // The visible banner inside the stage shows the same to
                  // the user.
                  console.error(`[paint-rocket] AI gen failed for slot=${slot}:`, e);
                  errorMsg = String(e?.message ?? "AI couldn't paint that — try again");
                  refundCredits("image-basic", `🎨 paint ${slot} (failed)`);
                }
              } else {
                errorMsg = "Out of credits — refresh in the 💎 menu";
              }
              if (typeof stage.paintPart === "function") {
                await (stage.paintPart as unknown as (
                  slot: string,
                  imageUrl: string,
                  prompt: string,
                  error?: string,
                ) => Promise<void>)(slot, url, prompt, errorMsg || undefined);
              }
            })();

            this.pendingPaints.push(paintWork);
            // Reply IMMEDIATELY so the kid's program continues — paintWork
            // resolves in the background and is awaited by `done`.
            return reply();
          }
          case "paintRocket": {
            // The rocket-paint step's ONE block. Three kid-typed phrases
            // (nose / body / fins) stitch into ONE prompt sentence → ONE AI
            // image request → ONE credit → fills the single "rocket" slot.
            //
            // Crucially: ONE spendCredits + ONE apiGenerateImage. The earlier
            // design used three separate paint blocks and so charged three
            // credits and drew three loose stickers — this collapses all of
            // it into a single rocket image and a single charge.
            const nose = String(msg.nose ?? "").trim();
            const body = String(msg.body ?? "").trim();
            const fins = String(msg.fins ?? "").trim();

            // Loading state fires synchronously so the "rocket" slot shows the
            // painting shimmer the instant Play is hit.
            if (typeof stage.paintPartStart === "function") {
              await stage.paintPartStart("rocket", `${nose}, ${body}, ${fins}`);
            }

            const { spendCredits, refundCredits } = useStore.getState();
            const hasCredit = spendCredits("image-basic", "🚀 paint rocket");

            const paintWork: Promise<void> = (async () => {
              let url = "";
              let errorMsg = "";
              if (hasCredit) {
                try {
                  // ONE combined prompt. The three phrases drop into a single
                  // sentence describing one upright rocket, so the AI returns
                  // a single coherent ship with all three features — not three
                  // disconnected stickers.
                  const STYLE =
                    `Centered, standing upright, transparent background, ` +
                    `kid-friendly, bright saturated colors, thick playful ` +
                    `outline, no text, no watermark.`;
                  const ROCKET_PROMPT =
                    `A cute cartoon sticker of ONE whole rocket ship, drawn as a ` +
                    `single rocket. The pointed nose cone on top looks like ${nose}. ` +
                    `The rounded body in the middle looks like ${body}. ` +
                    `The fins at the bottom look like ${fins}. ${STYLE}`;
                  const r = await apiGenerateImage({
                    prompt: ROCKET_PROMPT,
                    projectId: "applab-runtime",
                    filename: `rocket-${Date.now()}.png`,
                    aspectRatio: "1:1",
                  });
                  url = r.asset.public_url;
                } catch (e: any) {
                  console.error("[paint-rocket] AI gen failed:", e);
                  errorMsg = String(e?.message ?? "AI couldn't paint that — try again");
                  refundCredits("image-basic", "🚀 paint rocket (failed)");
                }
              } else {
                errorMsg = "Out of credits — refresh in the 💎 menu";
              }
              if (typeof stage.paintPart === "function") {
                await (stage.paintPart as unknown as (
                  slot: string,
                  imageUrl: string,
                  prompt: string,
                  error?: string,
                ) => Promise<void>)("rocket", url, `${nose} / ${body} / ${fins}`, errorMsg || undefined);
              }
            })();

            this.pendingPaints.push(paintWork);
            return reply();
          }
          case "useAsset": {
            const url = await ecosystem.useAsset(String(msg.filename ?? ""));
            return reply(url);
          }
          case "markTaskDone": {
            await ecosystem.markTaskDone();
            return reply();
          }
          default:
            return fail(`unknown rpc type: ${msg.type}`);
        }
      } catch (e) {
        fail((e as Error).message);
      }
    });

    worker.postMessage({ type: "run", code: generatedCode });
    this.onStatus?.("running");
  }

  /** Notify the Worker of a character-tap (Phase 2 wires this). */
  tap(spriteId: string): void {
    this.worker?.postMessage({ type: "tap", spriteId });
  }

  /** Abort + free the Worker. Safe to call multiple times. */
  stop(): void {
    if (this.watchdog) { clearTimeout(this.watchdog); this.watchdog = null; }
    if (!this.worker) return;
    this.worker.postMessage({ type: "stop" });
    // Give the worker a beat to clean up its pending promises, then terminate.
    setTimeout(() => {
      this.worker?.terminate();
      this.worker = null;
    }, 50);
  }
}

/**
 * Ask Concy for a math problem with 3 multiple-choice options.
 *
 * We use the existing AI chat endpoint with a strict-JSON system prompt +
 * client-side validation + 1 retry. LLMs occasionally produce malformed JSON
 * so we always wrap in a safe parser; if both attempts fail we synthesize a
 * deterministic fallback so the game never stalls.
 */
async function fetchMathProblem(level: string): Promise<{
  question: string;
  options: string[];
  correctIndex: number;
}> {
  const sysHint = mathLevelSysHint(level);
  const prompt =
    `Generate ONE math problem for a child. ${sysHint}\n` +
    `Reply with ONLY this JSON shape (no prose, no markdown):\n` +
    `{"question": "What is 2 + 3?", "options": ["4","5","6"], "correctIndex": 1}\n` +
    `Pick three plausible answers; one must be correct; correctIndex is 0,1, or 2.`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await apiAiChat({ messages: [{ role: "user", content: prompt }] });
      const parsed = safeParseProblem(r.reply);
      if (parsed) return parsed;
    } catch {
      // network error — fall through to next attempt
    }
  }
  return synthesizeFallbackProblem(level);
}

function mathLevelSysHint(level: string): string {
  switch (level) {
    case "medium": return "Use single-digit + double-digit addition, subtraction within 20, or even/odd questions.";
    case "hard":   return "Use addition or subtraction within 100, comparisons, or multiplication tables up to 5.";
    default:       return "Use single-digit addition or subtraction (numbers 1 to 10).";
  }
}

function safeParseProblem(raw: string): { question: string; options: string[]; correctIndex: number } | null {
  // LLMs sometimes wrap JSON in ```json fences. Strip them.
  const cleaned = raw.replace(/```(?:json)?/g, "").replace(/```/g, "").trim();
  try {
    const obj = JSON.parse(cleaned);
    if (
      obj && typeof obj.question === "string" &&
      Array.isArray(obj.options) && obj.options.length === 3 &&
      obj.options.every((o: unknown) => typeof o === "string") &&
      Number.isInteger(obj.correctIndex) &&
      obj.correctIndex >= 0 && obj.correctIndex <= 2
    ) {
      return obj;
    }
  } catch {
    // fall through
  }
  return null;
}

function synthesizeFallbackProblem(level: string): { question: string; options: string[]; correctIndex: number } {
  // Always-available fallback — Math.random isn't available in some plan-mode
  // contexts but is fine here in a Worker / browser.
  const max = level === "hard" ? 50 : level === "medium" ? 20 : 9;
  const a = 1 + Math.floor(Math.random() * max);
  const b = 1 + Math.floor(Math.random() * max);
  const op = level === "hard" && Math.random() < 0.3 ? "−" : "+";
  const correct = op === "+" ? a + b : Math.abs(a - b);
  const wrong1 = correct + 1;
  const wrong2 = Math.max(0, correct - 1);
  const opts = shuffle([String(correct), String(wrong1), String(wrong2)]);
  return {
    question: `What is ${a} ${op} ${b}?`,
    options: opts,
    correctIndex: opts.indexOf(String(correct)),
  };
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
