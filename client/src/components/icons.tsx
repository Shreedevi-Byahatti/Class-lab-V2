// Discord-style compound SVG icon set. Two-tone: filled body + outlined detail.
// Centralized so every surface uses the same iconography.

const STROKE = 2;

type Props = { size?: number; className?: string };

function Wrap({ size = 18, className, children }: Props & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      style={{ flexShrink: 0 }}
    >
      {children}
    </svg>
  );
}

/* ── Brand mark ──────────────────────────────────────────────────── */

export function IconLogo(p: Props) {
  return (
    <Wrap {...p}>
      <path
        d="M9 2h6v6.5l4 5.5a3 3 0 0 1 0 4 4 4 0 0 1-4 4H9a4 4 0 0 1-4-4 3 3 0 0 1 0-4l4-5.5V2z"
        fill="currentColor"
        opacity="0.25"
      />
      <path
        d="M9 2h6v6.5l4 5.5a3 3 0 0 1 0 4 4 4 0 0 1-4 4H9a4 4 0 0 1-4-4 3 3 0 0 1 0-4l4-5.5V2z"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      <line x1="9" y1="2" x2="15" y2="2" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <circle cx="11" cy="17" r="1.4" fill="currentColor" />
      <circle cx="14" cy="14.5" r="0.9" fill="currentColor" />
    </Wrap>
  );
}

/* ── Tool icons ──────────────────────────────────────────────────── */

export function IconImage(p: Props) {
  return (
    <Wrap {...p}>
      <rect x="3" y="3" width="18" height="18" rx="2.5" fill="currentColor" opacity="0.2" />
      <rect x="3" y="3" width="18" height="18" rx="2.5" stroke="currentColor" strokeWidth={STROKE} />
      <circle cx="8.5" cy="9" r="1.8" fill="currentColor" />
      <path
        d="m3 18 5-5 4 4 5-7 4 6v3z"
        fill="currentColor"
        opacity="0.5"
      />
      <path
        d="m3 18 5-5 4 4 5-7 4 6"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
    </Wrap>
  );
}

export function IconVideo(p: Props) {
  return (
    <Wrap {...p}>
      <rect x="2" y="6" width="14" height="12" rx="2.5" fill="currentColor" opacity="0.2" />
      <rect x="2" y="6" width="14" height="12" rx="2.5" stroke="currentColor" strokeWidth={STROKE} />
      <path
        d="m22 8-5 4 5 4z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      <circle cx="6" cy="10" r="1" fill="currentColor" />
    </Wrap>
  );
}

export function IconDesign(p: Props) {
  return (
    <Wrap {...p}>
      <path
        d="M12 2c5.5 0 10 4 10 9 0 4-3 6-5.5 6h-1.5c-1 0-1.5.7-1 1.7s.5 3.3-2 3.3C6 22 2 17.5 2 12S6.5 2 12 2z"
        fill="currentColor"
        opacity="0.25"
      />
      <path
        d="M12 2c5.5 0 10 4 10 9 0 4-3 6-5.5 6h-1.5c-1 0-1.5.7-1 1.7s.5 3.3-2 3.3C6 22 2 17.5 2 12S6.5 2 12 2z"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      <circle cx="7" cy="11" r="1.3" fill="currentColor" />
      <circle cx="11" cy="6.5" r="1.3" fill="currentColor" />
      <circle cx="16" cy="9" r="1.3" fill="currentColor" />
    </Wrap>
  );
}

export function IconCode(p: Props) {
  return (
    <Wrap {...p}>
      <rect x="2" y="3" width="20" height="14" rx="2.5" fill="currentColor" opacity="0.2" />
      <rect x="2" y="3" width="20" height="14" rx="2.5" stroke="currentColor" strokeWidth={STROKE} />
      <line x1="8" y1="21" x2="16" y2="21" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <line x1="12" y1="17" x2="12" y2="21" stroke="currentColor" strokeWidth={STROKE} />
      <polyline
        points="9.5 8 7 10 9.5 12"
        stroke="currentColor"
        strokeWidth={STROKE}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points="14.5 8 17 10 14.5 12"
        stroke="currentColor"
        strokeWidth={STROKE}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Wrap>
  );
}

