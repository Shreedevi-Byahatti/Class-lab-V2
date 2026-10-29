import { ActivityChoice } from "@/lib/blockly/stages/ActivityChoice";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { PlayPrompt, ShapePicture } from "@/lib/blockly/stages/DoodlePlay";
import { PixelThumb } from "@/lib/blockly/stages/DoodleBenchKit";
import { getPack } from "@/lib/trainer/packs";
import { classify, makeExample } from "@/lib/trainer/engine";
import { rasterize } from "@/lib/trainer/raster";
import { checkTogetherSummary, shelfSummary } from "@/lib/doodle/boardSummary";

type Props = { onDone: () => void; projectId?: string; onNote?: (lines: string[]) => void };

/** Guided explanations, not model training or scored trials. Studio owns the real experiment. */
function Teaching({ id, title, children, note }: { id: string; title: string; children: ReactNode; note: string }) {
  return <section className="l1-teaching" data-testid={`teach-${id}`}>
    <PlayPrompt>{title}</PlayPrompt>
    <div className="teaching-workspace">{children}</div>
    <p className="teaching-insight" role="status">{note}</p>
  </section>;
}

function Commands({ onDone }: Props) {
  const [step, setStep] = useState(0);
  const labels = ["Step", "Step", "Clap"];
  return <Teaching id="commands" title={step === 3 ? "Steps tell us what to do" : "Make Concy follow the steps"}
    note={step === 3 ? "You gave commands. Concy did them in order." : "Tap the glowing command. Try it with your body, too!"}>
    <div className="command-track" aria-label={step === 3 ? "Concy clapped" : `Concy has taken ${step} steps`}>
      {[0,1,2].map(i => <div className="command-place" key={i}>{Math.min(step,2) === i ? <img src="/tiny/doodle/concy-wave.webp" alt="Concy"/> : <span aria-hidden>·</span>}{step === 3 && i === 2 && <span className="command-clap" aria-hidden>👏</span>}</div>)}
    </div>
    <div className="teaching-choices">{labels.map((label,i) => <button type="button" key={i} disabled={i !== step} className={i === step ? "teaching-cue" : ""} onClick={() => { setStep(i+1); if(i === 2) onDone(); }}>
      <span aria-hidden>{i < step ? "✓" : i === 2 ? "👏" : "👣"}</span>{i+1}. {label}
    </button>)}</div>
  </Teaching>;
}

function NameExamples({ onDone }: Props) {
  const [named, setNamed] = useState(0);
  const [note, setNote] = useState("A teaching example is a picture with its name. Tap the matching name.");
  const shape = named === 0 ? "circle" : "triangle";
  return <Teaching id="names" title={named === 2 ? "Picture + name = teaching example" : "Give this picture its name"} note={note}>
    <div className="teaching-pair">
      {(named === 2 ? ["circle","triangle"] : [shape]).map(kind => <div className="teaching-paper" key={kind}><ShapePicture kind={kind} label={kind}/><strong>{named === 2 ? kind === "circle" ? "Circle" : "Triangle" : "?"}</strong></div>)}
    </div>
    {named < 2 && <div className="teaching-choices">{["circle","triangle"].map(kind => <button type="button" key={kind} onClick={() => {
      if(kind !== shape) { setNote(shape === "circle" ? "Look: it is round, with no corners. Which name fits?" : "Count its three corners. Which name fits?"); return; }
      setNamed(named+1);
      setNote(named === 0 ? "Circle! Now name the picture with three corners." : "The name tells the AI which group this picture belongs to.");
      if(named === 1) onDone();
    }}>{kind === "circle" ? "Circle" : "Triangle"}</button>)}</div>}
  </Teaching>;
}

