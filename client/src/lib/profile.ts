// Gamification: avatars, XP, levels, badges. Reputation lives in the
// Zustand store; awards fire from `useStore.getState().awardXp(...)`.

// ── Avatars ───────────────────────────────────────────────────────
// Sprite sheet at /avatars-sprite.png is a 3x3 grid of 9 mascots
// generated via fal.ai nano-banana-pro (Catppuccin palette).
export type AvatarId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export const AVATARS: { id: AvatarId; name: string; emoji: string }[] = [
  { id: 0, name: "Hero",        emoji: "🦸" },
  { id: 1, name: "Wizard",      emoji: "🧙" },
  { id: 2, name: "Robot",       emoji: "🤖" },
  { id: 3, name: "Ninja",       emoji: "🥷" },
  { id: 4, name: "Astronaut",   emoji: "🧑‍🚀" },
  { id: 5, name: "Scientist",   emoji: "🧪" },
  { id: 6, name: "Cat Coder",   emoji: "🐱" },
  { id: 7, name: "Dragon",      emoji: "🐉" },
  { id: 8, name: "King Panda",  emoji: "🐼" },
];

/**
 * Inline-styles to render a single avatar by clipping the 3x3 sprite.
 * Use on a square div of any size — the sprite scales to 300% so each
 * cell shows full.
 */
export function avatarStyle(id: AvatarId): React.CSSProperties {
  const col = id % 3;
  const row = Math.floor(id / 3);
  return {
    backgroundImage: "url(/avatars-sprite.png)",
    backgroundSize: "300% 300%",
    backgroundPosition: `${col * 50}% ${row * 50}%`,
    backgroundRepeat: "no-repeat",
  };
}

// ── Sticker icon sprite (3x3 grid) ────────────────────────────────
// Generated via fal.ai nano-banana-pro — Gen-Z claymorphic 3D icons.
// Order: 0=code 1=image 2=video 3=design 4=info 5=ship 6=upload 7=chat 8=settings
export type StickerSlot =
  | "code" | "image" | "video"
  | "design" | "info" | "ship"
  | "upload" | "chat" | "settings";

const STICKER_INDEX: Record<StickerSlot, number> = {
  code: 0, image: 1, video: 2,
  design: 3, info: 4, ship: 5,
  upload: 6, chat: 7, settings: 8,
};

export function stickerStyle(slot: StickerSlot): React.CSSProperties {
  const i = STICKER_INDEX[slot];
  const col = i % 3;
  const row = Math.floor(i / 3);
  return {
    backgroundImage: "url(/icons-sprite.png)",
    backgroundSize: "300% 300%",
    backgroundPosition: `${col * 50}% ${row * 50}%`,
    backgroundRepeat: "no-repeat",
  };
}

// ── Status (Discord-style presence) ───────────────────────────────
export type Status = "online" | "idle" | "dnd" | "invisible";
export const STATUS_META: Record<Status, { label: string; color: string }> = {
  online:    { label: "Online",        color: "var(--ctp-green)" },
  idle:      { label: "Idle",          color: "var(--ctp-yellow)" },
  dnd:       { label: "Do Not Disturb", color: "var(--ctp-red)" },
  invisible: { label: "Invisible",     color: "var(--ctp-overlay0)" },
};

// ── XP + levels ───────────────────────────────────────────────────
// Curve: level = floor(sqrt(xp / 25))  →  0:0, 1:25, 2:100, 3:225, 4:400, 5:625, 6:900…
export function levelOf(xp: number): number {
  return Math.floor(Math.sqrt(xp / 25));
}
export function xpForLevel(level: number): number {
  return level * level * 25;
}
export function xpProgress(xp: number): { level: number; into: number; next: number; pct: number } {
  const level = levelOf(xp);
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const into = xp - base;
  const span = next - base;
  return { level, into, next: span, pct: span > 0 ? into / span : 0 };
}

// ── Badges ────────────────────────────────────────────────────────
export type BadgeId =
  | "first-image"
  | "first-video"
  | "first-pdf"
  | "first-code"
  | "first-project"
  | "ai-wizard"
  | "streak-3"
  | "level-5"
  | "level-10";

export const BADGES: Record<BadgeId, { name: string; emoji: string; description: string }> = {
  "first-image":   { name: "First Vision",   emoji: "🎨", description: "Generated your first AI image" },
  "first-video":   { name: "Director",       emoji: "🎬", description: "Generated your first AI video" },
  "first-pdf":     { name: "Published",      emoji: "📕", description: "Shipped your first PDF" },
  "first-code":    { name: "First Run",      emoji: "💻", description: "Ran your first code task" },
  "first-project": { name: "Shipper",        emoji: "🚀", description: "Completed your first project" },
  "ai-wizard":     { name: "AI Wizard",      emoji: "✨", description: "Used 10 AI assists" },
  "streak-3":      { name: "On Fire",        emoji: "🔥", description: "3-day coding streak" },
  "level-5":       { name: "Level 5",        emoji: "⭐", description: "Reached level 5" },
  "level-10":      { name: "Level 10",       emoji: "🌟", description: "Reached level 10" },
};

// ── XP award rules ────────────────────────────────────────────────
export const XP_AWARDS = {
  taskComplete:    25,
  projectComplete: 100,
  assetCreated:    5,
  codeRun:         5,
  aiAssist:        2,
  streakBonus:     50,
  quizCorrect:     5,   // each Quick-check question answered correctly
};

// ── Gamertag generator ────────────────────────────────────────────
export function generateTag(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

/** Strip non-alphanumeric, lowercase, truncate to ≤16 chars. */
export function sanitizeHandle(raw: string): string {
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 16);
  return cleaned || "coder";
}
