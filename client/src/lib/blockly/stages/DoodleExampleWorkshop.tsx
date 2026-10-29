import { ActivityChoice } from "./ActivityChoice";
import { useEffect, useRef, useState } from "react";
import { getPack } from "@/lib/trainer/packs";
import { rasterize } from "@/lib/trainer/raster";
import { PixelThumb } from "./DoodleBenchKit";
import { PlayPrompt, ShapePicture } from "./DoodlePlay";
import { sortSummary } from "@/lib/doodle/boardSummary";

/** Label-making practice; never claims to train the prepared model used next. */
export function DoodleExampleWorkshop({onDone,onMentorText,onNote}:{onDone:()=>void;onMentorText?:(text:string)=>void;onNote?:(lines:string[])=>void}) {
  const pack=getPack('doodle-l1-teacher')!;
  const cards=[pack.cards[0],pack.cards[3],pack.cards[1],pack.cards[4]];
  const [picked,setPicked]=useState<string|null>(null);
  const [labels,setLabels]=useState<Record<string,string>>({});
  const [note,setNote]=useState('Tap a picture, then its name.');
  const [explained,setExplained]=useState(false);
  const [explanation,setExplanation]=useState<number>();
  useEffect(()=>{onMentorText?.(note);},[note,onMentorText]);
  const wrongNames=useRef(0);
  const wrongWhy=useRef<string[]>([]);
  const count=Object.keys(labels).length;
  const name=(kind:string)=>{
    if(!picked){setNote('Choose a picture first.');return;}
    const card=cards.find(c=>c.id===picked)!;
    if(card.classId!==kind){wrongNames.current+=1;setNote(card.classId==='circle'?'Round edge. Which name fits?':'Find its three corners. Which name fits?');return;}
    setLabels({...labels,[picked]:kind});setPicked(null);setNote('Picture plus name: a teaching example!');
  };
  return <div className="play-stage sort-game" data-testid="example-workshop">
    <PlayPrompt done={count} total={4}>{count===4?'Why do teaching pictures need names?':picked?'Choose a label for this picture':'Make a teaching example'}</PlayPrompt>
    {count<4&&<div className="sort-cards">{cards.map((c,i)=><button type="button" aria-label={`Picture ${i+1}`} aria-pressed={picked===c.id} disabled={!!labels[c.id]} key={c.id} className={`${picked===c.id?'is-picked':''} ${count===0&&!picked&&i===0?'tap-cue':''}`} style={labels[c.id]?{visibility:'hidden'}:undefined} onClick={()=>{setPicked(c.id);setNote('Now tap Circle or Triangle below.');}}><PixelThumb pixels={rasterize(c.doodle)} size={72}/></button>)}</div>}
    <div className="sort-bins">{['circle','triangle'].map(kind=><button type="button" key={kind} aria-label={`Label picture ${kind}`} disabled={count===4} className={`sort-bin ${picked?'awaiting-tap':''}`} onClick={()=>name(kind)}><div className="sort-bin-title"><ShapePicture kind={kind}/><strong>{kind==='circle'?'Circle':'Triangle'}</strong></div><div className="sort-bin-cards">{cards.filter(c=>labels[c.id]===kind).map(c=><PixelThumb key={c.id} pixels={rasterize(c.doodle)} size={64} title={`${kind} teaching example`}/>)}</div></button>)}</div>
    {count===4&&<div className="teaching-choices workshop-explain"><ActivityChoice label="To tell the AI the group" selected={explanation===0} verdict={explanation===0?'correct':undefined} disabled={explained} onClick={()=>{setExplanation(0);setExplained(true);setNote('Names tell the AI the group.');try{onNote?.(sortSummary({named:cards.flatMap((c,i)=>labels[c.id]?[{picture:i+1,name:labels[c.id]==='circle'?'Circle':'Triangle'}]:[]),wrongNames:wrongNames.current,explanation:[...wrongWhy.current,'To tell the AI the group']}));}catch{}onDone();}}/><ActivityChoice label="To decorate the picture" selected={explanation===1} verdict={explanation===1?'wrong':undefined} disabled={explained} onClick={()=>{setExplanation(1);wrongWhy.current.push('To decorate the picture');setNote('The name tells the AI the group.');}}/></div>}
    {!onMentorText&&<p className="teaching-insight" role="status">{note}</p>}
  </div>;
}
