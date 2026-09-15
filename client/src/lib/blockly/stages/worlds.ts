/**
 * The six supplied worlds and their twelve small actions — data + a pure
 * reducer, importable by node (scripts/doodle-check.ts) as well as by the
 * WorldStage. Art is NOT here: scenes are CSS gradients + emoji props until
 * generated backgrounds land via `WorldConfig.art`.
 *
 * The child chooses two DIFFERENT worlds and one action each; the scenery is
 * ClassLab's and is credited as such — the child is never credited with it.
 */
import type { ActionId, WorldId } from "../../doodle/types";

export type WorldDef = {
  id: WorldId;
  label: string;
  emoji: string;
  /** sky gradient top → bottom, ground colour */
  sky: [string, string];
  ground: string;
  /** resting props (emoji, x%, y%) */
  props: { emoji: string; x: number; y: number; size?: number }[];
  actions: [ActionId, ActionId];
};

export type ActionDef = {
  id: ActionId;
  label: string;
  emoji: string;
  world: WorldId;
  /** how long the animation plays (the worker awaits it) */
  ms: number;
  /** css keyframe name the stage plays (prefixed world-) */
  anim: string;
};

export const WORLD_ORDER: WorldId[] = ["ocean", "space", "garden", "castle", "jungle", "snow"];

export const WORLDS: Record<WorldId, WorldDef> = {
  ocean:  { id: "ocean",  label: "Ocean",  emoji: "🌊", sky: ["#7fd3ff", "#1b7fbf"], ground: "#0f5c8f", props: [{ emoji: "🐚", x: 18, y: 88 }, { emoji: "🪸", x: 72, y: 86, size: 1.4 }, { emoji: "🐠", x: 60, y: 40 }], actions: ["fish-swim", "bubbles-rise"] },
  space:  { id: "space",  label: "Space",  emoji: "🚀", sky: ["#0b1030", "#22195e"], ground: "#3a3550", props: [{ emoji: "🪐", x: 76, y: 22, size: 1.5 }, { emoji: "⭐", x: 20, y: 18 }, { emoji: "🌕", x: 50, y: 12 }], actions: ["rocket-launch", "stars-twinkle"] },
  garden: { id: "garden", label: "Garden", emoji: "🌷", sky: ["#bfe9ff", "#e9f7d9"], ground: "#5aa84a", props: [{ emoji: "🌳", x: 14, y: 78, size: 1.8 }, { emoji: "🌻", x: 82, y: 84 }, { emoji: "☀️", x: 84, y: 14 }], actions: ["flower-bloom", "butterfly-flutter"] },
  castle: { id: "castle", label: "Castle", emoji: "🏰", sky: ["#ffd9a8", "#ffb27a"], ground: "#8b6a4a", props: [{ emoji: "🏰", x: 50, y: 74, size: 2.6 }, { emoji: "⛰️", x: 12, y: 80, size: 1.4 }, { emoji: "☁️", x: 78, y: 16 }], actions: ["flag-wave", "door-open"] },
  jungle: { id: "jungle", label: "Jungle", emoji: "🌴", sky: ["#8fd18a", "#3f8a3f"], ground: "#2f5e2a", props: [{ emoji: "🌴", x: 16, y: 78, size: 1.9 }, { emoji: "🌴", x: 84, y: 80, size: 1.6 }, { emoji: "🦜", x: 60, y: 30 }], actions: ["monkey-swing", "leaves-rustle"] },
  snow:   { id: "snow",   label: "Snow",   emoji: "❄️", sky: ["#dfeeff", "#a9c9ea"], ground: "#f4f8ff", props: [{ emoji: "🌲", x: 18, y: 78, size: 1.6 }, { emoji: "⛄", x: 74, y: 82, size: 1.5 }, { emoji: "🏔️", x: 50, y: 60, size: 1.4 }], actions: ["snow-fall", "snowman-wave"] },
};

