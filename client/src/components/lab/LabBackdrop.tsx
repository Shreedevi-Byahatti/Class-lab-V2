// ── LabBackdrop: lightweight ANIMATED lab-night scene (CSS/SVG) ─────────────
// v2 after review: the pure-sky version read as dull — the lab identity lives
// on the BENCH. This keeps the calm night sky and brings back illustrated
// glassware with gentle ambient motion, corners only, so the center column
// (the content) stays clean:
//   • left bench corner: erlenmeyer flask (pink, bubbling) + test-tube rack
//   • right bench corner: round flask on a stand over a flickering flame
//     (mauve, bubbling, steam wisps) + a green beaker
//   • neon shelf edge + soft under-glow across the bottom
// ~20 animated nodes, all transform/opacity; everything stops under
// prefers-reduced-motion (decoration — the educational-motion rule is about
// lessons, not wallpaper). Decorative: aria-hidden, pointer-events-none.

const TWINKLES: { top: string; left: string; delay: string; size: number }[] = [
  { top: "12%", left: "18%", delay: "0s",   size: 3 },
  { top: "22%", left: "72%", delay: "1.1s", size: 2 },
  { top: "8%",  left: "55%", delay: "2.3s", size: 2 },
  { top: "31%", left: "38%", delay: "0.6s", size: 3 },
  { top: "18%", left: "88%", delay: "1.8s", size: 2 },
  { top: "38%", left: "63%", delay: "3.6s", size: 3 },
  { top: "27%", left: "8%",  delay: "4.2s", size: 2 },
];

export function LabBackdrop() {
  return (
    <div aria-hidden className="lab-backdrop absolute inset-0 overflow-hidden pointer-events-none">
      {/* sky */}
      <div className="absolute inset-0"
        style={{ background: "linear-gradient(180deg, #0a0a14 0%, #11111b 42%, #181825 76%, #1e1e2e 100%)" }} />

      {/* faint nebulae */}
      <div className="absolute" style={{
        top: "-12%", right: "-8%", width: "55vw", height: "55vw",
        background: "radial-gradient(circle, rgba(203,166,247,0.09), transparent 62%)",
      }} />
      <div className="absolute" style={{
        top: "28%", left: "-14%", width: "48vw", height: "48vw",
        background: "radial-gradient(circle, rgba(137,180,250,0.07), transparent 60%)",
      }} />

      {/* stars (tiled, static) + a few twinklers + one rare comet */}
      <div className="lab-stars-a absolute inset-0" />
      <div className="lab-stars-b absolute inset-0" />
      {TWINKLES.map((t, i) => (
        <span key={i} className="lab-twinkle absolute rounded-full"
          style={{ top: t.top, left: t.left, width: t.size, height: t.size, animationDelay: t.delay }} />
      ))}
      <span className="lab-comet absolute" />

      {/* bench: soft under-glow + neon shelf edge */}
      <div className="absolute inset-x-0 bottom-0 h-[26vh]" style={{
        background:
          "radial-gradient(70% 130% at 50% 122%, rgba(203,166,247,0.18), transparent 70%)," +
          "linear-gradient(180deg, transparent, rgba(245,194,231,0.05) 55%, rgba(203,166,247,0.10))",
      }} />
      <div className="lab-shelf-edge absolute inset-x-0" />

      {/* glassware — corners only, so the content column stays clean */}
      <BenchLeft />
      <BenchRight />
    </div>
  );
}

/** Erlenmeyer flask (pink, bubbling) + test-tube rack. */
function BenchLeft() {
  return (
    <svg className="hidden md:block absolute" viewBox="0 0 250 190"
      style={{ left: "1.5vw", bottom: "4.5vh", height: "clamp(110px, 17vh, 175px)", width: "auto", opacity: 0.85 }}>
      <defs>
        <clipPath id="labL-flask">
          <path d="M104 26 h22 v46 l30 74 a10 10 0 0 1 -9 14 h-64 a10 10 0 0 1 -9 -14 l30 -74 z" />
        </clipPath>
      </defs>

      {/* erlenmeyer */}
      <path d="M104 26 h22 v46 l30 74 a10 10 0 0 1 -9 14 h-64 a10 10 0 0 1 -9 -14 l30 -74 z"
        fill="rgba(245,194,231,0.08)" stroke="rgba(205,214,244,0.28)" strokeWidth="2.5" />
      <g clipPath="url(#labL-flask)">
        {/* liquid */}
        <rect x="60" y="112" width="110" height="52" fill="rgba(245,194,231,0.30)" />
        <ellipse cx="115" cy="112" rx="55" ry="6" fill="rgba(245,194,231,0.38)" />
        {/* bubbles */}
        <circle className="lab-bub" cx="106" cy="150" r="3" fill="rgba(245,194,231,0.75)" style={{ animationDelay: "0s", animationDuration: "4.2s" }} />
        <circle className="lab-bub" cx="120" cy="154" r="2.2" fill="rgba(245,194,231,0.6)" style={{ animationDelay: "1.4s", animationDuration: "5s" }} />
        <circle className="lab-bub" cx="113" cy="148" r="1.8" fill="rgba(245,194,231,0.55)" style={{ animationDelay: "2.6s", animationDuration: "4.6s" }} />
      </g>
      {/* neck lip */}
      <rect x="99" y="20" width="32" height="7" rx="3.5" fill="rgba(205,214,244,0.20)" />

      {/* test-tube rack */}
      <g transform="translate(178, 92)">
        <rect x="-6" y="72" width="66" height="6" rx="3" fill="rgba(205,214,244,0.18)" />
        <rect x="0" y="0" width="14" height="70" rx="7" fill="rgba(166,227,161,0.22)" stroke="rgba(205,214,244,0.22)" strokeWidth="2" />
        <rect x="20" y="10" width="14" height="60" rx="7" fill="rgba(249,226,175,0.20)" stroke="rgba(205,214,244,0.22)" strokeWidth="2" />
        <rect x="40" y="4" width="14" height="66" rx="7" fill="rgba(137,180,250,0.22)" stroke="rgba(205,214,244,0.22)" strokeWidth="2" />
        {/* one tube softly glows */}
        <ellipse className="lab-pulse" cx="7" cy="52" rx="10" ry="16" fill="rgba(166,227,161,0.28)" />
      </g>
    </svg>
  );
}