export function IconUpload(p: Props) {
  return (
    <Wrap {...p}>
      <path
        d="M17 18a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.16 12 4.5 4.5 0 0 0 7 18h2"
        fill="currentColor"
        opacity="0.25"
      />
      <path
        d="M17 18a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.16 12 4.5 4.5 0 0 0 7 18h2"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <polyline
        points="9 14 12 11 15 14"
        stroke="currentColor"
        strokeWidth={STROKE}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="12" y1="11" x2="12" y2="21" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
    </Wrap>
  );
}

export function IconBoard(p: Props) {
  return (
    <Wrap {...p}>
      <rect x="3" y="3" width="18" height="13" rx="2.5" fill="currentColor" opacity="0.2" />
      <rect x="3" y="3" width="18" height="13" rx="2.5" stroke="currentColor" strokeWidth={STROKE} />
      <path
        d="M7 10c1.2-1.4 2.4-1.4 3.6 0s2.4 1.4 3.6 0 2.4-1.4 3.6 0"
        stroke="currentColor"
        strokeWidth={1.6}
        fill="none"
        strokeLinecap="round"
      />
      <line x1="6" y1="20" x2="18" y2="20" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <line x1="8" y1="16" x2="8" y2="20" stroke="currentColor" strokeWidth={1.4} />
      <line x1="16" y1="16" x2="16" y2="20" stroke="currentColor" strokeWidth={1.4} />
    </Wrap>
  );
}

/* ── Header / utility icons ──────────────────────────────────────── */

export function IconChat(p: Props) {
  return (
    <Wrap {...p}>
      <path
        d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"
        fill="currentColor"
        opacity="0.2"
      />
      <path
        d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="9" cy="12" r="1" fill="currentColor" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <circle cx="15" cy="12" r="1" fill="currentColor" />
    </Wrap>
  );
}

export function IconGear(p: Props) {
  return (
    <Wrap {...p}>
      <circle cx="12" cy="12" r="3.2" fill="currentColor" opacity="0.5" />
      <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth={STROKE} />
      <path
        d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 9 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Wrap>
  );
}

export function IconClose(p: Props) {
  return (
    <Wrap {...p}>
      <line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
    </Wrap>
  );
}

export function IconPlay(p: Props) {
  return (
    <Wrap {...p}>
      <polygon points="6 4 20 12 6 20 6 4" fill="currentColor" />
    </Wrap>
  );
}

export function IconSparkle(p: Props) {
  return (
    <Wrap {...p}>
      <path
        d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z"
        fill="currentColor"
      />
    </Wrap>
  );
}

/* ── File-kind icons ─────────────────────────────────────────────── */

export function IconKind({ kind, size, className }: Props & { kind: string }) {
  switch (kind) {
    case "image":    return <IconImage size={size} className={className} />;
    case "video":    return <IconVideo size={size} className={className} />;
    case "code":     return <IconCode size={size} className={className} />;
    case "design":   return <IconDesign size={size} className={className} />;
    case "audio":    return (
      <Wrap size={size} className={className}>
        <path d="M9 18V5l12-2v13" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="6" cy="18" r="3" fill="currentColor" opacity="0.5" />
        <circle cx="6" cy="18" r="3" stroke="currentColor" strokeWidth={STROKE} />
        <circle cx="18" cy="16" r="3" fill="currentColor" opacity="0.5" />
        <circle cx="18" cy="16" r="3" stroke="currentColor" strokeWidth={STROKE} />
      </Wrap>
    );
    case "pdf":      return (
      <Wrap size={size} className={className}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="currentColor" opacity="0.25" />
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth={STROKE} strokeLinejoin="round" />
        <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth={STROKE} fill="none" strokeLinejoin="round" />
        <text x="12" y="17" textAnchor="middle" fontSize="6" fontWeight="700" fill="currentColor" fontFamily="monospace">PDF</text>
      </Wrap>
    );
    default:         return (
      <Wrap size={size} className={className}>
        <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" fill="currentColor" opacity="0.25" />
        <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" stroke="currentColor" strokeWidth={STROKE} strokeLinejoin="round" />
        <polyline points="13 2 13 9 20 9" stroke="currentColor" strokeWidth={STROKE} fill="none" strokeLinejoin="round" />
      </Wrap>
    );
  }
}
