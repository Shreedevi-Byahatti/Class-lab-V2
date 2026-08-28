/* ── RecipeCard, "Nonna's Secret" concept card (the theory content design) ──
 *  The constant theme for every theory slide in the pizza lesson: a warm cream
 *  recipe card with a red-white checkered strip, "Nonna's Secret #N", the concept
 *  name, the CODED fraction diagram + the triple (pizza · bar · word · symbol),
 *  a warm sentence, and 2–3 "recipe-step" bullets. Data-driven from the lesson
 *  JSON so authoring stays cheap. Math diagrams are always coded + exact. */
import { EqualPartsPizza, FractionBar, CompareRow, FD } from "@/lib/fractions/FractionDiagrams";

export type RecipeDiagram =
  | { kind: "pizza"; n: number; shaded?: number; eaten?: number }
  | { kind: "bar"; n: number; m: number }
  | { kind: "compare"; a: { n: number; m?: number }; b: { n: number; m?: number } };

export type RecipeCardData = {
  secretNo?: number;
  title: string;
  text?: string;
  points?: string[];
  word?: string; // "one half"
  symbol?: string; // "1/2"
  diagram?: RecipeDiagram;
};

/** small stacked fraction (num over den with a bar) */
function MiniFraction({ symbol }: { symbol: string }) {
  const [num, den] = symbol.includes("/") ? symbol.split("/") : [symbol, ""];
  if (!den) return <span style={{ fontSize: 40, fontWeight: 900, color: "#b45309" }}>{symbol}</span>;
  return (
    <span className="inline-flex flex-col items-center justify-center" style={{ lineHeight: 1, color: "#b45309" }}>
      <span style={{ fontSize: 34, fontWeight: 900, borderBottom: "4px solid #ea7a2a", padding: "0 8px 3px" }}>{num}</span>
      <span style={{ fontSize: 34, fontWeight: 900, padding: "3px 8px 0" }}>{den}</span>
    </span>
  );
}

function DiagramTriple({ diagram, word, symbol }: { diagram?: RecipeDiagram; word?: string; symbol?: string }) {
  if (!diagram) return null;
  if (diagram.kind === "compare") {
    return (
      <div className="flex flex-col items-center gap-2 my-2">
        <CompareRow a={diagram.a} b={diagram.b} width={280} />
      </div>
    );
  }
  if (diagram.kind === "bar") {
    return (
      <div className="flex items-center justify-center gap-4 my-2">
        <FractionBar n={diagram.n} m={diagram.m} width={260} showLabel={false} />
        {symbol && <MiniFraction symbol={symbol} />}
      </div>
    );
  }
  // pizza, the full triple: pizza (area) + bar (linear) + symbol + word
  const shaded = diagram.shaded ?? 0;
  return (
    <div className="flex items-center justify-center gap-4 my-2 flex-wrap">
      <EqualPartsPizza n={diagram.n} shaded={shaded} size={132} labelParts={diagram.n <= 4} />
      <div className="flex flex-col items-center gap-2">
        <FractionBar n={diagram.n} m={shaded} width={190} showLabel={false} />
        {symbol && <MiniFraction symbol={symbol} />}
        {word && <div style={{ fontSize: 15, fontWeight: 800, fontStyle: "italic", color: FD.ink }}>“{word}”</div>}
      </div>
    </div>
  );
}

export function RecipeCard({ secretNo, title, text, points, word, symbol, diagram }: RecipeCardData) {
  return (
    <div className="relative w-full max-w-[600px] mx-auto rounded-[20px] overflow-hidden" style={{ background: "#fff7e6", border: "2px solid #e7d7b2", boxShadow: "0 10px 30px rgba(90,45,12,0.25)" }}>
      {/* red-white checkered top strip */}
      <div style={{ height: 14, background: "repeating-linear-gradient(45deg, #d94f43 0 10px, #fff 10px 20px)", opacity: 0.9 }} />
      <div className="px-6 pt-3 pb-5">
        <div className="flex items-center gap-2 mb-1">
          <span aria-hidden>👵</span>
          <span className="text-[11px] font-extrabold uppercase tracking-widest" style={{ color: "#c0392b" }}>
            Nonna's Secret{secretNo ? ` #${secretNo}` : ""}
          </span>
        </div>
        <h3 className="text-[26px] font-extrabold leading-tight" style={{ color: "#5a2d0c" }}>{title}</h3>

        <DiagramTriple diagram={diagram} word={word} symbol={symbol} />

        {text && <p className="text-[15px] font-semibold mt-1" style={{ color: "#3a2417", lineHeight: 1.5 }}>{text}</p>}

        {points && points.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1.5">
            {points.map((p, i) => (
              <li key={i} className="flex items-start gap-2 text-[14px] font-semibold" style={{ color: "#5a2d0c" }}>
                <span aria-hidden style={{ color: "#ea7a2a" }}>🍕</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
