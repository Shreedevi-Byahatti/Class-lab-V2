/**
 * The 🗝️ teacher key card — what a facilitator sees when she opens the key.
 *
 * ONLY steps with a right answer get a key: a block solution, a code solution,
 * or a check step's own quiz answers. Story, celebration and open-ended AI
 * steps have nothing to be right about, so they show no key at all.
 *
 * Two sections, in the popover language the workspace already speaks (white
 * card, purple family, hairline rules — same as the 💡 hint popover):
 *   1. the solution, shown not described
 *   2. what this teaches — one plain line
 *
 * Lives outside AppLabPanel so `preview-key.tsx` renders the REAL card (not a
 * lookalike) against real lesson JSON, with no auth and no DB.
 */
import { useEffect, useRef, useState } from "react";
import * as Blockly from "blockly/core";
import { CLASSLAB_THEME } from "@/lib/blockly/theme";

/** REAL-BLOCKS solution: a tiny read-only Blockly canvas with the SAME
 *  renderer/theme as the main workspace, loaded with the step's `solutionBlocks`
 *  and zoomed to fit — the finished build a facilitator can eyeball or run. */
export function TeacherKeyBlocks({ blocks, height = 300 }: { blocks: object; height?: number }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const ws = Blockly.inject(host, {
      readOnly: true,
      renderer: "zelos",
      theme: CLASSLAB_THEME,
      zoom: { controls: false, wheel: false, pinch: false, startScale: 0.62 },
      move: { scrollbars: false, drag: false, wheel: false },
      sounds: false,
    });
    let fitTimer: number | undefined;
    // Manual fit — zoomToFit() THROWS on this scrollbar-less readOnly workspace.
    // Scale to the blocks' bounding box and centre the canvas by hand.
    const fit = () => {
      try {
        Blockly.svgResize(ws);
        const box = ws.getBlocksBoundingBox();
        const bw = box.right - box.left;
        const bh = box.bottom - box.top;
        const hw = host.clientWidth - 16;
        const hh = host.clientHeight - 16;
        if (bw <= 0 || bh <= 0 || hw <= 0 || hh <= 0) return;
        const scale = Math.min(0.9, hw / bw, hh / bh);
        ws.setScale(scale);
        ws.translate((host.clientWidth - bw * scale) / 2 - box.left * scale, (host.clientHeight - bh * scale) / 2 - box.top * scale);
      } catch {
        /* leave the canvas as loaded */
      }
    };
    try {
      Blockly.serialization.workspaces.load(blocks as never, ws);
      fitTimer = window.setTimeout(fit, 60);
      fit();
    } catch {
      /* malformed solution JSON → leave the canvas empty */
    }
    return () => { window.clearTimeout(fitTimer); ws.dispose(); };
  }, [blocks]);
  return <div ref={hostRef} style={{ width: "100%", height, borderRadius: 12, overflow: "hidden", background: "var(--ctp-base)" }} />;
}

/** The teacher-key glyph: a graduation cap. ONE icon shared by every surface
 *  that opens a key, so BlockLab and the teaching board can never drift. The
 *  cap says "teacher-only" at a glance, which is exactly what the gate means. */
export function IconKey({ size = 19, weight = 2.2 }: { size?: number; weight?: number } = {}) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m2 9 10-5 10 5-10 5z" />
      <path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5" />
    </svg>
  );
}

export type TeacherKeyQuizAnswer = { q: number; label: string };

/** True when a step has something a teacher can be right or wrong about.
 *  A `create` step (design your kit, paint the rocket, your signature pizza)
 *  is open-ended by design — any thoughtful answer wins — so it never gets a
 *  key, even though it ships blocks that show one possible shape. */
export function hasTeacherKey(args: {
  solutionBlocks?: object; solutionCode?: string; quiz?: TeacherKeyQuizAnswer[]; teaches?: string; stepType?: string;
}): boolean {
  if (args.stepType === "create") return false;
  // `teaches` counts: a check step carries the idea but no solution of its own
  // (its answers live on the teaching board), and without this the card
  // rendered an EMPTY popover.
  return !!(args.solutionBlocks || args.solutionCode || args.quiz?.length || args.teaches);
}

/** Section label — same muted purple the key popover already used. */
function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] font-extrabold tracking-wide mb-1.5" style={{ color: "var(--ctp-overlay1)" }}>
      {children}
    </div>
  );
}

