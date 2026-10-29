import { ActivityChoice } from "@/lib/blockly/stages/ActivityChoice";
import { useEffect, useRef, useState } from "react";
import { PlayPrompt, ShapePicture } from "@/lib/blockly/stages/DoodlePlay";
import { PixelThumb } from "@/lib/blockly/stages/DoodleBenchKit";
import { getPack } from "@/lib/trainer/packs";
import { rasterize } from "@/lib/trainer/raster";
import { nameDecisionSummary } from "@/lib/doodle/boardSummary";

type Props={onDone:()=>void;onMentorText?:(text:string)=>void;onNote?:(lines:string[])=>void};
export function FirstTeachingVisual({kind}:{kind:string}) {
  const circles=getPack('doodle-l1-teacher')!.cards.filter(c=>c.classId==='circle');
  return <section className="first-teaching" data-testid={`first-${kind}`}>
    <PlayPrompt>{kind==='notice'?'Different drawings. One name.':'A picture + its name = a teaching example'}</PlayPrompt>
    <div className="first-teaching-space">
      {kind==='notice'?<><div className="first-example-row">{circles.map(c=><PixelThumb key={c.id} pixels={rasterize(c.doodle)} size={130} title="A circle drawn differently"/>)}</div><strong className="first-name">Circle</strong></>:<div className="first-example-row"><div className="teaching-paper"><ShapePicture kind="circle" label="Circle drawing"/><span>Picture</span></div><span className="teaching-compare" aria-hidden>+</span><div className="first-name first-name-join">Circle<small>Name</small></div></div>}
    </div>
  </section>;
}
function NameDecision({onDone,onMentorText,onNote,repair=false,debug=false}:Props&{repair?:boolean;debug?:boolean}) {
  const picks=useRef<string[]>([]);
  const [done,setDone]=useState(false);
  const [hint,setHint]=useState('');
  const [picked,setPicked]=useState<string>();
  useEffect(()=>{if(done)onMentorText?.('That name fits. Tell someone why.');else if(hint)onMentorText?.(hint);},[done,hint,onMentorText]);
  const kind=debug?'circle':'triangle';
  const correct=kind==='circle'?'Circle':'Triangle';
  return <section className="first-teaching" data-testid={debug?'first-debug':repair?'first-repair':'first-missing'}>
    <PlayPrompt>{done?'Picture and name belong together':debug?'Find the bug. Repair the name.':repair?'This teaching example has the wrong name':'What is missing from this teaching example?'}</PlayPrompt>
    <div className="first-teaching-space">
      <div className="teaching-paper">{repair ? <ShapePicture kind={kind} label={`${correct} drawing`}/> : <PixelThumb pixels={rasterize(getPack("doodle-l1-teacher")!.cards[4].doodle)} size={112} title="A new triangle drawing"/>}<strong className={!done&&repair?'first-wrong-name':''}>{done?correct:repair?(debug?'Triangle':'Circle'):'?'}</strong></div>
      {<div className="teaching-choices">{['Circle','Triangle'].map(name=><ActivityChoice label={name} selected={picked===name} verdict={picked===name?(done?'correct':'wrong'):undefined} disabled={done} key={name} onClick={()=>{picks.current.push(name);setPicked(name);if(name!==correct){setHint(kind==='triangle'?'Three corners. Which name fits?':'Round edge. Which name fits?');return;}setDone(true);setHint('');try{onNote?.(nameDecisionSummary({kind:debug?'debug':repair?'repair':'missing',shown:debug?'Triangle':'Circle',picks:picks.current}));}catch{}onDone();}}/>)}</div>}
      <p className="first-feedback" role="status">{done ? (debug?'Repaired: this circle is now named Circle. This was practice, not a change to Concy’s AI.':'The correct name tells the AI which group this picture belongs to.') : onMentorText ? '' : hint}</p>
    </div>
  </section>;
}
export const FIRST_TEACHING_INTERACTIONS={
  "doodle-first-repair":(props:Props)=><NameDecision {...props} repair/>,
  "doodle-first-missing":(props:Props)=><NameDecision {...props}/>,
  "doodle-first-debug":(props:Props)=><NameDecision {...props} repair debug/>,
};
export function UnpluggedTeaching({kind}:{kind:string}) {
  const content=kind==='draw'?{title:'Draw on paper',visual:'✎',line:'Draw two circles and two triangles. Make them look different.'}:kind==='swap'?{title:'Swap and name',visual:'↔',line:'Swap papers with a partner or adult. Name each drawing Circle or Triangle.'}:{title:'Check together',visual:'✓',line:'Check each picture and name together. Fix a wrong name and explain why.'};
  return <section className="first-teaching"><PlayPrompt>{content.title}</PlayPrompt><div className="first-teaching-space"><span className="unplugged-symbol" aria-hidden>{content.visual}</span><p className="unplugged-action">{content.line}</p></div></section>;
}