/** Round flask on a stand over a flickering flame + green beaker. */
function BenchRight() {
  return (
    <svg className="hidden md:block absolute" viewBox="0 0 300 210"
      style={{ right: "1.5vw", bottom: "4.5vh", height: "clamp(120px, 18vh, 190px)", width: "auto", opacity: 0.85 }}>
      <defs>
        <clipPath id="labR-round">
          <circle cx="96" cy="118" r="46" />
        </clipPath>
      </defs>

      {/* steam wisps */}
      <path className="lab-steam" d="M92 34 q6 -10 0 -20" fill="none" stroke="rgba(205,214,244,0.4)" strokeWidth="3" strokeLinecap="round" style={{ animationDelay: "0s" }} />
      <path className="lab-steam" d="M104 30 q-6 -9 0 -18" fill="none" stroke="rgba(205,214,244,0.3)" strokeWidth="3" strokeLinecap="round" style={{ animationDelay: "2.1s" }} />

      {/* round flask + neck */}
      <rect x="86" y="38" width="20" height="34" rx="6" fill="rgba(203,166,247,0.08)" stroke="rgba(205,214,244,0.26)" strokeWidth="2.5" />
      <circle cx="96" cy="118" r="46" fill="rgba(203,166,247,0.09)" stroke="rgba(205,214,244,0.28)" strokeWidth="2.5" />
      <g clipPath="url(#labR-round)">
        <rect x="42" y="122" width="110" height="46" fill="rgba(203,166,247,0.32)" />
        <ellipse cx="96" cy="122" rx="48" ry="6" fill="rgba(203,166,247,0.40)" />
        <circle className="lab-bub" cx="88" cy="152" r="3" fill="rgba(203,166,247,0.8)" style={{ animationDelay: "0.6s", animationDuration: "4.4s" }} />
        <circle className="lab-bub" cx="102" cy="156" r="2.2" fill="rgba(203,166,247,0.65)" style={{ animationDelay: "2s", animationDuration: "5.2s" }} />
        <circle className="lab-bub" cx="95" cy="150" r="1.7" fill="rgba(203,166,247,0.55)" style={{ animationDelay: "3.4s", animationDuration: "4.8s" }} />
      </g>
      {/* stand */}
      <path d="M58 176 h76 M66 176 l10 -22 M126 176 l-10 -22" stroke="rgba(205,214,244,0.22)" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* flame under the flask */}
      <path className="lab-flame" d="M96 172 q-7 -8 0 -18 q7 10 0 18 z" fill="rgba(250,179,135,0.75)" />
      <path className="lab-flame" d="M96 171 q-3.5 -4.5 0 -10 q3.5 5.5 0 10 z" fill="rgba(249,226,175,0.9)" style={{ animationDelay: "0.25s" }} />

      {/* green beaker */}
      <g transform="translate(196, 96)">
        <path d="M0 0 h58 v76 a8 8 0 0 1 -8 8 h-42 a8 8 0 0 1 -8 -8 z"
          fill="rgba(166,227,161,0.08)" stroke="rgba(205,214,244,0.26)" strokeWidth="2.5" />
        <rect x="4" y="42" width="50" height="38" rx="6" fill="rgba(166,227,161,0.26)" />
        <ellipse cx="29" cy="44" rx="25" ry="4.5" fill="rgba(166,227,161,0.34)" />
        <circle className="lab-bub" cx="24" cy="70" r="2.4" fill="rgba(166,227,161,0.7)" style={{ animationDelay: "1.2s", animationDuration: "5.6s" }} />
        {/* graduation marks */}
        <path d="M8 16 h12 M8 28 h12" stroke="rgba(205,214,244,0.2)" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}
