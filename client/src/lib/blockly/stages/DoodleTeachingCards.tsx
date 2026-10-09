import type { Stroke } from "@/lib/trainer/raster";
import type { DoodleCard } from "@/lib/doodle/types";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import { PlayPrompt, ShapePicture } from "./DoodlePlay";
import { cardPixels, PixelThumb } from "./DoodleBenchKit";

type Props = {
  classes: { id: string; label: string }[];
  cards: DoodleCard[];
  minimum: number;
  strokes: Stroke[];
  onChange: (strokes: Stroke[]) => void;
  blank: boolean;
  onSave: (classId: string) => void;
  onRemove: (cardId: string) => void;
  removable: (card: DoodleCard) => boolean;
};
/** Presentation only: LearnMode owns ledger mutations and completion. */
export function DoodleTeachingCards({ classes, cards, minimum, strokes, onChange, blank, onSave, onRemove, removable }: Props) {
  const group = (id: string) => cards.filter(c => c.intendedClassId === id);
  const done = classes.reduce((n, c) => n + Math.min(group(c.id).length, minimum), 0);
  const ready = classes.every(c => group(c.id).length >= minimum);
  return <section className="play-stage collection-studio" data-testid="doodle-teaching-collection">
    <PlayPrompt done={done} total={minimum * classes.length}>{ready ? "Your pictures have names!" : blank ? "Draw a picture. Then name it." : "Which tray matches your drawing?"}</PlayPrompt>
    <div className={`collection-workspace${ready ? " is-ready" : ""}`}>
      {!ready && <div className="collection-draw">
        <DrawPad strokes={strokes} onChange={onChange} label="Draw a teaching picture" size={220} testId="doodle-pad"/>
        <DrawPadControls strokes={strokes} onChange={onChange}/>
      </div>}
      <div className="collection-trays">{classes.map(cls => <section key={cls.id} className={`collection-tray${!blank && !ready ? " awaits-picture" : ""}`} data-testid={`doodle-tray-${cls.id}`}>
        <div className="collection-tray-heading"><ShapePicture kind={cls.id}/><h3>{cls.label}</h3><span aria-label={`${group(cls.id).length} of ${minimum} ${cls.label} cards`}>{group(cls.id).length}/{minimum}</span></div>
        {!ready && <button type="button" className="play-button" aria-label={`Put it in the ${cls.label} tray`} disabled={blank} onClick={() => onSave(cls.id)}>Put it here</button>}
        <div className="collection-cards">{group(cls.id).map(c => <div className="collection-saved" key={c.id}>
          <PixelThumb pixels={cardPixels(c)} size={ready && minimum===1 ? 136 : 72} title={`${cls.label} teaching picture`}/>
          {!ready && removable(c) && <button type="button" className="collection-remove" aria-label={`Take this ${cls.label} out`} onClick={() => onRemove(c.id)}>×</button>}
        </div>)}{Array.from({ length: Math.max(0, minimum - group(cls.id).length) }, (_, i) => <div className="collection-empty" key={i} aria-hidden><ShapePicture kind={cls.id}/></div>)}</div>
      </section>)}</div>
    </div>
    <p className="collection-caption" role="status">{ready ? "You made teaching examples. We’ll check them before Teach." : blank ? "One shape on each card." : "Tap the tray with your picture’s name."}</p>
  </section>;
}