export const ACTIONS: Record<ActionId, ActionDef> = {
  "fish-swim":         { id: "fish-swim",         label: "fish swim",         emoji: "🐟", world: "ocean",  ms: 1800, anim: "world-swim" },
  "bubbles-rise":      { id: "bubbles-rise",      label: "bubbles rise",      emoji: "🫧", world: "ocean",  ms: 1600, anim: "world-rise" },
  "rocket-launch":     { id: "rocket-launch",     label: "rocket launch",     emoji: "🚀", world: "space",  ms: 1800, anim: "world-launch" },
  "stars-twinkle":     { id: "stars-twinkle",     label: "stars twinkle",     emoji: "✨", world: "space",  ms: 1600, anim: "world-twinkle" },
  "flower-bloom":      { id: "flower-bloom",      label: "flower opens",      emoji: "🌸", world: "garden", ms: 1600, anim: "world-bloom" },
  "butterfly-flutter": { id: "butterfly-flutter", label: "butterfly flutters", emoji: "🦋", world: "garden", ms: 1800, anim: "world-flutter" },
  "flag-wave":         { id: "flag-wave",         label: "flag waves",        emoji: "🚩", world: "castle", ms: 1600, anim: "world-wave" },
  "door-open":         { id: "door-open",         label: "door opens",        emoji: "🚪", world: "castle", ms: 1400, anim: "world-open" },
  "monkey-swing":      { id: "monkey-swing",      label: "monkey swings",     emoji: "🐒", world: "jungle", ms: 1800, anim: "world-swing" },
  "leaves-rustle":     { id: "leaves-rustle",     label: "leaves sway",       emoji: "🍃", world: "jungle", ms: 1600, anim: "world-rustle" },
  "snow-fall":         { id: "snow-fall",         label: "snow falls",        emoji: "❄️", world: "snow",   ms: 1800, anim: "world-fall" },
  "snowman-wave":      { id: "snowman-wave",      label: "penguin waddles",   emoji: "🐧", world: "snow",   ms: 1600, anim: "world-waddle" },
};

export const ACTION_ORDER = WORLD_ORDER.flatMap((w) => WORLDS[w].actions);

export function isWorldId(x: string): x is WorldId { return x in WORLDS; }
export function isActionId(x: string): x is ActionId { return x in ACTIONS; }

/* ── pure world state, for the stage AND the proof harness ─────────────── */
export type WorldState = {
  world: WorldId | null;
  playing: ActionId | null;
  /** human-readable trace, one line per thing that happened */
  trace: string[];
  /** a "that action isn't in this world" note, cleared by the next event */
  note: string | null;
  opened: boolean;
  played: boolean;
};

export const WORLD_INITIAL: WorldState = { world: null, playing: null, trace: [], note: null, opened: false, played: false };

export type WorldEvent =
  | { kind: "event"; label: string; source: "model" | "human" | "codecheck" }
  | { kind: "open"; world: string }
  | { kind: "play"; action: string }
  | { kind: "reset" };

export function applyWorldEvent(s: WorldState, ev: WorldEvent): WorldState {
  switch (ev.kind) {
    case "reset":
      return { ...WORLD_INITIAL };
    case "event":
      return { ...s, note: null, trace: [...s.trace, `${ev.source === "codecheck" ? "🧪 code check" : "✅ checked"}: ${ev.label}`] };
    case "open": {
      if (!isWorldId(ev.world)) return { ...s, note: `No world called ${ev.world}`, trace: [...s.trace, `⚠️ unknown world ${ev.world}`] };
      return { ...s, world: ev.world, playing: null, opened: true, note: null, trace: [...s.trace, `🌍 world: ${WORLDS[ev.world].label}`] };
    }
    case "play": {
      if (!isActionId(ev.action)) return { ...s, note: `No action called ${ev.action}`, trace: [...s.trace, `⚠️ unknown action ${ev.action}`] };
      const a = ACTIONS[ev.action];
      if (s.world === null) return { ...s, note: "Open a world first", trace: [...s.trace, `⚠️ ${a.label}: no world is open`] };
      if (a.world !== s.world) {
        return { ...s, note: `${a.emoji} ${a.label} isn't in ${WORLDS[s.world].label}`, trace: [...s.trace, `⚠️ ${a.label} isn't in ${WORLDS[s.world].label}`] };
      }
      return { ...s, playing: ev.action, played: true, note: null, trace: [...s.trace, `🎬 ${a.label}`] };
    }
  }
}
