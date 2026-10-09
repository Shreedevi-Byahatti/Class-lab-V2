/**
 * The human-check gate — the product's core interaction, as a pure reducer.
 *
 *   drawing → machine guess → a PERSON chooses:
 *     Use this guess · Not what I drew (→ pick the intended group) · Neither group
 *     · ❌ It's wrong (Lesson 8: a caught wrong guess; nothing moves)
 *   Only an explicit confirmation EMITS a checked label to the child's
 *   program. "Neither" and "It's wrong" emit nothing and preserve the world. "Check my code"
 *   emits a labelled TEST event with no model involved, badged as such.
 *
 * Truth rules enforced HERE, before anything reaches the worker:
 *   - a new stroke on the test pad clears the old guess (no stale guess);
 *   - a guess can be confirmed once (no double fire);
 *   - nothing emits while the program is not listening (GO not pressed);
 *   - the intended label is never part of the guess input — it appears only
 *     AFTER the guess, as the correction the person chose.
 */

export type GateGuess = { id: string; label: string };

export type GateState = {
  guess: GateGuess | null;
  consumed: boolean;
  listening: boolean;
  busy: boolean;
};

export const GATE_INITIAL: GateState = { guess: null, consumed: false, listening: false, busy: false };

export type GateAction =
  | { type: "strokes-changed" }
  | { type: "guessed"; id: string; label: string }
  | { type: "confirm-use"; truth?: string | null }
  | { type: "confirm-relabel"; label: string }
  | { type: "neither"; truth?: string | null }
  | { type: "reject"; truth?: string | null }
  | { type: "codecheck"; label: string }
  | { type: "listening"; on: boolean }
  | { type: "busy"; on: boolean }
  | { type: "reset" };

export type GateEmit = { label: string; source: "model" | "human" | "codecheck" };

export type GateJudgment = {
  guessId: string;
  returned: string;
  outcome: "matches" | "not-what-i-drew" | "neither";
  corrected: string | null;
};

export type GateResult = {
  state: GateState;
  emit: GateEmit | null;
  judgment: GateJudgment | null;
  /** why nothing emitted when the person did confirm */
  blocked?: "no-guess" | "already-used" | "not-listening" | "busy" | "incorrect-judgment";
};

export function reduceGate(s: GateState, a: GateAction): GateResult {
  const none = (state: GateState, blocked?: GateResult["blocked"]): GateResult => ({ state, emit: null, judgment: null, ...(blocked ? { blocked } : {}) });
  switch (a.type) {
    case "reset":
      return none({ ...GATE_INITIAL, listening: s.listening });
    case "listening":
      return none({ ...s, listening: a.on });
    case "busy":
      return none({ ...s, busy: a.on });
    case "strokes-changed":
      return none({ ...s, guess: null, consumed: false });
    case "guessed":
      return none({ ...s, guess: { id: a.id, label: a.label }, consumed: false });
    case "confirm-use":
    case "confirm-relabel":
    case "reject":
    case "neither": {
      if (!s.guess) return none(s, "no-guess");
      if (s.consumed) return none(s, "already-used");
      const g = s.guess;
      // Known sample truth validates the human check; it never enters classification.
      // Unknown freehand drawings still rely on the learner's judgment.
      if (a.type !== "confirm-relabel" && a.truth !== undefined) {
        const valid = a.type === "confirm-use" ? a.truth === g.label
          : a.type === "neither" ? a.truth === null
          : a.truth !== g.label;
        if (!valid) return none(s, "incorrect-judgment");
      }
      const judgment: GateJudgment =
        a.type === "confirm-use" ? { guessId: g.id, returned: g.label, outcome: "matches", corrected: null }
        : a.type === "confirm-relabel" ? { guessId: g.id, returned: g.label, outcome: "not-what-i-drew", corrected: a.label }
        : a.type === "reject" ? { guessId: g.id, returned: g.label, outcome: "not-what-i-drew", corrected: null }
        : { guessId: g.id, returned: g.label, outcome: "neither", corrected: null };
      const state: GateState = { ...s, consumed: true };
      // a caught wrong guess: recorded, and the world does not move
      if (a.type === "neither" || a.type === "reject") return { state, emit: null, judgment };
      if (s.busy) return { state, emit: null, judgment, blocked: "busy" };
      if (!s.listening) return { state, emit: null, judgment, blocked: "not-listening" };
      const label = a.type === "confirm-use" ? g.label : (a as { label: string }).label;
      return { state, emit: { label, source: a.type === "confirm-use" ? "model" : "human" }, judgment };
    }
    case "codecheck": {
      if (s.busy) return none(s, "busy");
      if (!s.listening) return none(s, "not-listening");
      return { state: s, emit: { label: a.label, source: "codecheck" }, judgment: null };
    }
  }
}

/** The message a checked label travels as, worker-side (`registerWhen(...)`). */
export function checkedMessage(label: string): string {
  return `checked:${label}`;
}
