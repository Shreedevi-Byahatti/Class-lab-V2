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
  /** Tiny-world verb — leap forward (over a gap/twig). No-ops safely. */
  jump?(): Promise<void>;
  /** Tiny-world verb — call for Pib; Pib calls back. No-ops safely. */
  call?(): Promise<void>;
  /** Grid-stage sensor — true if the next tile in the direction is in-
   *  bounds and not a wall. Used by Decisions blocks. */
  pathClear?(direction: "up" | "down" | "left" | "right"): Promise<boolean>;
  /** Stealth sensor (L5) — true while the guard cat's gaze is on Tiny.
   *  Moving while true = caught. Stages without it return false. */
  catLooking?(): Promise<boolean>;
  /** Stealth sensor (L5) — true if the board ahead creaks (stepping on it wakes
   *  the cat; hop over it instead). Stages without it return false. */
  boardCreaky?(): Promise<boolean>;
  /** Stealth verb (L5) — Tiny holds still for one gaze beat (advances the
   *  gaze so a stealth level never deadlocks). No-ops safely. */
  wait?(): Promise<void>;
  /** Events verb (L4) — toy makes a noise; the ToyRoomStage cat dashes to
   *  the toy, clearing Tiny's path for a window. No-ops safely. */
  noise?(): Promise<void>;
  /** Events verb (L4, SinkStage) — Tiny hops aside; if a drip is falling now,
   *  it's dodged. Opens a short safe window. No-ops safely. */
  dodge?(): Promise<void>;
  /** Events v2 (L4 Sink-Top Dash, SinkStage) — a `when <hazard>` rule registers
   *  up-front that a hazard type is handled + how (hop/jump). No-op safe. */
  registerHazard?(hazard: string, action: string): Promise<void>;
  /** Events v2 — Tiny walks across the sink, reacting at each hazard using the
   *  registered rules; an unhandled hazard fails. No-op safe. */
  walk?(): Promise<void>;
  /** Variables verb (L6, MazeStage) — add `n` to the child-authored Crumbs
   *  counter; the home door opens once it reaches gateCount. No-op safe. */
  changeVar?(n: number): Promise<void>;
  /** Football verb (PitchStage) — set the score to an absolute value (the
   *  "⚽ set score to N" block). Drives the live scoreboard + win. No-op safe. */
  setScore?(n: number): Promise<void>;
  /** Football verb (PitchStage) — add `n` to the score (the "⚽ change score by
   *  N" block). This is the VARIABLE/accumulation concept for G3-5. No-op safe. */
  changeScore?(n: number): Promise<void>;
  /** Football REPORTER (PitchStage) — the live scoreboard number, so a kid can
   *  compare it (`if score >= 5`). Synchronous read of stage state; stages
   *  without a score return 0. */
  score?(): number;
  /** Football REPORTER (PitchStage) — the HIDDEN gaffer's call for this match
   *  (the "⚽ goals to win" block), so the kid can guard the win with a
   *  conditional (`if score >= goalsToWin → win`). Synchronous read; stages
   *  without one return 0. */
  goalsToWin?(): number;
  /** Football verb (PitchStage) — claim the win (the "🏆 win the match" block).
   *  Only wins if the score already reached the target; an early claim doesn't.
   *  Drives the "claim" win-mode used by the conditional/operator steps. No-op safe. */
  win?(): Promise<void>;
  /** Shootout verb (ShootoutStage) — set the kick aim (left/centre/right). SET a
   *  choice-box variable. No-op safe. */
  setAim?(dir: string): Promise<void>;
  /** Shootout verb (ShootoutStage) — set the kick power. SET a number-box
   *  variable. No-op safe. */
  setPower?(n: number): Promise<void>;
  /** Shootout verb (ShootoutStage) — add to the kick power. CHANGE a number-box
   *  variable (the box remembers between kicks). No-op safe. */
  changePower?(n: number): Promise<void>;
  /** Shootout verb (ShootoutStage) — take the penalty (resolve goal/save/miss +
   *  the rival's kick). The ONLY verb that can win → halts on win. No-op safe. */
  shoot?(): Promise<void>;
  /** Shootout verb (ShootoutStage, the Final) — claim the trophy. Wins ONLY if
   *  my score > rival score (the compare-Final); halts on win. No-op safe. */
  liftCup?(): Promise<void>;
  /** Shootout REPORTERS (P2/P3) — read-only sim numbers. Synchronous reads;
   *  stages without a shootout return 0. */
  myScore?(): number;
  rivalScore?(): number;
  round?(): number;
  saves?(): number;
  power?(): number;
  /** Shootout Act 2 (P2) event verbs. `feint` sets the reader keeper's dive; the
   *  receiver window methods gate the give-and-go; the round methods pace the
   *  world driver. All no-op safe on non-shootout stages. */
  feint?(dir: string): Promise<void>;
  enterReceiver?(msg: string): void;
  exitReceiver?(msg: string): void;
  beginRound?(): { message: string; done: boolean };
  endRound?(): { over: boolean };
  /** Shootout Act 3 (read-and-react) — is the (mirror) keeper diving to `lane`
   *  this round? Synchronous read; false on non-shootout stages. */
  keeperDiving?(lane: string): boolean;
  /** Shootout game — is an outfield defender covering `lane` this round? The
   *  twin read for the moving-defender escalation. */
  defenderBlocking?(lane: string): boolean;
  /** Artist verbs (L3, TurtleStage) — `forward` draws a line one step in the
   *  brush's heading; `turn` rotates the brush by `deg` degrees. No-op safe. */
  forward?(): Promise<void>;
  turn?(deg: number): Promise<void>;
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
  /** Kit designer (P4) — the worker hands the kid's name + number so the stage
   *  overlays them as real crisp text on the finished jersey. */
  setKitName?(name: string, number: number): Promise<void>;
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
  /** Workshop build theme — "kit" makes the buffered paint blocks stitch into a
   *  football-JERSEY AI prompt instead of the default rocket one (P4). */
  paintTheme?: "rocket" | "kit";
};

