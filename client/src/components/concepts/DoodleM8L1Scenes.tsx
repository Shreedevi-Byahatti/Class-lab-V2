/**
 * Teach the Machine Lesson 1: three learning slides as ANNOTATED SCENES (Suneet 2026-11-15: "these are good").
 * The lesson's own art fills the slide and a few crayon arrows, one word each, point at exactly the idea.
 * Never a box, card or button on top: a learning slide is the world, a board is the white workbench.
 *
 * Marks are drawn on the art's own 1376 x 768 grid, so they stay on the thing they point at at any size.
 * A slide with a teacher-held reveal shows the scene bare first and draws its marks on the reveal.
 */
import type { ReactNode } from "react";
import { px } from "./stage";
import { OptImage } from "@/components/shared/OptImage";
import { Hand, SIGN_COLOR, type SignKind } from "./DoodleM8L1Diagrams";

const ART_W = 1376, ART_H = 768;
const ORANGE = "#f97316", PURPLE = "#7c3aed", GREEN = "#15803d";

/** the scene: the art at the slide's width, its marks on top on the art's own grid */
function Scene({ src, label, children, width = 760 }: { src: string; label: string; children?: ReactNode; width?: number }) {
  return (
    <span className="relative block shrink-0 overflow-hidden" style={{ width: px(width), aspectRatio: `${ART_W} / ${ART_H}`, borderRadius: 14 }}>
      <OptImage src={src} alt={label} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      {children ? <svg viewBox={`0 0 ${ART_W} ${ART_H}`} aria-hidden className="absolute inset-0 w-full h-full" style={{ pointerEvents: "none" }}>{children}</svg> : null}
    </span>
  );
}

/** a crayon arrow: a curved stroke and an open head, in the label's colour */
const Arrow = ({ d, head, color, w = 7 }: { d: string; head: string; color: string; w?: number }) => (
  <g fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round"><path d={d} /><path d={head} /></g>
);
/** a one-word label with a white halo, so it reads on any part of the picture */
const Word = ({ x, y, color, size = 50, anchor = "start", children }: { x: number; y: number; color: string; size?: number; anchor?: "start" | "middle" | "end"; children: ReactNode }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily="Inter, system-ui, sans-serif" fontWeight={800} fontSize={size} fill={color}
    stroke="#ffffff" strokeWidth={size * 0.24} strokeLinejoin="round" paintOrder="stroke">{children}</text>
);

/* ── step 2 · How did you learn what a dog is? (new art, the approved cast) ── */
function SceneDogs({ revealed }: { revealed?: boolean; projectId?: string }) {
  return (
    <Scene src="/tiny/doodle/m8l1/dogs-park.jpg" label="At the park, a grown-up crouches beside the beanie boy and points at three different dogs walking past: a big golden dog, a small spotty dog and a fluffy black dog">
      {revealed ? <>
        {/* what she says, each time a dog walks past */}
        <Word x={640} y={150} color={PURPLE} size={64}>“dog!”</Word>
        <Arrow d="M700 168 C 690 230, 670 290, 655 335" head="M640 316 L 654 340 L 674 322" color={PURPLE} />
        {/* three different dogs, one word */}
        <Word x={1040} y={205} color={ORANGE} anchor="middle">a dog</Word>
        <Word x={990} y={738} color={ORANGE} anchor="middle">a dog</Word>
        <Word x={1250} y={738} color={ORANGE} anchor="middle">a dog</Word>
      </> : null}
    </Scene>
  );
}

/* ── step 2 · That is an example (drawings-with-names) ── */
function SceneExample() {
  return (
    <Scene src="/tiny/doodle/m8l1/drawings-with-names.jpg" label="Two classmates hold up named drawings beside the picture AI box: a circle with its name tag and a triangle with its name tag">
      {/* the circle paper */}
      <Arrow d="M150 668 C 170 640, 195 615, 215 590" head="M193 596 L 217 586 L 220 612" color={ORANGE} w={8} />
      <Word x={40} y={722} color={ORANGE} size={56}>a picture</Word>
      {/* its tag */}
      <Arrow d="M560 300 C 470 300, 420 350, 395 395" head="M394 372 L 393 398 L 416 388" color={PURPLE} />
      <Word x={470} y={282} color={PURPLE} size={52}>its right name</Word>
      {/* the triangle girl's: the whole thing */}
      <path d="M985 380 C 960 470, 975 560, 1005 610 M1250 380 C 1275 470, 1262 560, 1240 610" fill="none" stroke={GREEN} strokeWidth={7} strokeLinecap="round" />
      <Word x={1000} y={672} color={GREEN} size={52}>= an example</Word>
    </Scene>
  );
}

/* ── step 4 · A new drawing, then how to check it (what-will-it-say): ONE slide for the story beat and the
 *  check, so the picture is not shown twice in a row. Before the reveal the class guesses what it will say; the
 *  reveal puts its answer on its screen, draws the three marks and brings in the signs. ── */
function SceneCheck({ revealed }: { revealed?: boolean; projectId?: string }) {
  const signs: [SignKind, string][] = [["check", "Fits"], ["cross", "Does not fit"], ["wave", "Not sure"]];
  return (
    <span className="flex flex-col items-center" style={{ gap: px(12) }}>
      <Scene src="/tiny/doodle/m8l1/what-will-it-say.jpg" label={revealed ? "A girl holds up a new circle drawing to the picture AI box; its screen says Circle" : "A girl holds up a new circle drawing to the picture AI box; its screen is blank"} width={700}>
        {revealed ? <>
        {/* its answer, on its own screen */}
        <rect x={752} y={424} width={164} height={160} rx={26} fill="#eff6ff" stroke="#3b82f6" strokeWidth={6} />
        <text x={834} y={494} textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight={700} fontSize={24} fill="#64748b">It says</text>
        <text x={834} y={538} textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight={800} fontSize={36} fill="#1e1b4b">Circle</text>
        <Arrow d="M400 160 C 450 190, 470 260, 465 330" head="M447 312 L 466 336 L 484 312" color={ORANGE} />
        <Word x={70} y={130} color={ORANGE} size={52}>1 · look at it</Word>
        {/* under the screen, on the table: above it sit the boys' faces */}
        <Arrow d="M1000 640 C 975 625, 950 610, 930 596" head="M934 620 L 928 594 L 954 590" color={PURPLE} />
        <Word x={960} y={700} color={PURPLE} size={52}>2 · its answer</Word>
        <Word x={600} y={725} color={GREEN} size={56} anchor="middle">3 · does it fit?</Word>
        </> : null}
      </Scene>
      {/* the signs come with the check; their row keeps its height so the scene does not jump */}
      <span className="flex items-end justify-center" style={{ gap: px(40), visibility: revealed ? "visible" : "hidden" }}>
        {signs.map(([kind, word]) => (
          <span key={kind} className="flex flex-col items-center" style={{ gap: 2 }}>
            <Hand kind={kind} size={40} />
            <span className="font-extrabold" style={{ fontSize: 15, color: SIGN_COLOR[kind] }}>{word}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

export const DOODLE_M8L1_SCENE_DIAGRAMS = {
  "m8l1-scene-dogs": SceneDogs,
  "m8l1-scene-example": SceneExample,
  "m8l1-scene-check": SceneCheck,
};
