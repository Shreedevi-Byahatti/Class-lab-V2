import { useEffect, useState } from 'react';
import { PlayPrompt } from './DoodlePlay';
import { PixelThumb, cardPixels, modelExamples, type ModeProps } from './DoodleBenchKit';
import { getPack } from '@/lib/trainer/packs';
import { classify } from '@/lib/trainer/engine';
import { addCard, recordTrial, seedPrepared, setTrickyStatus, type Result } from '@/lib/doodle/ledger';
import { trickyView } from '@/lib/doodle/fold';
import { comparisonLabel } from '@/lib/doodle/referenceComparison';

/** Freeze test identities at the before run. Neither phase teaches a test card. */
export function ReferenceFix({config,ledger,world,apply,classOrder,taskId,win}:ModeProps){
 const phase=config.phase??'before';const model=world.currentModel;const examples=modelExamples(world);
 const all=[...world.trialsByModel.values()].flat().filter(t=>t.lessonId===ledger.lessonId);
 const baseline=all.filter(t=>t.taskId===(phase==='before'?taskId:config.beforeTask));
 const after=all.filter(t=>t.taskId===taskId&&t.modelId===model?.id);
 const [reviewed,setReviewed]=useState(false);
 const ran=phase==='before'?baseline.length>0:baseline.length>0&&baseline.every(b=>after.some(a=>a.cardId===b.cardId));
 useEffect(()=>{win(ran&&(phase==='before'||reviewed));},[ran,reviewed,phase]); // win is a completion latch
 if(!model||!examples.length)return <section className="play-stage"><PlayPrompt>Choose an AI for this investigation</PlayPrompt><div className="reference-space"><p className="reference-explanation">No taught AI is available yet. Concy can lend you a practice AI.</p><button className="play-button" data-testid="doodle-use-practice" onClick={()=>apply(seedPrepared(ledger,getPack('doodle-practice')!,classOrder))}>Use Concy’s practice AI</button></div></section>;
 const run=()=>{
  let next=ledger;let ids=baseline.map(t=>t.cardId!).filter(Boolean);
  if(phase==='before'&&!ids.length){
   // Prefer the child's own Lesson 4 direction trick (its first prompt is upside down), then the
   // visitor's upside-down card: the new kind taught next is upside-down triangles, so an older
   // upright triangle from the list would test something this lesson never teaches.
   const open=world.tricky.filter(e=>e.status==='tricky'&&!world.everTrained.has(e.cardId)&&world.cards.get(e.cardId)?.intendedClassId==='triangle');
   ids=[...open.filter(e=>e.taskId==='draw-tricks'),...open.filter(e=>world.cards.get(e.cardId)?.pack?.cardId==='trick-upside-down')].slice(0,1).map(e=>e.cardId);
   const add=(packId:string,cardId:string)=>{const pack=getPack(packId)!;const c=pack.cards.find(c=>c.id===cardId)!;const r=addCard(next,{source:'prepared',drawnAs:'test',intendedClassId:c.classId,pack:{id:pack.id,cardId:c.id}});if(r.ok){next=r.ledger;ids.push(r.id);}};
   if(!ids.length)add('doodle-l4-tricks','trick-upside-down');
   const control=[...world.trialsByModel.values()].flat().find(t=>t.modelId===model.id&&t.judgment==='matches'&&t.cardId&&!world.everTrained.has(t.cardId)&&world.cards.get(t.cardId)?.intendedClassId==='circle');
   if(control?.cardId)ids.push(control.cardId);else{const p=getPack('doodle-l1-tray')!;add(p.id,p.cards.find(c=>c.classId==='circle'&&c.tag!=='ambiguous')!.id);}
  }
  for(const id of ids){const c=world.cards.get(id)??next.cards.find(c=>c.id===id);if(!c||!c.intendedClassId)continue;const px=cardPixels(c);if(!px)continue;const v=classify(examples,classOrder,px,1);if(!v)continue;const matches=v.classId===c.intendedClassId;const r=recordTrial(next,{modelId:model.id,cardId:id,returned:v.classId,judgment:matches?'matches':'not-what-i-drew',corrected:matches?null:c.intendedClassId,role:phase==='before'?'new-test':'tried-before',taskId});if(r.ok)next=r.ledger;}
  apply({ok:true,ledger:next} as Result);
 };
 const review=()=>{let next=ledger;for(const b of baseline){const a=after.find(a=>a.cardId===b.cardId);if(!a||comparisonLabel(b.judgment,a.judgment)!=='Improved')continue;const entry=world.tricky.find(e=>e.cardId===b.cardId&&e.status==='tricky');if(entry){const r=setTrickyStatus(next,entry.id,'fixed',trickyView(world));if(r.ok)next=r.ledger;}}if(next!==ledger)apply({ok:true,ledger:next} as Result);setReviewed(true);};
 return <section className="play-stage" data-testid={`doodle-fix-${phase}`}><PlayPrompt>{phase==='before'?'Save the before results':'Compare the same drawings'}</PlayPrompt><div className="reference-space"><p className="reference-explanation">{model.source==='child'?'Your AI':'Concy’s practice AI'} · {phase==='before'?'One triangle challenge and one circle check.':'Same test pictures. Updated teaching collection.'}</p><div className="reference-records">{baseline.map(b=>{const c=world.cards.get(b.cardId!);const a=after.find(t=>t.cardId===b.cardId);return <div className="reference-comparison" key={b.id}><PixelThumb pixels={c?cardPixels(c):null} size={116}/><span>{c?.source==='prepared'?'Visitor’s card':'Your saved drawing'}</span><p>Before: <strong>{b.returned}</strong> {b.judgment==='matches'?'✓':'≠'}</p>{phase==='after'&&<><p>After: <strong>{a?.returned??'?'}</strong> {a?(a.judgment==='matches'?'✓':'≠'):''}</p>{a&&<strong>{comparisonLabel(b.judgment,a.judgment)}</strong>}</>}</div>})}</div>{!ran&&<button className="play-button" data-testid="doodle-fix-run" disabled={phase==='after'&&(!baseline.length||baseline[0].modelId===model.id)} onClick={run}>{phase==='before'?'Test and save before':'Test the same drawings'}</button>}{phase==='after'&&baseline[0]?.modelId===model.id&&!ran&&<p>Teach the new examples in the previous step first.</p>}{ran&&phase==='before'&&<p className="reference-explanation">Saved. The test pictures will stay separate from teaching.</p>}{ran&&phase==='after'&&!reviewed&&<button className="play-button" data-testid="doodle-fix-stamp" onClick={review}>Keep these honest results</button>}{reviewed&&<p className="reference-explanation">Keep any remaining mismatch as a question to investigate.</p>}</div></section>;
}
