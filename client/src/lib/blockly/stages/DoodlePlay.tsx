import type { ReactNode } from "react";
import type { DoodleWorld } from "@/lib/doodle/fold";
import { PixelThumb, cardPixels } from "./DoodleBenchKit";
import { LabBoardBand } from "@/components/workspace/LabBoardChrome";
import "@/components/workspace/LabBoardChrome.css";
import "./DoodleActivity.css";

/** Picture vocabulary shared by the reference lesson. Meaning never depends on colour. */
export function ShapePicture({ kind, label }: { kind?: string | null; label?: string }) {
  return <svg className="play-shape" viewBox="0 0 100 100" role={label ? "img" : undefined} aria-label={label} aria-hidden={!label}>
    {kind === "circle" ? <circle cx="50" cy="50" r="32" /> : kind === "triangle" ? <path d="M50 14 88 82H12Z" /> : kind === "star" ? <path d="m50 8 12 28 30 3-23 20 7 31-26-17-26 17 7-31L8 39l30-3Z" /> : <text x="50" y="74" textAnchor="middle" stroke="none" fill="currentColor" fontSize="72" fontWeight="900">?</text>}
  </svg>;
}
export function PlayProgress({ done, total = 3 }: { done: number; total?: number }) {
  return <div className="play-progress" aria-label={`${done} of ${total} checked`}>
    {Array.from({length:total},(_,i)=><span key={i} className={i<done ? "is-done" : i===done ? "is-now" : ""} aria-hidden>{i<done ? "✓" : i+1}</span>)}
  </div>;
}
export function PlayPrompt({ children, done, total = 3 }: { children: ReactNode; done?: number; total?: number }) {
  return <div className="play-prompt">{done !== undefined && <PlayProgress done={done} total={total}/>}<h2>{children}</h2></div>;
}
export function GuessWindow({ answer, children, label = "Concy's AI" }: { answer?: string | null; children?: ReactNode; label?:string }) {
  return <div className={`guess-machine ${answer ? "has-answer" : ""}`}>
    <div className="machine-label"><span aria-hidden>● ● ●</span> {label}</div>
    <div className="machine-window" aria-live="polite"><ShapePicture kind={answer} label={answer ? `AI says ${answer}` : "Waiting for a guess"}/></div>
    {children}
  </div>;
}
export function PictureChoices({ onPick }: { onPick: (id: string | null) => void }) {
  return <div className="picture-choices" data-testid="doodle-predict">
    {["circle","triangle",null].map(k=><button key={k ?? "unsure"} type="button" data-testid={`doodle-predict-${k ?? "unsure"}`} onClick={()=>onPick(k)}><ShapePicture kind={k}/><span>{k === "circle" ? "Circle" : k === "triangle" ? "Triangle" : "Not sure"}</span></button>)}
  </div>;
}
export function PredictionToken({ value }: { value: string | null | undefined }) {
  return <div className="prediction-token"><span>Your guess</span><ShapePicture kind={value} label={value ?? "Not sure"}/></div>;
}
export function CheckedPictures({ world, modelId, taskId, selectedId, onSelect }: { world: DoodleWorld; modelId: string; taskId?: string; selectedId?: string; onSelect?: (id:string)=>void }) {
  const trials=(world.trialsByModel.get(modelId) ?? []).filter(t=>!taskId || t.taskId===taskId);
  return <div className="checked-pictures">{trials.map((t,i)=>{
    const card=t.cardId ? world.cards.get(t.cardId) : undefined;
    const Tag = onSelect ? "button" : "div";
    return <Tag className={`checked-picture ${selectedId===t.id ? "is-selected" : ""}`} key={t.id} type={onSelect ? "button" : undefined} aria-label={onSelect ? `Explain drawing ${i+1}` : undefined} aria-pressed={onSelect ? selectedId===t.id : undefined} onClick={onSelect ? ()=>onSelect(t.id) : undefined}><span className="picture-number">{i+1}</span><PixelThumb pixels={card ? cardPixels(card) : null} size={112} title={`Checked drawing ${i+1}`}/><div className="picture-receipt"><span>AI</span><ShapePicture kind={t.returned} label={`AI said ${t.returned}`}/><span aria-label={t.judgment === "matches" ? "Matched" : t.judgment === "unclear" ? "Not sure" : "Did not match"}>{t.judgment === "matches" ? "✓" : t.judgment === "unclear" ? "?" : t.judgment === "neither" ? "Neither" : "≠"}</span></div></Tag>;
  })}</div>;
}

/** The standard Lab band (LabBoardChrome), with Concy in its mentor slot. Once
 *  the board is checked, the way on is the ONE Next step (the rail's, or this
 *  band's where the rail footer is hidden); "studio-next" stays its class. */
export function StudioFooter({text,ready,onNext,onReplay}:{text:string;ready:boolean;onNext?:()=>void;onReplay?:()=>void}) {
  const mentor = <div className="studio-mentor">{text && <><img src="/tiny/doodle/concy-wave.webp" alt="Concy"/><span role="status">{text}</span></>}{ready && onReplay && <button type="button" className="lesson-retry" onClick={onReplay}>↻ Try again</button>}</div>;
  return <LabBoardBand className="studio-footer" middle={mentor}
    status={ready ? "✓ Checked" : undefined}
    forward={ready ? (onNext ? { kind: "finish", label: "Next step →", onClick: onNext, className: "studio-next" } : null) : { kind: "hint", label: "Give it a try" }} />;
}