/** The 🗝️ button + popover, floating over a BOARD (trainer · doodle · maths).
 *
 *  There are three other key surfaces — the concepts reader, BlockLab and the
 *  codeLab editor — and a board step had none of them. On trainer lessons the
 *  key line was smuggled into the bottom Tips strip ("Key idea: …"), so when
 *  that strip was switched off the key went with it. The key is not a tip: a
 *  teacher needs it while the child is on the board, which is exactly when the
 *  concepts reader is not on screen. */
export function TeacherKeyFab({ teaches, solution, note }: { teaches?: string; solution?: string; note?: string }) {
  const [open, setOpen] = useState(false);
  if (!teaches && !solution && !note) return null;
  return (
    <div className="absolute top-3 right-3 z-30">
      <div className="relative">
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Teacher key — the intended solution"
          title="Teacher key"
          className="w-11 h-11 rounded-full inline-flex items-center justify-center press-bounce transition-all"
          aria-expanded={open}
          aria-haspopup="dialog"
          style={{
            background: "linear-gradient(135deg, #8b5cf6, #7c3aed)", color: "white", border: "3px solid white",
            boxShadow: "0 6px 18px rgba(124,58,237,0.5), inset 0 -3px 0 rgba(0,0,0,0.18)",
          }}
        >
          <IconKey />
        </button>
        {open && (
          <div
            className="absolute right-0 top-full mt-2 w-[24rem] max-w-[80vw] rounded-2xl p-3 text-left z-30 overflow-y-auto"
            style={{ background: "var(--ctp-base)", border: "1px solid color-mix(in srgb, var(--ctp-mauve) 40%, transparent)", boxShadow: "0 16px 36px rgba(0,0,0,0.18)", maxHeight: "min(70vh, 520px)" }}
          >
            <div className="text-[13px] font-extrabold mb-2" style={{ color: "var(--ctp-mauve)" }}>Teacher key</div>
            <TeacherKeyCard teaches={teaches} solutionCode={solution} />
            {note && (
              <div className="mt-2 pt-2" style={{ borderTop: "1px solid #efe9fb" }}>
                <div className="text-[11px] font-extrabold mb-1" style={{ color: "#8a7aa8" }}>Why / watch for</div>
                <p className="text-[12.5px] leading-snug whitespace-pre-wrap" style={{ color: "#6b5f85", margin: 0 }}>{note}</p>
              </div>
            )}
            <div className="flex items-center justify-end mt-2">
              <button onClick={() => setOpen(false)} className="text-[12px] font-extrabold" style={{ color: "var(--ctp-overlay1)" }}>Got it</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function TeacherKeyCard({
  solutionBlocks, solutionCode, quiz, teaches, blocksHeight,
}: {
  solutionBlocks?: object;
  solutionCode?: string;
  quiz?: TeacherKeyQuizAnswer[];
  teaches?: string;
  blocksHeight?: number;
}) {
  if (!hasTeacherKey({ solutionBlocks, solutionCode, quiz, teaches })) return null;
  const hasSolution = !!(solutionBlocks || solutionCode || quiz?.length);
  const solutionLabel = solutionBlocks ? "BLOCK SOLUTION" : quiz?.length ? "QUIZ ANSWERS" : "CODE SOLUTION";
  return (
    <>
      {hasSolution && <Label>{solutionLabel}</Label>}
      {!hasSolution ? null : solutionBlocks ? (
        <TeacherKeyBlocks blocks={solutionBlocks} height={blocksHeight} />
      ) : solutionCode ? (
        <pre className="text-[12.5px] leading-snug whitespace-pre-wrap" style={{ color: "var(--ctp-text)", margin: 0, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>{solutionCode}</pre>
      ) : (
        quiz?.map((qa) => (
          <div key={qa.q} className="flex gap-2 text-[12.5px] leading-snug" style={{ color: "var(--ctp-text)", padding: "2px 0" }}>
            <span className="font-extrabold" style={{ color: "var(--ctp-mauve)", minWidth: 22 }}>Q{qa.q}</span>
            <span>{qa.label}</span>
          </div>
        ))
      )}
      {teaches && (
        <div className={hasSolution ? "mt-2.5 pt-2.5" : ""} style={hasSolution ? { borderTop: "1px solid color-mix(in srgb, var(--ctp-mauve) 22%, transparent)" } : undefined}>
          <Label>WHAT THIS TEACHES</Label>
          <p className="text-[12.5px] leading-snug" style={{ color: "var(--ctp-subtext0)", margin: 0 }}>{teaches}</p>
        </div>
      )}
    </>
  );
}