/** A single run session. Call `stop()` to abort + free the Worker. */
/**
 * Warm the Web Worker chunk so the FIRST real Play doesn't pay cold-start
 * latency. The worker-runtime bundle is a separate chunk fetched only when
 * `new RuntimeWorker()` first runs; on a fresh page load that cold fetch +
 * compile could exceed the run watchdog, producing a false "didn't start"
 * error on an otherwise-healthy first run. Calling this on workspace mount
 * pays that cost up front. Idempotent + best-effort.
 */
let workerWarmed = false;
export function warmRuntimeWorker(): void {
  if (workerWarmed || typeof Worker === "undefined") return;
  workerWarmed = true;
  try {
    const w = new RuntimeWorker();
    // Hold briefly so the browser fetches + compiles the chunk, then release.
    setTimeout(() => {
      try { w.terminate(); } catch { /* already gone */ }
    }, 3000);
  } catch {
    // Worker unsupported here; the real run will surface a proper error.
    workerWarmed = false;
  }
}

export class AppLabRun {
  private worker: Worker | null;
  private onStatus?: RunOpts["onStatus"];
  // Fires if the worker never sends a single message back — see below.
  private watchdog: ReturnType<typeof setTimeout> | null = null;
  // Buffered rocket-part descriptions. The kid drags THREE paint blocks
  // (nose / body / fins); each `await rt.paintPart(slot, prompt)` lands here
  // instead of firing its own AI request. When the program finishes, the
  // `done` handler stitches all three into ONE prompt → ONE AI image → ONE
  // credit (flushRocketPaint). Three blocks of input, one rocket out, one
  // charge — instead of three separate images and three charges.
  private paintBuffer: { slot: string; prompt: string }[] = [];
  /** P4: "kit" → the paint buffer flushes into a football-jersey prompt. */
  private paintTheme: "rocket" | "kit" = "rocket";
  /** P4 kit designer — the name + number to print on the finished jersey. */
  private kitData: { name: string; number: number } | null = null;