function TeachingShelf({ onDone, onNote }: Props) {
  const [opened, setOpened] = useState<string[]>([]);
  const [phase, setPhase] = useState<"examples" | "new" | "answer">("examples");
  const [note, setNote] = useState("Concy used these real teaching pictures. Tap each group to look closely.");
  const cards = getPack("doodle-l1-teacher")!.cards;
  const newCard = getPack("doodle-l1-tray")!.cards[0];
  // Same prepared dataset and k=1 as Studio. No training, trial or reward is saved here.
  const verdict = useMemo(() => classify(cards.map(c => makeExample(c.id, c.classId, rasterize(c.doodle), "pack")), ["circle","triangle"], rasterize(newCard.doodle), 1)!, [cards,newCard]);
  const nearest = cards.find(c => c.id === verdict.nearestId)!;
  return <Teaching id="shelf" title={phase === "examples" ? "Different pictures. The same name." : phase === "new" ? "Now try a NEW picture" : "This AI finds a similar example"} note={note}>
    {phase === "examples" ? <div className="teaching-shelves">{["circle","triangle"].map(kind => <button type="button" className="teaching-shelf" key={kind} aria-pressed={opened.includes(kind)} onClick={() => {
      const next = [...new Set([...opened,kind])]; setOpened(next);
      setNote(kind === "circle" ? "These circles look a little different. All three are named Circle." : "These triangles look a little different. All three are named Triangle.");
    }}>
      <span className="teaching-samples">{cards.filter(c => c.classId === kind).map(c => <PixelThumb key={c.id} pixels={rasterize(c.doodle)} size={72} title={kind}/>)}</span>
      <strong>{kind === "circle" ? "Circle" : "Triangle"}{opened.includes(kind) ? " ✓" : ""}</strong>
    </button>)}</div> : <div className="teaching-pair">
      <div className="teaching-paper"><small>New picture</small><PixelThumb pixels={rasterize(newCard.doodle)} size={100} title="New picture to test"/></div>
      {phase === "answer" && <><span className="teaching-compare" aria-hidden>→</span><div className="teaching-paper"><small>Similar teaching example</small><PixelThumb pixels={rasterize(nearest.doodle)} size={100} title="Actual nearest teaching example"/><strong>{nearest.classId === "circle" ? "Circle" : "Triangle"}</strong></div></>}
    </div>}
    <div className="teaching-choices">
      {phase === "examples" && opened.length === 2 && <button type="button" onClick={() => {setPhase("new");setNote("Point to the group you think it will choose. Then ask for its guess.");}}>Try a new picture</button>}
      {phase === "new" && <button type="button" onClick={() => {setPhase("answer");setNote(`It found this teaching example and guessed ${verdict.classId}. Look: the pictures are similar, not identical.`);try{onNote?.(shelfSummary({groupsOpened:opened.map(k=>k==="circle"?"Circle":"Triangle"),aiSaid:verdict.classId==="circle"?"Circle":"Triangle",similarName:nearest.classId==="circle"?"Circle":"Triangle"}));}catch{}onDone();}}>Show its guess</button>}
    </div>
  </Teaching>;
}

