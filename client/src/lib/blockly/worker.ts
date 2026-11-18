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
 * Blockly itself generated from kid blocks. Kids cannot type raw JS, each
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
  /** Set the stage background, color name, hex, or image URL. */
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
  /** Tiny-world verb, leap forward (over a gap/twig). No-ops safely. */
  jump?(): Promise<void>;
  /** Tiny-world verb, call for Pib; Pib calls back. No-ops safely. */
  call?(): Promise<void>;
  /** Grid-stage sensor, true if the next tile in the direction is in-
   *  bounds and not a wall. Used by Decisions blocks. */
  pathClear?(direction: "up" | "down" | "left" | "right"): Promise<boolean>;
  /** Stealth sensor (L5), true while the guard cat's gaze is on Tiny.
   *  Moving while true = caught. Stages without it return false. */
  catLooking?(): Promise<boolean>;
  /** Stealth sensor (L5), true if the board ahead creaks (stepping on it wakes
   *  the cat; hop over it instead). Stages without it return false. */
  boardCreaky?(): Promise<boolean>;
  /** Stealth verb (L5), Tiny holds still for one gaze beat (advances the
   *  gaze so a stealth level never deadlocks). No-ops safely. */
  wait?(): Promise<void>;
  /** Events verb (L4), toy makes a noise; the ToyRoomStage cat dashes to
   *  the toy, clearing Tiny's path for a window. No-ops safely. */
  noise?(): Promise<void>;
  /** Events verb (L4, SinkStage), Tiny hops aside; if a drip is falling now,
   *  it's dodged. Opens a short safe window. No-ops safely. */
  dodge?(): Promise<void>;
  /** Events v2 (L4 Sink-Top Dash, SinkStage), a `when <hazard>` rule registers
   *  up-front that a hazard type is handled + how (hop/jump). No-op safe. */
  registerHazard?(hazard: string, action: string): Promise<void>;
  /** Events v2, Tiny walks across the sink, reacting at each hazard using the
   *  registered rules; an unhandled hazard fails. No-op safe. */
  walk?(): Promise<void>;
  /** Variables verb (L6, MazeStage), add `n` to the child-authored Crumbs
   *  counter; the home door opens once it reaches gateCount. No-op safe. */
  changeVar?(n: number): Promise<void>;
  /** Artist verbs (L3, TurtleStage), `forward` draws a line one step in the
   *  brush's heading; `turn` rotates the brush by `deg` degrees. No-op safe. */
  forward?(): Promise<void>;
  turn?(deg: number): Promise<void>;
  /** Grid-stage query, true once the win condition is met (robot on the
   *  target with every collectible grabbed, and not crashed). When a move
   *  lands in a solved state the worker HALTS the program immediately, so a
   *  loop that keeps iterating after the goal is reached (e.g. a guarded
   *  `repeat 20 → if path clear …`) doesn't grind on past the win. */
  isSolved?(): boolean;
  /** WorkshopStage primitive. Attach a part to a named rocket slot. The
   *  worker has already attempted AI image gen; `imageUrl` is the result
   *  (empty if AI failed or wasn't tried, the stage falls back to a
   *  slot-default emoji so the kid always sees their part land).
   *  `error` is set when AI failed so the stage can show a notice
   *  instead of pretending the emoji is the kid's AI output. */
  paintPart?(slot: string, imageUrl: string, prompt: string, error?: string): Promise<void>;
  /** Optional sibling of paintPart. Worker calls this BEFORE the AI request
   *  fires so the stage can show a "Painting…" spinner in that slot. The
   *  worker then calls paintPart() once the URL is ready (or after the
   *  fallback path picks an emoji). */
  paintPartStart?(slot: string, prompt: string): Promise<void>;
  /** Shootout (ShootoutStage) — the aim/power VARIABLE verbs + the kick.
   *  setAim/setPower write the kid's variables, changePower nudges the number
   *  box (it remembers between kicks), shoot resolves the penalty. No-op safe. */
  /** (C2) a student-CREATED Blockly variable was set (name = what the kid typed,
   *  value = what their block computed). The shootout stage routes it onto
   *  power/aim per the task's `variableSlots`; other stages ignore it. */
  setVar?(name: string, value: unknown): Promise<void>;
  setAim?(dir: string): Promise<void>;
  setPower?(n: number): Promise<void>;
  changePower?(n: number): Promise<void>;
  shoot?(): Promise<void>;
  /** Shootout Final — claim the trophy; the sim wins ONLY if my score > rival
   *  score (the compare the child authored). No-op safe. */
  liftCup?(): Promise<void>;
  /** Shootout REPORTERS — read-only sim numbers. Synchronous reads. */
  myScore?(): number;
  rivalScore?(): number;
  round?(): number;
  saves?(): number;
  power?(): number;
  /** Shootout event verbs. `feint` sets the reader keeper's dive; the receiver
   *  window methods gate the give-and-go; the round methods pace the driver. */
  feint?(dir: string): Promise<void>;
  enterReceiver?(msg: string): void;
  exitReceiver?(msg: string): void;
  beginRound?(): { message: string; done: boolean };
  endRound?(): { over: boolean };
  /** Archery (ArcheryStage, G5-6). glideArrow/nudgeAim steer the reticle
   *  (MOTION); addScore raises the stage-owned score box (VARIABLES); aimRound
   *  is the driver that keeps the program alive for N SPACE shots (EVENTS);
   *  touching(color) is the geometry-backed ring sensor (CONDITIONALS);
   *  archeryBroadcast pops the mascot + marks the loop win (BROADCAST). shoot()
   *  (above, shared with shootout) looses the arrow. No-op safe. */
  glideArrow?(x: number, y: number): Promise<void>;
  nudgeAim?(dir: string): Promise<void>;
  addScore?(n: number): Promise<void>;
  aimRound?(shots: number): Promise<void>;
  touching?(color: string): Promise<boolean>;
  archeryBroadcast?(msg: string): Promise<void>;
  /** Archery receiver payoff — sweeps the skyline beacons alight. Meant to run
   *  inside a `when I get` hat, so the kid SEES the broadcast being received. */
  lightRooftops?(): Promise<void>;
  /** Shootout read-and-react sensors — is the (mirror) keeper / a defender
   *  covering `lane` this round? Synchronous read; false off a shootout stage. */
  keeperDiving?(lane: string): boolean;
  defenderBlocking?(lane: string): boolean;
  /** Kit designer (P4) — the worker hands the kid's name + number so the stage
   *  overlays them as real crisp text on the finished jersey. */
  setKitName?(name: string, number: number): Promise<void>;
  /** Kit designer (P4) — the AI-drawn BACK of the shirt (same colours/pattern,
   *  back view), enabling the front/back flip. `forFront` is the front-image URL
   *  this back was generated for; the stage applies the back only if that front
   *  is still showing, so a late back from an earlier Play is dropped. */
  setKitBack?(imageUrl: string, forFront: string): Promise<void>;
  /** Kit designer (P4) — toggle the "making the back…" indicator while the back
   *  image generates, so the kid knows a flip is coming. `forFront` is the front
   *  this back belongs to: the stage ignores toggles for a front that is no
   *  longer showing, so a superseded run can't clear the live run's pill. */
  setKitBackLoading?(loading: boolean, forFront: string): void;
  /** Teach the Machine (WorldStage, G1-2): open one of the six worlds. */
  openWorld?(world: string): Promise<void>;
  /** Teach the Machine: play one of the world's two small actions. */
  playAction?(action: string): Promise<void>;
  /** Teach the Machine: the EVENTS driver — resolve when enough checked
   *  signals have been handled (or the run is stopped). */
  awaitChecks?(): Promise<void>;
  /** Teach the Machine, the Sorting Yard (YardStage): 🤖 ask the picture AI / 🧺 put it in its row. */
  /** resolves true when the answer was NOT the child's own name for the drawing (Lesson 4's "fooled" event) */
  /** each gets the id of the block that called it, so the stage knows which block made a mistake */
  yardAsk?(block?: string): Promise<boolean | void>;
  yardPut?(block?: string): Promise<void>;
  /** Lesson 4: ❗ put it in the ! pocket. Lesson 5: 🧪 test my drawings, 📚 Teach. */
  yardKeep?(block?: string): Promise<void>;
  yardTestAll?(block?: string): Promise<void>;
  yardTeach?(block?: string): Promise<void>;
  /** Lesson 6: 📊 tally it ✓ or ✗ */
  yardTally?(block?: string): Promise<void>;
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
  /** Workshop build theme — "kit" flushes the buffered paint blocks into a
   *  football-JERSEY AI prompt (+ printed name) instead of the rocket (P4). */
  paintTheme?: "rocket" | "kit";
  /** The id of the block now running (null once the run ends), carried by the Sorting Yard's calls so the panel can
   *  light it (`workspace.highlightBlock`). Only the yard's calls carry an id, and the panel passes this only for
   *  yard stages, so every other lesson is untouched. */
  onBlock?(id: string | null): void;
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
  // Fires if the worker never sends a single message back, see below.
  private watchdog: ReturnType<typeof setTimeout> | null = null;
  // Buffered rocket-part descriptions. The kid drags THREE paint blocks
  // (nose / body / fins); each `await rt.paintPart(slot, prompt)` lands here
  // instead of firing its own AI request. When the program finishes, the
  // `done` handler stitches all three into ONE prompt → ONE AI image → ONE
  // credit (flushRocketPaint). Three blocks of input, one rocket out, one
  // charge, instead of three separate images and three charges.
  private paintBuffer: { slot: string; prompt: string }[] = [];
  /** P4: "kit" → the paint buffer flushes into a football-jersey prompt. */
  private paintTheme: "rocket" | "kit" = "rocket";
  /** P4 kit designer — the name + number to print on the finished jersey. */
  private kitData: { name: string; number: number } | null = null;

  constructor(generatedCode: string, opts: RunOpts) {
    this.worker = new RuntimeWorker();
    this.onStatus = opts.onStatus;

    const worker = this.worker;
    const { stage, ecosystem } = opts;
    if (opts.paintTheme) this.paintTheme = opts.paintTheme;

    // A Worker that fails to LOAD (bad bundle, transform error, stale dev
    // cache, unsupported in the browser) fires an `error` event, NOT a
    // `message`. Without this listener that failure was completely silent:
    // the UI flipped to "running" (below) and hung there forever because no
    // `done` ever arrived. Surface it as a real error instead.
    worker.addEventListener("error", (ev: ErrorEvent) => {
      if (this.watchdog) { clearTimeout(this.watchdog); this.watchdog = null; }
      // Technical detail to the console for debugging; kid-friendly text on screen.
      console.error("[AppLab] worker failed to load:", ev.message || ev);
      this.onStatus?.("error", "Oops, that didn't load. Tap Play to try again! 🐢");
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
        "[AppLab] worker sent no message within 15s, likely a worker chunk " +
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
        opts.onBlock?.(null);
        this.onStatus?.("done");
        worker.terminate();
        this.worker = null;
        return;
      }
      if (msg.type === "error") {
        opts.onBlock?.(null);
        this.onStatus?.("error", String(msg.message));
        worker.terminate();
        this.worker = null;
        return;
      }
      // Archery shot acknowledgement: the kid's `when space` hat for the last
      // press has finished, so the stage may accept the next press. This MUST
      // be handled here, above the switch, like done/error — it carries no
      // `id`, so falling through to the dispatch would hit `default:` and post
      // a bogus rpc-reply (id undefined) on every single shot. Routed as a
      // window event to mirror the inbound "archery:key" path, so no stage ref
      // or RunOpts plumbing is needed.
      if (msg.type === "keyDone") {
        window.dispatchEvent(new CustomEvent("archery:keydone", { detail: { key: msg.key } }));
        return;
      }
      // RPC dispatch, each branch handles ONE block type and replies with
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
              // problem out loud, no extra `speak` block to wire. We don't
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
              // Tell the worker to halt cleanly, same path as user-pressed Stop.
              worker.postMessage({ type: "stop" });
              return; // do NOT reply, the worker will tear down
            } catch (e) {
              return fail((e as Error).message);
            }
          }
          case "move": {
            // Maze / grid stages, direction is "up" | "down" | "left" | "right".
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
              return; // don't reply, the worker tears down on STOP
            }
            return reply();
          }
          case "jump": {
            // Tiny-world, leap forward over a gap/twig. No-op on stages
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
            // Tiny-world, call for Pib (a flavor/heart beat). No-op safe.
            if (typeof stage.call === "function") {
              await stage.call();
            }
            return reply();
          }
          case "pathClear": {
            // Maze sensor, replies with a boolean. Stages without the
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
            // Stealth sensor (L5), replies true while the guard cat's gaze is
            // on Tiny. Stages without it return false (never "caught") so a
            // stray block in a non-stealth project runs the ELSE branch.
            const looking = typeof stage.catLooking === "function"
              ? await stage.catLooking()
              : false;
            return reply(looking);
          }
          case "boardCreaky": {
            // Stealth sensor (L5), true if the board ahead creaks. Stages
            // without it return false (never creaky) → the ELSE branch runs.
            const cr = typeof stage.boardCreaky === "function"
              ? await stage.boardCreaky()
              : false;
            return reply(cr);
          }
          case "openWorld": {
            if (typeof stage.openWorld === "function") await stage.openWorld(String(msg.world));
            return reply();
          }
          case "playAction": {
            if (typeof stage.playAction === "function") await stage.playAction(String(msg.action));
            return reply();
          }
          case "awaitChecks": {
            if (typeof stage.awaitChecks === "function") await stage.awaitChecks();
            return reply();
          }
          case "yardAsk":
          case "yardPut":
          case "yardKeep":
          case "yardTestAll":
          case "yardTeach":
          case "yardTally": {
            opts.onBlock?.(typeof msg.block === "string" ? msg.block : null);
            const fn = ({ yardAsk: stage.yardAsk, yardPut: stage.yardPut, yardKeep: stage.yardKeep, yardTestAll: stage.yardTestAll, yardTeach: stage.yardTeach, yardTally: stage.yardTally } as Record<string, ((block?: string) => Promise<unknown>) | undefined>)[msg.type as string];
            return reply(typeof fn === "function" ? await fn(typeof msg.block === "string" ? msg.block : undefined) : undefined);
          }
          case "wait": {
            // Stealth (L5), "tiptoe": Tiny waits out the cat's stare, then
            // steps one tile. Halt on win, a tiptoe can be the final step,
            // else Tiny keeps looping at the door. No-op safe on other stages.
            if (typeof stage.wait === "function") await stage.wait();
            if (stage.isSolved?.()) { worker.postMessage({ type: "stop" }); return; }
            return reply();
          }
          case "noise": {
            // Events (L4), toy noise lures the ToyRoomStage cat. No-op safe.
            if (typeof stage.noise === "function") await stage.noise();
            return reply();
          }
          case "dodge": {
            // Events (L4), SinkStage: Tiny hops aside to dodge a drip. No-op safe.
            if (typeof stage.dodge === "function") await stage.dodge();
            return reply();
          }
          case "registerHazard": {
            // Events v2 (L4 Sink-Top Dash), a `when <hazard>` rule registers,
            // up-front, that a hazard type is handled + how. No-op safe.
            if (typeof stage.registerHazard === "function")
              await stage.registerHazard(String(msg.hazard ?? ""), String(msg.action ?? "hop"));
            return reply();
          }
          case "walk": {
            // Events v2, Tiny walks across, reacting at each hazard. Halts on win.
            if (typeof stage.walk === "function") await stage.walk();
            if (stage.isSolved?.()) { worker.postMessage({ type: "stop" }); return; }
            return reply();
          }
          case "changeVar": {
            // Variables (L6), MazeStage: add to the Crumbs counter. No-op safe.
            if (typeof stage.changeVar === "function") await stage.changeVar(Number(msg.n ?? 1));
            return reply();
          }
          case "forward": {
            // Artist (L3), TurtleStage pen draws forward. Halts on solve.
            if (typeof stage.forward === "function") await stage.forward();
            if (stage.isSolved?.()) { worker.postMessage({ type: "stop" }); return; }
            return reply();
          }
          case "turn": {
            // Artist (L3), TurtleStage pen turns by `deg` degrees. No-op safe.
            if (typeof stage.turn === "function") await stage.turn(Number(msg.deg ?? 90));
            return reply();
          }
          case "glideArrow": {
            // Archery — steer the reticle to (x,y). MOTION. No halt.
            if (typeof stage.glideArrow === "function") await stage.glideArrow(Number(msg.x ?? 0), Number(msg.y ?? 0));
            return reply();
          }
          case "nudgeAim": {
            if (typeof stage.nudgeAim === "function") await stage.nudgeAim(String(msg.dir ?? "up"));
            return reply();
          }
          case "addScore": {
            if (typeof stage.addScore === "function") await stage.addScore(Number(msg.n ?? 0));
            return reply();
          }
          case "aimRound": {
            // Archery driver — keep the program alive for N SPACE shots.
            if (typeof stage.aimRound === "function") await stage.aimRound(Number(msg.shots ?? 1));
            return reply();
          }
          case "touching": {
            const on = typeof stage.touching === "function" ? await stage.touching(String(msg.color ?? "gold")) : false;
            return reply(on);
          }
          case "archeryBroadcast": {
            if (typeof stage.archeryBroadcast === "function") await stage.archeryBroadcast(String(msg.msg ?? "hit"));
            return reply();
          }
          case "lightRooftops": {
            // Archery receiver payoff — the `when I get` body's visible action.
            if (typeof stage.lightRooftops === "function") await stage.lightRooftops();
            return reply();
          }
          case "setVar": {
            // Shootout (C2) — a student-created variable was set. The stage
            // routes it onto power/aim per the task config. Can't win → no halt.
            // No-op on stages without it (a generic-palette variable stays a
            // plain JS variable — the local assignment already happened).
            if (typeof stage.setVar === "function") await stage.setVar(String(msg.name ?? ""), msg.value);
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
          case "feint": {
            // Shootout event — SET the reader keeper's dive. Can't win → no halt.
            if (typeof stage.feint === "function") await stage.feint(String(msg.dir ?? "centre"));
            return reply();
          }
          case "enterReceiver": {
            // Shootout event — open the give-and-go receiver window (broadcast start).
            if (typeof stage.enterReceiver === "function") stage.enterReceiver(String(msg.msg ?? ""));
            return reply();
          }
          case "exitReceiver": {
            // Shootout event — close the receiver window (broadcast end).
            if (typeof stage.exitReceiver === "function") stage.exitReceiver(String(msg.msg ?? ""));
            return reply();
          }
          case "beginRound": {
            // Shootout driver — open a round; returns which message to fire.
            const v = typeof stage.beginRound === "function" ? stage.beginRound() : { message: "", done: true };
            return reply(v);
          }
          case "endRound": {
            // Shootout driver — close a round; returns whether the match is over.
            const v = typeof stage.endRound === "function" ? stage.endRound() : { over: true };
            return reply(v);
          }
          case "keeperDiving": {
            // Shootout read-and-react sensor (reporter-shaped: returns a value,
            // NEVER halts). false if no shootout stage owns it.
            const v = typeof stage.keeperDiving === "function" ? stage.keeperDiving(String(msg.lane ?? "left")) : false;
            return reply(v);
          }
          case "defenderBlocking": {
            // Shootout defender read sensor (twin of keeperDiving).
            const v = typeof stage.defenderBlocking === "function" ? stage.defenderBlocking(String(msg.lane ?? "left")) : false;
            return reply(v);
          }
          case "kitName": {
            // Kit designer (P4) — buffer the kid's name + number; applied to the
            // finished jersey at flush as REAL crisp text.
            this.kitData = { name: String(msg.name ?? "").slice(0, 12), number: Number(msg.number ?? 0) || 0 };
            return reply();
          }
          case "paintPart": {
            // Workshop primitive, the kid's `paint the nose like "a tiger"`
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

  /** Notify the Worker of a key press (archery SPACE → the kid's `when space`
   *  hat, registered under "key:<key>"). */
  pressKey(key: string): void {
    this.worker?.postMessage({ type: "key", key });
  }

  /** Inject a named event into the running program (Teach the Machine: a
   *  CONFIRMED label "checked:<id>", or a Check-My-Code test event). Only a
   *  running program can hear it — `done` terminates the worker. */
  fire(message: string): void {
    this.worker?.postMessage({ type: "event", message });
  }

  /**
   * Stitch the buffered rocket-part descriptions (nose / body / fins) into
   * ONE prompt, generate ONE AI image, spend ONE credit, and hand the result
   * to the stage's "rocket" composite slot (the single big image filling the
   * viewport). Called once from the `done` handler after the kid's program
   * finishes, so three paint blocks of input become one rocket, one charge.
   */
  private async flushRocketPaint(stage: StageHandlers): Promise<void> {
    const buffered = this.paintBuffer;
    this.paintBuffer = [];
    const promptFor = (s: string) =>
      (buffered.find((b) => b.slot === s)?.prompt ?? "").trim();
    const nose = promptFor("nose");
    const body = promptFor("body");
    const fins = promptFor("fins");

    // P4 kit designer reuses this buffer→one-image→one-credit path; only the
    // prompt (a football JERSEY vs a rocket) and the name overlay differ.
    const kit = this.paintTheme === "kit";
    const { beginAiCharge, endAiCharge } = useStore.getState();
    const spendLabel = kit ? "👕 design kit" : "🚀 paint rocket";
    const charge = beginAiCharge("image-basic", spendLabel);
    const hasCredit = charge.ok;
    // set once the picture is paid for and delivered: a later throw in this
    // block must not show a refund the server never made
    let chargeSettled = false;

    let url = "";
    let errorMsg = "";
    // Kit only — the BACK-face prompt, built alongside the front but generated
    // AFTER it (see paintKitBack) so the front reveal never waits on it.
    let backPrompt = "";
    let backFilename = "";
    if (hasCredit) {
      try {
        // ONE combined prompt. Each described part drops into a single sentence
        // about one object, so the AI returns a single coherent image, not three
        // loose stickers. The subject noun is HARDCODED (a rocket / a jersey) and
        // the kid's free text only fills in colours/features — keeping a young
        // child's prompt safely on-topic. "no text/words/numbers" stops a jersey
        // coming back covered in gibberish sponsor text.
        // Transparency clause — nano-banana tends to DRAW a checkerboard when it
        // just hears "transparent background", so spell out real alpha and forbid
        // the checkerboard explicitly. Kit-only; the rocket prompt is left as-is.
        const KIT_ALPHA =
          `on a FULLY TRANSPARENT background — a clean die-cut sticker cut out with ` +
          `NOTHING behind it; do NOT draw a checkerboard, grey squares, or any backdrop`;
        const STYLE = kit
          ? `Centered, front view, ${KIT_ALPHA}. Kid-friendly, ` +
            `bright saturated colors, thick playful outline, no text, no words, no numbers, no letters, no watermark.`
          : `Centered, standing upright, transparent background, kid-friendly, ` +
            `bright saturated colors, thick playful outline, no text, no watermark.`;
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
          ? `A cute cartoon sticker of ONE children's football (soccer) team JERSEY shirt, drawn as a single short-sleeved shirt seen from the FRONT. ${parts.join(" ")} ${STYLE}`
          : `A cute cartoon sticker of ONE whole rocket ship, drawn as a single ` +
            `rocket. ${parts.join(" ")} ${STYLE}`;
        const ts = Date.now();
        const r = await apiGenerateImage({
          prompt: PROMPT,
          projectId: "applab-runtime",
          filename: `${kit ? "kit" : "rocket"}-${ts}.png`,
          aspectRatio: "1:1",
          // KIT only: server strips the background for REAL alpha — the model
          // otherwise DRAWS a checkerboard. Rocket ships unchanged.
          transparent: kit || undefined,
          creditKey: charge.creditKey,
        });
        endAiCharge("image-basic", charge.creditKey, { ok: true, balance: r.credits?.balance });
        chargeSettled = true;
        url = r.asset.public_url;
        // KIT front/back: the back is the SAME shirt (colours + pattern, no
        // badge — that's a front-of-chest detail) seen from behind, with the
        // kid's name + number PRINTED on it — the one place we ask the AI for
        // text (a short name + number, big and bold like a real jersey; the
        // hardcoded subject keeps the kid's free text on-topic).
        if (kit) {
          const backParts: string[] = [];
          if (nose) backParts.push(`The shirt's main colours are ${nose}.`);
          if (body) backParts.push(`The pattern on the shirt is ${body}.`);
          const kitName = (this.kitData?.name ?? "").trim();
          const kitNumber = this.kitData?.number ?? 0;
          const namePart =
            kitName && kitNumber > 0
              ? `Across the upper back, print the name "${kitName}" in big bold uppercase letters with the large number "${kitNumber}" below it.`
              : kitName
                ? `Across the upper back, print the name "${kitName}" in big bold uppercase letters.`
                : kitNumber > 0
                  ? `On the back, print the large number "${kitNumber}".`
                  : ``;
          backPrompt =
            `A cute cartoon sticker of ONE children's football (soccer) team JERSEY shirt, ` +
            `drawn as a single short-sleeved shirt seen from the BACK (the plain back of the shirt, no badge). ` +
            `${backParts.join(" ")} ${namePart} ` +
            `Centered, ${KIT_ALPHA}. Kid-friendly, bright saturated colors, thick playful outline, ` +
            `no watermark, no other text besides the name and number.`;
          backFilename = `kit-back-${ts}.png`;
        }
      } catch (e: any) {
        console.error(`[paint-${kit ? "kit" : "rocket"}] AI gen failed:`, e);
        errorMsg = String(e?.message ?? "AI couldn't paint that, try again");
        if (!chargeSettled) endAiCharge("image-basic", charge.creditKey, { ok: false, error: e }, `${spendLabel} (failed)`);
      }
    } else {
      errorMsg = "Out of credits. Ask your teacher or parent for more.";
    }

    if (typeof stage.paintPart === "function") {
      const caption = [nose, body, fins].filter(Boolean).join(" / ");
      await stage.paintPart("rocket", url, caption, errorMsg || undefined);
    }
    // P4 kit designer — the BACK face carries the kid's name/number, now PAINTED
    // by the AI into the shirt image (not a DOM overlay). Generated AFTER the
    // front reveal so it never delays the front (fire-and-forget, bounded).
    if (kit && !errorMsg && backPrompt && typeof stage.setKitBack === "function") {
      void this.paintKitBack(backPrompt, backFilename, stage, url);
    }
  }

  /** Generate the kit's BACK face and hand it to the stage for the front/back
   *  flip. Runs AFTER the front reveal, bounded by a timeout so a hung or slow
   *  back never blocks the kid's payoff — on timeout/error the kid simply keeps
   *  the front (no flip). `frontUrl` is passed through to setKitBack so the stage
   *  can drop this back if a newer Play has since replaced that front (a fresh
   *  AppLabRun is created per Play, so the guard MUST live on the shared stage,
   *  not on this instance). Never throws (fire-and-forget). */
  private async paintKitBack(prompt: string, filename: string, stage: StageHandlers, frontUrl: string): Promise<void> {
    // Generation (5-20s) PLUS the server's background-removal pass (1-30s of
    // rembg polling) must fit inside this window, or a finished back gets
    // discarded after the money was spent. 45s covers the observed worst case.
    const TIMEOUT_MS = 45_000;
    // "Painting the back…" indicator so the kid knows a flip is coming (field
    // ask). Cleared in EVERY exit path below — arrival, failure, or timeout.
    stage.setKitBackLoading?.(true, frontUrl);
    try {
      const req = apiGenerateImage({ prompt, projectId: "applab-runtime", filename, aspectRatio: "1:1", transparent: true })
        .catch((e: unknown) => { console.warn("[paint-kit] back gen failed; keeping front:", e); return null; });
      const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS));
      const res = await Promise.race([req, timeout]);
      const backUrl = res?.asset?.public_url ?? "";
      if (backUrl && typeof stage.setKitBack === "function") {
        await stage.setKitBack(backUrl, frontUrl);
      } else if (!res) {
        console.warn("[paint-kit] back gen timed out; keeping front only");
      }
    } catch (e) {
      console.warn("[paint-kit] back face skipped:", e);
    } finally {
      stage.setKitBackLoading?.(false, frontUrl);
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
      // network error, fall through to next attempt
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
  // Always-available fallback, Math.random isn't available in some plan-mode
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
