import { ActivityChoice } from "./ActivityChoice";
import { useRef, useState } from "react";
import { DOODLE_TEACHING } from "@/components/concepts/DoodleTeaching";
import { FIRST_TEACHING_INTERACTIONS } from "@/components/concepts/FirstTeachingStep";
import { PlayPrompt, PictureChoices, PredictionToken, GuessWindow } from "./DoodlePlay";
import { PixelThumb } from "./DoodleBenchKit";
import { getPack } from "@/lib/trainer/packs";
import { rasterize } from "@/lib/trainer/raster";
import { classify, makeExample } from "@/lib/trainer/engine";
import { predictSummary, puzzleSummary } from "@/lib/doodle/boardSummary";

type Props={activity:string;onDone:()=>void;onMentorText?:(text:string)=>void;onNote?:(lines:string[])=>void};
const puzzles={
  identity:[
    {question:'Who built the AI for the booth?',pictures:['👩‍💻','🪄'],choices:['People','It appeared by magic'],answer:0,why:'People build AI programs and choose the examples they learn from.'},
    {question:'What did Concy use to teach her picture AI?',pictures:['◯ Circle','👤'],choices:['Pictures with names','A person inside the screen'],answer:0,why:'The program uses teaching examples. There is no person hiding inside it.'},
  ],
  jobs:[
    {question:'A visitor wants spoken words turned into writing. Which AI fits?',pictures:['◯ △','🎙'],choices:['Picture AI','Speech AI'],answer:1,why:'Different AI tools do different jobs. Speech AI works with spoken words.'},
    {question:'Our booth knows Circle and Triangle. Has it learned Banana?',pictures:['🍌','◯ △'],choices:['Yes, it knows every name','No, it has only two names'],answer:1,why:'Learning two shape names does not teach the AI every other name.'},
  ],
};
function PredictPractice({onDone,onMentorText,onNote}:Omit<Props,'activity'>) {
  const comparePicks=useRef<string[]>([]);
  const [prediction,setPrediction]=useState<string|null|undefined>();
  const [revealed,setRevealed]=useState(false);
  const [compared,setCompared]=useState(false);
  const [picked,setPicked]=useState<number>();
  const card=getPack('doodle-l1-tray')!.cards[1];
  const examples=getPack('doodle-l1-teacher')!.cards.map(c=>makeExample(c.id,c.classId,rasterize(c.doodle),'pack'));
  const answer=classify(examples,['circle','triangle'],rasterize(card.doodle),1)!.classId;
  return <div className="play-stage" data-testid="practice-predict"><PlayPrompt>{revealed?'Compare your prediction with the result':'Predict before you press Guess'}</PlayPrompt><div className="activity-card"><div className="drawing-paper"><PixelThumb pixels={rasterize(card.doodle)} size={150} title="New practice drawing"/></div><div className="activity-question">{prediction===undefined?<><GuessWindow/><PictureChoices onPick={p=>{setPrediction(p);onMentorText?.('Ready? Let’s find out!');}}/></>:<><PredictionToken value={prediction}/><GuessWindow answer={revealed?answer:undefined}/>{!revealed&&<button type="button" className="play-button" onClick={()=>{setRevealed(true);onMentorText?.(prediction===null?'You were not sure. Now look!':'Look closely. Did it match?');}}>Guess!</button>}</>}</div></div>{revealed&&<div className="practice-comparison"><p>Did the AI choose your prediction?</p><div className="teaching-choices">{['Same name','Different name','I chose Not sure'].map((label,i)=><ActivityChoice key={label} label={label} selected={picked===i} verdict={picked===i?(compared?"correct":"wrong"):undefined} disabled={compared} onClick={()=>{comparePicks.current.push(label);setPicked(i);const correct=prediction===null?2:prediction===answer?0:1;if(i!==correct){onMentorText?.('Compare your prediction and the AI’s answer.');return;}setCompared(true);onMentorText?.('You compared them. Keep checking the drawing.');try{const nm=(c:string|null)=>c===null?null:c==='circle'?'Circle':'Triangle';onNote?.(predictSummary({prediction:nm(prediction??null),answer:nm(answer)!,comparePicks:comparePicks.current}));}catch{}onDone();}}/>)}</div></div>}</div>;
}
export function DoodleGuidedPractice({activity,onDone,onMentorText,onNote}:Props) {
  const tries=useRef<string[][]>([]);
  const inspectLines=useRef<string[]>([]);
  const [index,setIndex]=useState(0);
  const [solved,setSolved]=useState(false);
  const [feedback,setFeedback]=useState('');
  const [picked,setPicked]=useState<number>();
  if(activity==='predict')return <PredictPractice onDone={onDone} onMentorText={onMentorText} onNote={onNote}/>;
  if(activity==='trace'){const Trace=DOODLE_TEACHING['doodle-teach-shelf'];return <Trace onDone={onDone} onNote={onNote}/>;}
  if(activity==='debug'){
    const Inspect=DOODLE_TEACHING['doodle-teach-check'];const Repair=FIRST_TEACHING_INTERACTIONS['doodle-first-debug'];
    return index===0?<div className="teaching-with-next"><Inspect onDone={()=>setSolved(true)} onNote={l=>{inspectLines.current=l;}}/>{solved&&<div className="teaching-choices"><button type="button" onClick={()=>{setIndex(1);setSolved(false);onMentorText?.('Now repair this practice card.');}}>Repair a practice example →</button></div>}</div>:<Repair onDone={onDone} onMentorText={onMentorText} onNote={l=>onNote?.([...inspectLines.current,...l])}/>;
  }
  const questions=puzzles[activity as keyof typeof puzzles];
  if(!questions)return null;
  const q=questions[index];
  return <div className="play-stage" data-testid={`practice-${activity}`}><PlayPrompt done={index+(solved?1:0)} total={questions.length}>{q.question}</PlayPrompt><div className="practice-choice-area"><div className="teaching-choices">{q.choices.map((label,i)=><ActivityChoice label={label} selected={picked===i} verdict={picked===i?(solved?"correct":"wrong"):undefined} disabled={solved} key={label} onClick={()=>{(tries.current[index]??=[]).push(label);setPicked(i);if(i!==q.answer){setFeedback(q.why);onMentorText?.('Look again. Which answer fits?');return;}setSolved(true);setFeedback(q.why);onMentorText?.('You’ve got it!');if(index===questions.length-1){try{onNote?.(puzzleSummary({items:questions.map((x,n)=>({question:x.question,picks:tries.current[n]??[]}))}));}catch{}onDone();}}}><span aria-hidden>{q.pictures[i]}</span></ActivityChoice>)}</div>{feedback&&<p className="practice-feedback" role="status">{feedback}</p>}{solved&&index<questions.length-1&&<button type="button" className="play-button" onClick={()=>{setIndex(index+1);setPicked(undefined);setSolved(false);setFeedback('');onMentorText?.('');}}>Next visitor →</button>}</div></div>;
}