  constructor(generatedCode: string, opts: RunOpts) {
    this.worker = new RuntimeWorker();
    this.onStatus = opts.onStatus;
    if (opts.paintTheme) this.paintTheme = opts.paintTheme;

    const worker = this.worker;
    const { stage, ecosystem } = opts;

    // A Worker that fails to LOAD (bad bundle, transform error, stale dev
    // cache, unsupported in the browser) fires an `error` event — NOT a
    // `message`. Without this listener that failure was completely silent:
    // the UI flipped to "running" (below) and hung there forever because no
    // `done` ever arrived. Surface it as a real error instead.
    worker.addEventListener("error", (ev: ErrorEvent) => {
      if (this.watchdog) { clearTimeout(this.watchdog); this.watchdog = null; }
      // Technical detail to the console for debugging; kid-friendly text on screen.
      console.error("[AppLab] worker failed to load:", ev.message || ev);
      this.onStatus?.("error", "Oops — that didn't load. Tap Play to try again! 🐢");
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
      // Technical hint to the console (stale dev build / worker chunk failed to
      // load); kid-friendly text on screen. Timeout is generous (15s) so a cold
      // worker cold-start on prod doesn't false-trip this on the first Play.
      console.warn(
        "[AppLab] worker sent no message within 15s — likely a worker chunk " +
          "load failure or (in dev) a stale build. Hard-refresh; clear node_modules/.vite if local.",
      );
      this.onStatus?.("error", "That took too long to start. Tap Play to try again! 🐢");
      try { worker.terminate(); } catch { /* already gone */ }
      this.worker = null;
    }, 15000);

    worker.addEventListener("message", async (e: MessageEvent) => {
      if (this.watchdog) { clearTimeout(this.watchdog); this.watchdog = null; }
      const msg = e.data;
      if (!msg || typeof msg !== "object") return;
      // Status / terminal events first
      if (msg.type === "done") {
        // Program finished. If the kid painted rocket parts, flush the buffer
        // NOW: stitch the three descriptions into one prompt, make one AI
        // image, spend one credit. We do this BEFORE signalling "done" so
        // getResult() sees the finished rocket, not a half-painted one.
        if (this.paintBuffer.length > 0) {
          await this.flushRocketPaint(stage);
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
          case "jump": {
            // Tiny-world — leap forward over a gap/twig. No-op on stages
            // without it. Halts on win like move.
            if (typeof stage.jump === "function") {
              await stage.jump();
            }
            if (stage.isSolved?.()) {
              worker.postMessage({ type: "stop" });
              return;
            }
            return reply();
          }
          case "call": {
            // Tiny-world — call for Pib (a flavor/heart beat). No-op safe.
            if (typeof stage.call === "function") {
              await stage.call();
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
          case "catLooking": {
            // Stealth sensor (L5) — replies true while the guard cat's gaze is
            // on Tiny. Stages without it return false (never "caught") so a
            // stray block in a non-stealth project runs the ELSE branch.
            const looking = typeof stage.catLooking === "function"
              ? await stage.catLooking()
              : false;
            return reply(looking);
          }
          case "boardCreaky": {
            // Stealth sensor (L5) — true if the board ahead creaks. Stages
            // without it return false (never creaky) → the ELSE branch runs.
            const cr = typeof stage.boardCreaky === "function"
              ? await stage.boardCreaky()
              : false;
            return reply(cr);
          }
          case "wait": {
            // Stealth (L5) — "tiptoe": Tiny waits out the cat's stare, then
            // steps one tile. Halt on win — a tiptoe can be the final step,
            // else Tiny keeps looping at the door. No-op safe on other stages.
            if (typeof stage.wait === "function") await stage.wait();
            if (stage.isSolved?.()) { worker.postMessage({ type: "stop" }); return; }
            return reply();
          }
          case "noise": {
            // Events (L4) — toy noise lures the ToyRoomStage cat. No-op safe.
            if (typeof stage.noise === "function") await stage.noise();
            return reply();
          }
          case "dodge": {
            // Events (L4) — SinkStage: Tiny hops aside to dodge a drip. No-op safe.
            if (typeof stage.dodge === "function") await stage.dodge();
            return reply();
          }
          case "registerHazard": {
            // Events v2 (L4 Sink-Top Dash) — a `when <hazard>` rule registers,
            // up-front, that a hazard type is handled + how. No-op safe.
            if (typeof stage.registerHazard === "function")
              await stage.registerHazard(String(msg.hazard ?? ""), String(msg.action ?? "hop"));
            return reply();
          }
          case "walk": {
            // Events v2 — Tiny walks across, reacting at each hazard. Halts on win.
            if (typeof stage.walk === "function") await stage.walk();
            if (stage.isSolved?.()) { worker.postMessage({ type: "stop" }); return; }
            return reply();
          }
          case "changeVar": {
            // Variables (L6) — MazeStage: add to the Crumbs counter. No-op safe.
            if (typeof stage.changeVar === "function") await stage.changeVar(Number(msg.n ?? 1));
            return reply();
          }
          case "setScore": {
            // Football (PitchStage) — set the scoreboard to N. Halt on win so a
            // program that scores past the target doesn't grind on. No-op safe.
            if (typeof stage.setScore === "function") await stage.setScore(Number(msg.n ?? 0));
            if (stage.isSolved?.()) { worker.postMessage({ type: "stop" }); return; }
            return reply();
          }
          case "changeScore": {
            // Football (PitchStage) — add N to the scoreboard. Halt on win.
            if (typeof stage.changeScore === "function") await stage.changeScore(Number(msg.n ?? 1));
            if (stage.isSolved?.()) { worker.postMessage({ type: "stop" }); return; }
            return reply();
          }
          case "score": {
            // Football (PitchStage) — REPORTER: reply with the live scoreboard
            // number so the kid's comparison (`if score >= 5`) can read it.
            // Stages without a score return 0 (a stray reporter still evaluates).
            const s = typeof stage.score === "function" ? stage.score() : 0;
            return reply(s);
          }
          case "goalsToWin": {
            // Football (PitchStage) — REPORTER: reply with the hidden gaffer's
            // call (the winning target for this match) so the kid's guard
            // (`if score >= goalsToWin → win`) can read it. 0 if no stage owns it.
            const g = typeof stage.goalsToWin === "function" ? stage.goalsToWin() : 0;
            return reply(g);
          }
          case "win": {
            // Football (PitchStage) — claim the win. Only ends the match if the
            // score reached the target (an early claim is a no-win). Halt on win.
            if (typeof stage.win === "function") await stage.win();
            if (stage.isSolved?.()) { worker.postMessage({ type: "stop" }); return; }
            return reply();
          }
          case "setAim": {
            // Shootout (ShootoutStage) — SET the aim variable. Can't win → no halt.
            if (typeof stage.setAim === "function") await stage.setAim(String(msg.dir ?? "centre"));
            return reply();
          }
          case "setPower": {
            // Shootout — SET the power variable. Can't win → no halt.
            if (typeof stage.setPower === "function") await stage.setPower(Number(msg.n ?? 0));
            return reply();
          }
          case "changePower": {
            // Shootout — CHANGE the power variable (the box remembers). No halt.
            if (typeof stage.changePower === "function") await stage.changePower(Number(msg.n ?? 0));
            return reply();
          }
          case "shoot": {
            // Shootout — take the penalty. The ONLY verb that can win → halt on win
            // (the winning shot's mutation lands, later blocks are skipped).
            if (typeof stage.shoot === "function") await stage.shoot();
            if (stage.isSolved?.()) { worker.postMessage({ type: "stop" }); return; }
            return reply();
          }
          case "liftCup": {
            // Shootout Final — claim the trophy. The sim only grants it when
            // my score > rival score (the compare the child authored). Halt on win.
            if (typeof stage.liftCup === "function") await stage.liftCup();
            if (stage.isSolved?.()) { worker.postMessage({ type: "stop" }); return; }
            return reply();
          }
          case "myScore": {
            const v = typeof stage.myScore === "function" ? stage.myScore() : 0;
            return reply(v);
          }
          case "rivalScore": {
            const v = typeof stage.rivalScore === "function" ? stage.rivalScore() : 0;
            return reply(v);
          }
          case "round": {
            const v = typeof stage.round === "function" ? stage.round() : 0;
            return reply(v);
          }
          case "saves": {
            const v = typeof stage.saves === "function" ? stage.saves() : 0;
            return reply(v);
          }
          case "power": {
            const v = typeof stage.power === "function" ? stage.power() : 0;
            return reply(v);
          }
          case "feint": {
            // Shootout Act 2 (P2) — SET the reader keeper's dive. Can't win → no halt.
            if (typeof stage.feint === "function") await stage.feint(String(msg.dir ?? "centre"));
            return reply();
          }
          case "enterReceiver": {
            // Shootout Act 2 — open the give-and-go receiver window (broadcast start).
            if (typeof stage.enterReceiver === "function") stage.enterReceiver(String(msg.msg ?? ""));
            return reply();
          }
          case "exitReceiver": {
            // Shootout Act 2 — close the receiver window (broadcast end).
            if (typeof stage.exitReceiver === "function") stage.exitReceiver(String(msg.msg ?? ""));
            return reply();
          }
          case "beginRound": {
            // Shootout Act 2 — the driver opens a round; returns which message to fire.
            const v = typeof stage.beginRound === "function" ? stage.beginRound() : { message: "", done: true };
            return reply(v);
          }
          case "endRound": {
            // Shootout Act 2 — the driver closes a round; returns whether the match is over.
            const v = typeof stage.endRound === "function" ? stage.endRound() : { over: true };
            return reply(v);
          }
          case "keeperDiving": {
            // Shootout Act 3 — the read-and-react sensor (reporter-shaped: returns
            // a value, NEVER halts). false if no shootout stage owns it.
            const v = typeof stage.keeperDiving === "function" ? stage.keeperDiving(String(msg.lane ?? "left")) : false;
            return reply(v);
          }
          case "defenderBlocking": {
            // Shootout game — the defender read sensor (twin of keeperDiving).
            const v = typeof stage.defenderBlocking === "function" ? stage.defenderBlocking(String(msg.lane ?? "left")) : false;
            return reply(v);
          }
          case "forward": {
            // Artist (L3) — TurtleStage pen draws forward. Halts on solve.
            if (typeof stage.forward === "function") await stage.forward();
            if (stage.isSolved?.()) { worker.postMessage({ type: "stop" }); return; }
            return reply();
          }
          case "turn": {
            // Artist (L3) — TurtleStage pen turns by `deg` degrees. No-op safe.
            if (typeof stage.turn === "function") await stage.turn(Number(msg.deg ?? 90));
            return reply();
          }
          case "paintPart": {
            // Workshop primitive — the kid's `paint the nose like "a tiger"`
            // block. We DON'T generate here: we record the part description
            // and light up that part's slot with the "painting…" shimmer.
            // All three parts are stitched into ONE image when the program
            // finishes (flushRocketPaint, from the `done` handler) so the kid
            // gets one rocket and one credit charge, not three.
            const slot = String(msg.slot ?? "nose");
            const prompt = String(msg.prompt ?? "a colorful sticker");
            this.paintBuffer.push({ slot, prompt });
            if (typeof stage.paintPartStart === "function") {
              await stage.paintPartStart(slot, prompt);
            }
            return reply();
          }
          case "kitName": {
            // Kit designer (P4) — buffer the kid's name + number; applied to the
            // finished jersey at flush (flushRocketPaint) as REAL crisp text.
            this.kitData = { name: String(msg.name ?? "").slice(0, 12), number: Number(msg.number ?? 0) || 0 };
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

  /**
   * Stitch the buffered rocket-part descriptions (nose / body / fins) into
   * ONE prompt, generate ONE AI image, spend ONE credit, and hand the result
   * to the stage's "rocket" composite slot (the single big image filling the
   * viewport). Called once from the `done` handler after the kid's program
   * finishes — so three paint blocks of input become one rocket, one charge.
   */
  private async flushRocketPaint(stage: StageHandlers): Promise<void> {
    const buffered = this.paintBuffer;
    this.paintBuffer = [];
    const promptFor = (s: string) =>
      (buffered.find((b) => b.slot === s)?.prompt ?? "").trim();
    const nose = promptFor("nose");
    const body = promptFor("body");
    const fins = promptFor("fins");

    const { spendCredits, refundCredits } = useStore.getState();
    const spendLabel = this.paintTheme === "kit" ? "👕 design kit" : "🚀 paint rocket";
    const hasCredit = spendCredits("image-basic", spendLabel);

    let url = "";
    let errorMsg = "";
    if (hasCredit) {
      try {
        // ONE combined prompt. Each described part drops into a single
        // sentence about one object (a rocket, or — P4 "kit" theme — a football
        // jersey), so the AI returns a single coherent image, not three loose
        // stickers. The subject noun is HARDCODED here (a rocket / a jersey) and
        // the kid's free text only fills in colours/features — which is what
        // keeps a young child's prompt safely on-topic (same posture as Robo's
        // shipped rocket paint). "no text/words/numbers" also stops a jersey
        // from coming back covered in gibberish sponsor text.
        const kit = this.paintTheme === "kit";
        const STYLE =
          `Centered, front view, transparent background, kid-friendly, ` +
          `bright saturated colors, thick playful outline, no text, no words, no numbers, no letters, no watermark.`;
        const parts: string[] = [];
        if (kit) {
          if (nose) parts.push(`The shirt's main colours are ${nose}.`);
          if (body) parts.push(`The pattern on the shirt is ${body}.`);
          if (fins) parts.push(`The little team badge on the chest is ${fins}.`);
        } else {
          if (nose) parts.push(`The pointed nose cone on top looks like ${nose}.`);
          if (body) parts.push(`The rounded body in the middle looks like ${body}.`);
          if (fins) parts.push(`The fins at the bottom look like ${fins}.`);
        }
        const PROMPT = kit
          ? `A cute cartoon sticker of ONE children's football (soccer) team JERSEY shirt, drawn as a single short-sleeved shirt seen from the front. ${parts.join(" ")} ${STYLE}`
          : `A cute cartoon sticker of ONE whole rocket ship, drawn as a single rocket. ${parts.join(" ")} ${STYLE}`;
        const r = await apiGenerateImage({
          prompt: PROMPT,
          projectId: "applab-runtime",
          filename: `${kit ? "kit" : "rocket"}-${Date.now()}.png`,
          aspectRatio: "1:1",
        });
        url = r.asset.public_url;
      } catch (e: any) {
        console.error("[paint-rocket] AI gen failed:", e);
        errorMsg = String(e?.message ?? "AI couldn't paint that — try again");
        refundCredits("image-basic", `${spendLabel} (failed)`);
      }
    } else {
      errorMsg = "Out of credits — refresh in the 💎 menu";
    }

    if (typeof stage.paintPart === "function") {
      const caption = [nose, body, fins].filter(Boolean).join(" / ");
      await stage.paintPart("rocket", url, caption, errorMsg || undefined);
    }
    // P4 kit designer — print the kid's name + number on the finished jersey.
    if (this.paintTheme === "kit" && this.kitData && typeof stage.setKitName === "function") {
      await stage.setKitName(this.kitData.name, this.kitData.number);
    }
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
