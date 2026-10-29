// The child's own choices on a step (a character-sheet form, World Cup's player
// and club pickers), read from the saved character sheet. Its own file so the
// pure helpers in PeekWorkViews stay free of the game's sprite code.
import { CLUB_KEEPER_POSE, FootballSprite, STRIKER_POSE, type FbSheetKey } from "@/lib/blockly/stages/footballScene";
import type { ChoiceField } from "./PeekWorkViews";

/** The sprite sheets the World Cup pickers offer (typed against the scene's own keys). */
const SHEETS: readonly FbSheetKey[] = ["striker", "strikerGirl", "strikerChampion", "strikerGirlChampion", "keeper", "keeperMira", "keeperFox", "keeperBolt", "defender"];
const isSheet = (v: string): v is FbSheetKey => (SHEETS as readonly string[]).includes(v);

export function ChoicesView({ fields, sheet }: { fields: ChoiceField[]; sheet: Record<string, string> | undefined }) {
  return (
    <div className="rounded-lg p-3" style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }} data-testid="peek-choices">
      <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "var(--ctp-subtext0)" }}>Their choices</div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {fields.map((f) => {
          const v = sheet?.[f.key];
          return (
            <div key={f.key} className="flex flex-col gap-1">
              <span className="text-[11px]" style={{ color: "var(--ctp-subtext0)" }}>{f.label}</span>
              {!v ? (
                <span className="text-[12px] italic" style={{ color: "var(--ctp-overlay0)" }}>not chosen yet</span>
              ) : f.kind === "colour" ? (
                <span className="flex items-center gap-1.5 text-[12px]" style={{ color: "var(--ctp-text)" }}>
                  <span style={{ width: 16, height: 16, borderRadius: 4, background: v, border: "1px solid var(--ctp-surface1)" }} />
                  {v}
                </span>
              ) : f.kind === "striker" && isSheet(v) ? (
                <FootballSprite sheet={v} pose={STRIKER_POSE.idle} height={72} />
              ) : f.kind === "keeper" && isSheet(v) ? (
                <FootballSprite sheet={v} pose={CLUB_KEEPER_POSE.set} height={64} />
              ) : (
                <span className="text-[13px] font-bold" style={{ color: "var(--ctp-text)" }}>{f.names?.[v] ?? v}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