function CheckTogether({ onDone, onNote }: Props) {
  const picks=useRef<string[]>([]);
  const [revealed,setRevealed]=useState(false);
  const [checked,setChecked]=useState(false);
  const [note,setNote]=useState("Count the corners. This triangle points down. Will our AI still call it Triangle?");
  const cards=getPack("doodle-l1-teacher")!.cards;
  const drawing=getPack("doodle-l4-tricks")!.cards[0];
  const verdict=useMemo(()=>classify(cards.map(c=>makeExample(c.id,c.classId,rasterize(c.doodle),"pack")),["circle","triangle"],rasterize(drawing.doodle),1)!,[cards,drawing]);
  const nearest=cards.find(c=>c.id===verdict.nearestId)!;
  const judge=(accepted:boolean)=>{
    picks.current.push(accepted?"Accept it":"Say it does not match");
    if(accepted !== (verdict.classId===drawing.classId)) {setNote("Count the three corners. Compare the drawing with the name it chose. Do they match?");return;}
    setChecked(true);setNote(`It used this ${nearest.classId} example. A similar-looking example can lead to a wrong name. That is why people check.`);try{onNote?.(checkTogetherSummary({aiSaid:verdict.classId==="circle"?"Circle":"Triangle",picks:picks.current}));}catch{}onDone();
  };
  return <Teaching id="check" title={checked ? "You found a clue behind its guess" : revealed ? "Does the AI answer fit the drawing?" : "Can this AI make a mistake?"} note={note}>
    <div className="teaching-pair">
      <div className="teaching-paper"><small>New drawing</small><PixelThumb pixels={rasterize(drawing.doodle)} size={110} title="Triangle pointing down"/></div>
      {revealed && <><span className="teaching-compare" aria-hidden>{checked ? "≠" : "?"}</span><div className="teaching-paper"><small>Actual AI answer</small><ShapePicture kind={verdict.classId} label={`Actual AI answer: ${verdict.classId}`}/></div></>}
      {checked && <div className="teaching-paper"><small>Example it used</small><PixelThumb pixels={rasterize(nearest.doodle)} size={80} title="Example behind the wrong guess"/></div>}
    </div>
    {!revealed ? <div className="teaching-choices"><button type="button" onClick={()=>{setRevealed(true);setNote(`The AI said ${verdict.classId}. Look at the drawing. Do you agree?`);}}>Ask the AI</button></div> : !checked && <div className="teaching-choices"><button type="button" onClick={()=>judge(true)}>Accept it</button><button type="button" onClick={()=>judge(false)}>Say it does not match</button></div>}
  </Teaching>;
}

function Neither({ onDone }: Props) {
  const [done, setDone] = useState(false);
  const [picked,setPicked]=useState<string>();
  const [note, setNote] = useState("This AI only says Circle or Triangle. Can either name fit this star?");
  return <Teaching id="neither" title={done ? "You can say: neither shape" : "What if neither name fits?"} note={note}>
    <div className="teaching-paper"><ShapePicture kind="star" label="A star"/></div>
    <div className="teaching-choices">{["Circle","Triangle","Neither shape"].map(label => <ActivityChoice label={label} selected={picked===label} verdict={picked===label?(done?"correct":"wrong"):undefined} key={label} disabled={done} onClick={() => {
      setPicked(label);if(label !== "Neither shape") {setNote(label === "Circle" ? "A circle is round. This star has points. Try another answer." : "A triangle has three corners. This star has many points. Try again.");return;}
      setDone(true);setNote("Neither means both names are wrong. Not sure means you need another look.");onDone();
    }}>{label === "Neither shape" ? <span className="teaching-neither" aria-hidden>≠</span> : <ShapePicture kind={label.toLowerCase()}/>}</ActivityChoice>)}</div>
  </Teaching>;
}

function KeepEvidence({ onDone }: Props) {
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState("Imagine this wrong guess. What would help us remember the problem?");
  return <Teaching id="evidence" title={saved ? "Keep the picture AND the guess" : "What belongs on the Tricky List?"} note={note}>
    <div className="teaching-pair"><div className="teaching-paper"><small>Practice drawing</small><ShapePicture kind="triangle" label="Drawing: triangle"/></div><span className="teaching-compare" aria-hidden>≠</span><div className="teaching-paper"><small>Practice AI answer</small><ShapePicture kind="circle" label="Practice answer: circle"/></div></div>
    {!saved && <div className="teaching-choices"><button type="button" onClick={() => {setSaved(true);setNote("Now we can show what went wrong. Saving it does not teach the AI yet.");onDone();}}>Keep both</button><button type="button" onClick={() => setNote("Without the drawing, we cannot see why the answer was wrong. Keep both clues.")}>Keep only the answer</button></div>}
  </Teaching>;
}

export const DOODLE_TEACHING = {
  "doodle-teach-commands": Commands,
  "doodle-teach-names": NameExamples,
  "doodle-teach-shelf": TeachingShelf,
  "doodle-teach-check": CheckTogether,
  "doodle-teach-neither": Neither,
  "doodle-teach-evidence": KeepEvidence,
};
