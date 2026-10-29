import {WORLDS,ACTIONS} from './worlds';
import { useRef, useState } from 'react';
import { ActivityChoice } from './ActivityChoice';
import { comparisonLabel } from '@/lib/doodle/referenceComparison';
import data from '@/data/doodle-reference-scenes.json';
import { useDoodleWorld } from '@/components/concepts/DoodleRecordDiagrams';
import { PlayPrompt, ShapePicture } from './DoodlePlay';
import { PixelThumb, cardPixels, trayCards } from './DoodleBenchKit';
import type { DoodleWorld } from '@/lib/doodle/fold';
import { referenceSummary, type ReferenceStep } from '@/lib/doodle/boardSummary';

type Card={kind:string;label:string};
type Scene={record?:"audit"|"plan"|"star";title:string;body:string;cards:Card[];choices?:string[];answer?:number|number[];feedback?:string[];resultCards?:Card[];resultBody?:string};
type Activity={steps?:Scene[];select?:boolean;order?:string[];title?:string;evidence?:string;fallbackEvidence?:string;trays?:boolean;count?:boolean;hypothesis?:boolean;comparison?:boolean;question?:string;choices?:string[];answer?:number;feedback?:string[];hypotheses?:string[];completion?:string};
const scenes=data.scenes as Record<string,Scene>;
const activities=data.activities as Record<string,Activity>;
const symbols:Record<string,string>={pencil:'M5 19l1-5L17 3l4 4L10 18Z M14 6l4 4',paper:'M6 3h13v18H6Z M3 6h5 M3 11h5 M3 16h5 M11 8h5 M11 12h5 M11 16h4',people:'M4 21v-4q0-4 4-4t4 4v4 M15 13q5 0 5 5v3 M5 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M16 4a3 3 0 0 1 0 6',search:'M15 15l7 7 M3 9a6 6 0 1 0 12 0a6 6 0 1 0-12 0',check:'M3 12l6 6L21 5',different:'M4 8h16 M4 16h16 M16 3L8 21',swap:'M3 7h18l-5-5 M21 17H3l5 5',tag:'M3 3h8l10 10-8 8L3 11Z M7 7h.1',arrow:'M3 12h18l-7-7 M21 12l-7 7',question:'M7 7a5 5 0 0 1 10 0c0 4-5 3-5 8 M12 20h.1'};
export function ReferencePicture({kind,label}:{kind:string;label?:string}){
 const shapeLabel:Record<string,string>={circle:'Circle drawing',triangle:'Triangle drawing',down:'Triangle pointing down',right:'Triangle pointing sideways',oval:'Oval drawing',wobbly:'Hand-drawn circle',tall:'Tall narrow triangle'};
 if(['cloud','zigzag','star'].includes(kind))return <span className="reference-shape"><svg viewBox="0 0 100 100" className="play-shape" role="img" aria-label={kind+' drawing'}><path d={kind==='cloud'?'M23 73C3 73 3 43 22 42C20 13 60 10 66 34C90 25 107 63 80 73Z':kind==='zigzag'?'M12 20L85 35L18 53L83 75':'m50 8 12 28 30 3-23 20 7 31-26-17-26 17 7-31L8 39l30-3Z'}/></svg></span>;
 // Lesson 3's test questions: a tiny circle, a coloured-in circle, a triangle with a gap
 if(kind==='tiny'||kind==='filled'||kind==='gap')return <span className="reference-shape"><svg viewBox="0 0 100 100" className="play-shape" role="img" aria-label={kind==='tiny'?'Small circle':kind==='filled'?'Coloured-in circle':'Triangle with a gap'}>{kind==='tiny'?<circle cx="50" cy="50" r="12"/>:kind==='filled'?<circle cx="50" cy="50" r="32" fill="currentColor"/>:<path d="M44 22 14 82H86L60 36"/>}</svg></span>;
 if(kind==='wobbly')return <span className="reference-shape"><svg viewBox="0 0 64 64" className="play-shape" role="img" aria-label={shapeLabel[kind]}><path d="M32 8C45 7 56 20 55 33S44 57 31 55S8 45 9 31S20 7 32 8Z"/></svg></span>;
 if(['circle','triangle','down','right','oval','tall'].includes(kind))return <span className={`reference-shape shape-${kind}`}><ShapePicture kind={kind==='down'||kind==='right'||kind==='tall'?'triangle':kind==='oval'?'circle':kind} label={shapeLabel[kind]}/></span>;
 if(kind==='machine')return <svg className="reference-machine" viewBox="0 0 140 130" role="img" aria-label={label}><rect x="15" y="12" width="110" height="104" rx="20" fill="#efe4d0" stroke="#b3a2ca" strokeWidth="3"/><rect x="28" y="27" width="76" height="64" rx="12" fill="#fff" stroke="#c4b5df" strokeWidth="3"/><path d="M38 103h49" stroke="#a38ebc" strokeWidth="5" strokeLinecap="round"/><circle cx="113" cy="37" r="5" fill="#b9dfbf"/></svg>;
 return <span className="reference-symbol"><svg viewBox="0 0 24 24" role="img" aria-label={label} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={symbols[kind]??symbols.question}/></svg></span>;
}
function Cards({cards}:{cards:Card[]}){return <div className={`reference-cards${cards.length===4?" has-four":""}`}>{cards.map((c,i)=><div className="reference-card" key={i}><ReferencePicture kind={c.kind} label={c.label}/><span>{c.label}</span></div>)}</div>}
export function ReferenceScene({sceneId,projectId,title,body}:{sceneId:string;projectId?:string;title?:string;body?:string}){
 const source=scenes[sceneId];const s=source?{...source,title:title??source.title,body:body??source.body}:undefined;const world=useDoodleWorld(projectId);
 const trials=[...world.trialsByModel.values()].flat().filter(t=>t.lessonId===projectId);
 if(!s)return <p>Teaching picture unavailable.</p>;
 const audit=world.audits.filter(a=>a.lessonId===projectId).slice(-1)[0];
 const starred=world.tricky.find(e=>e.starred);
 const recap=sceneId.endsWith('-recap');
 return <section className={`play-stage reference-scene${recap?" reference-recap":""}`} data-testid="reference-scene"><PlayPrompt>{s.title}</PlayPrompt><div className="reference-space"><Cards cards={s.cards}/><p className="reference-explanation">{s.body}</p>{s.record==='audit'&&audit&&<p data-testid="reference-audit-recap">{audit.checked} checked · {audit.moved??0} moved · {audit.out??0} left out{audit.practice?" · Concy’s practice collection":""}</p>}{s.record==='plan'&&world.plan&&<div className="reference-plan-recap" data-testid="reference-plan-recap">{[world.plan.a,world.plan.b].map(v=><div key={v.classId}><img src={`/tiny/doodle/worlds/${v.world}.webp`} alt={WORLDS[v.world].label}/><span>{v.classId}: {ACTIONS[v.action].label}</span></div>)}</div>}{s.record==='star'&&starred&&<p data-testid="reference-star-recap">Your chosen discovery: {starred.status==='fixed'?'fixed on its recheck':starred.status==='outside'?'outside the two groups':'still tricky'}.</p>}{recap&&s.record!=='plan'&&trials.length>0&&<div className="reference-evidence-preview" aria-label="Examples from your real work">{trials.slice(-3).map(t=><div key={t.id}><PixelThumb pixels={t.cardId?cardPixels(world.cards.get(t.cardId)!):null} size={64}/><span>AI: {t.returned ?? 'no answer'} · {{matches:'Matched','not-what-i-drew':'Did not match',neither:'Neither',unclear:'Not sure','no-result':'No answer'}[t.judgment]}</span></div>)}</div>}</div></section>;
}
export const DOODLE_REFERENCE_DIAGRAMS=Object.fromEntries(Object.keys(scenes).map(sceneId=>[sceneId,(props:{projectId?:string;title?:string;body?:string})=><ReferenceScene sceneId={sceneId} {...props}/>]));

/** Practice choices stay local; evidence activities read the child's saved trials. */
export function ReferenceActivity({activityId,world,projectId,onDone,onReset,onMentorText,onNote}:{
 activityId:string;world:DoodleWorld;projectId:string;onDone:()=>void;onReset?:()=>void;onMentorText?:(s:string)=>void;onNote?:(lines:string[])=>void;
}) {
 const a=activities[activityId];
 const [index,setIndex]=useState(0);
 const [selected,setSelected]=useState<number[]>([]);
 const [verdict,setVerdict]=useState<'correct'|'wrong'>();
 const [solved,setSolved]=useState(false);
 const [feedback,setFeedback]=useState('');
 const [row,setRow]=useState<string>();
 const [hypothesis,setHypothesis]=useState('');
 // what the child tapped, for the teacher panel only (never read by the board itself)
 const log=useRef({steps:[] as string[][],qa:{} as Record<string,string[]>,orderWrong:0,checkTaps:0});
 const note=(d:Parameters<typeof referenceSummary>[0])=>{try{onNote?.(referenceSummary(d));}catch{/* best effort */}};
 const resetAnswer=()=>{setSelected([]);setVerdict(undefined);setSolved(false);setFeedback('');onMentorText?.('');onReset?.();};
 const finish=(message:string)=>{setSolved(true);setVerdict('correct');setFeedback(message);onDone();};
 const pick=(i:number,correct:boolean,message:string,complete=true)=>{
  setSelected([i]);setVerdict(correct?'correct':'wrong');setFeedback(message);
  if(correct){setSolved(true);if(complete)onDone();}
 };
 if(!a)return <p>Teaching activity unavailable.</p>;
 if(a.steps){
  const s=a.steps[index],last=index===a.steps.length-1;
  const cards=solved&&s.resultCards?s.resultCards:s.cards;
  return <section className="play-stage reference-practice" data-testid="reference-practice">
   <PlayPrompt done={index+(solved?1:0)} total={a.steps.length}>{s.title}</PlayPrompt>
   <div className="reference-space">
    {!a.select&&<Cards cards={cards}/>}<p className="reference-explanation">{solved&&s.resultBody?s.resultBody:s.body}</p>
    <div className={`reference-choices${a.select?' reference-picture-choices':''}`}>
     {s.choices?.map((label,i)=><ActivityChoice key={label} label={label} selected={selected.includes(i)} verdict={verdict} disabled={solved} onClick={()=>{
      if(a.select){setSelected(v=>v.includes(i)?v.filter(j=>j!==i):[...v,i]);setVerdict(undefined);setFeedback('');return;}
      const correct=i===s.answer;
      (log.current.steps[index]??=[]).push(label);
      if(correct&&last)note({title:a.steps![0].title,steps:a.steps!.map((st,n)=>({prompt:st.title,picks:log.current.steps[n]??[]}))});
      pick(i,correct,s.feedback?.[i]??(correct?'That fits this example.':'Look at the picture and try again.'),last);
     }}>{a.select&&<ReferencePicture kind={cards[i].kind} label={label}/>}</ActivityChoice>)}
    </div>
    {a.select&&!solved&&<button className="play-button" disabled={!selected.length} onClick={()=>{
     const ans=s.answer as number[];
     log.current.checkTaps+=1;
     if(selected.length===ans.length&&ans.every(i=>selected.includes(i))){note({title:s.title,selectedLabels:selected.map(i=>s.choices![i]),checkTaps:log.current.checkTaps});finish('All three have three straight sides and corners.');}
     else{setVerdict('wrong');setFeedback('Check each shape. Keep only the three triangles.');}
    }}>Check my choices</button>}
    <p role="status" className="reference-feedback">{feedback}</p>
    {solved&&!last&&<button className="play-button" onClick={()=>{setIndex(index+1);resetAnswer();}}>Next part →</button>}
   </div>
  </section>;
 }
 if(a.order){
  const order=a.order;
  return <section className="play-stage reference-practice" data-testid="reference-practice">
   <PlayPrompt done={index} total={order.length}>{a.title}</PlayPrompt><div className="reference-space">
    <div className="reference-order">{order.map((v,i)=><span key={v}>{i<index?`${i+1}. ${v}`:`${i+1}. ?`}</span>)}</div>
    {index<order.length&&<p className="reference-explanation">Tap the action that comes next.</p>}
    <div className="reference-choices">{[...order].reverse().map(v=>{
     const pos=order.indexOf(v),placed=pos<index;
     return <ActivityChoice key={v} label={v} selected={placed||selected.includes(pos)} verdict={placed?'correct':verdict} disabled={placed||solved} onClick={()=>{
      setSelected([pos]);
      if(v!==order[index]){log.current.orderWrong+=1;setVerdict('wrong');setFeedback('What needs to happen before that action?');return;}
      setIndex(index+1);setVerdict('correct');setFeedback('');
      if(index===order.length-1){note({title:a.title??activityId,order:{final:order,wrongTaps:log.current.orderWrong}});finish(a.completion??'Your action order is ready. Explain why it works.');}
     }}/>;
    })}</div><p role="status" className="reference-feedback">{feedback}</p>
   </div>
  </section>;
 }
 // evidence:"starred" = the drawing the child starred on their Tricky List, with its latest real
 // result (any lesson); with nothing starred, this lesson's `fallbackEvidence` step instead.
 const allTrials=[...world.trialsByModel.values()].flat();
 const starred=a.evidence==='starred'?world.tricky.filter(e=>e.owner==='mine'&&e.starred).flatMap(e=>{const t=allTrials.filter(t=>t.cardId===e.cardId).sort((x,y)=>y.at-x.at)[0];return t?[t]:[];}):[];
 const evidenceTask=a.evidence==='starred'?a.fallbackEvidence:a.evidence;
 const trials=starred.length?starred:allTrials.filter(t=>t.lessonId===projectId&&t.taskId===evidenceTask).sort((x,y)=>x.at-y.at);
 const chosen=trials.find(t=>t.id===row),matches=trials.filter(t=>t.judgment==='matches').length;
 const taught=world.currentDataset;
 const teaching=taught?taught.cardIds.flatMap(id=>{const c=world.cards.get(id);return c?[{card:c,label:taught.labels[id]}]:[]}):trayCards(world).map(card=>({card,label:card.intendedClassId}));
 const before=chosen&&a.comparison?[...world.trialsByModel.values()].flat().find(t=>t.lessonId===projectId&&t.taskId==='before'&&t.cardId===chosen.cardId):undefined;
 const resultName=(j:string)=>j==='matches'?'✓ Matched':j==='neither'?'🚫 Neither':j==='unclear'?'? Not sure':j==='no-result'?'? No answer':'≠ Did not match';
 const cardName=chosen?world.cards.get(chosen.cardId!)?.intendedClassId:null;
 const resultChoices=['Improved on this drawing','Still matched','Still did not match','Got worse on this drawing','Needs another look'];
 const outcome=before&&chosen?comparisonLabel(before.judgment,chosen.judgment):undefined;
 const outcomeIndex=outcome==='Improved'?0:outcome==='Still matched'?1:outcome==='Still did not match'?2:outcome==='Got worse'?3:4;
 const word:Record<string,string>={matches:'matched','not-what-i-drew':'did not match',neither:'neither name fitted',unclear:'not sure','no-result':'no answer'};
 const inspected=chosen?`Result ${trials.indexOf(chosen)+1}: AI said ${chosen.returned??'no answer'}, child said ${word[chosen.judgment]}`:undefined;
 const answerButtons=(prompt:string,labels:string[],correct:number,explain:(i:number)=>string)=><div className="reference-choices">{labels.map((v,i)=><ActivityChoice key={v} label={v} selected={selected.includes(i)} verdict={verdict} disabled={solved} onClick={()=>{
  (log.current.qa[prompt]??=[]).push(v);
  if(i===correct)note({title:a.title??activityId,inspected,steps:[{prompt,picks:log.current.qa[prompt]}] as ReferenceStep[]});
  pick(i,i===correct,explain(i));
 }}/>)}</div>;
 return <section className="play-stage reference-practice" data-testid="reference-practice"><PlayPrompt>{a.title}</PlayPrompt><div className="reference-space">
  {a.trays&&<details className="reference-trays" open={!a.evidence}><summary>Inspect teaching pictures</summary><div className="reference-thumbs">{teaching.map(({card,label})=><div key={card.id}><PixelThumb pixels={cardPixels(card)} size={64}/><span>{label}</span></div>)}{!teaching.length&&<p>No teaching pictures are available yet.</p>}</div></details>}
  {a.evidence&&<>{!chosen&&<p className="reference-explanation">Choose a saved drawing to inspect.</p>}<div className="reference-records">{trials.map((t,i)=><button type="button" key={t.id} aria-label={`Inspect result ${i+1}`} aria-pressed={row===t.id} onClick={()=>{
   if(row===t.id)return;setRow(t.id);setHypothesis('');resetAnswer();
  }}><PixelThumb pixels={t.cardId?cardPixels(world.cards.get(t.cardId)!):null} size={84}/><span>AI: {t.returned??'No answer'}</span><strong>{resultName(t.judgment)}</strong></button>)}</div>{!trials.length&&<p>Complete the earlier test activity to collect your evidence.</p>}</>}
  {chosen&&<p className="reference-explanation">{before?`Before: ${before.returned??'no answer'}. After: ${chosen.returned??'no answer'}. `:''}{cardName?`You named the drawing ${cardName}.`:chosen.judgment==='unclear'?'You were not sure of the shape.':'You said neither name fitted.'}{!before&&` The AI said ${chosen.returned??'no answer'}.`}</p>}
  {a.hypothesis&&(!a.evidence||chosen)&&<>{!hypothesis?<><p className="reference-explanation">{a.question??"Which kind would you investigate?"}</p><div className="reference-choices">{(a.hypotheses??['A downward triangle','A sideways triangle','A wobbly circle']).map(v=><ActivityChoice key={v} label={v} onClick={()=>{setHypothesis(v);resetAnswer();}}/>)}</div></>:<>
   <p className="reference-explanation">Why test {hypothesis.toLowerCase()}?</p>
   {!solved&&<button className="reference-change" onClick={()=>{setHypothesis('');resetAnswer();}}>Choose another kind</button>}
   <div className="reference-choices">{['It looks different from some examples','I want to check another drawing'].map((v,i)=><ActivityChoice key={v} label={v} selected={selected.includes(i)} verdict={solved?'correct':undefined} disabled={solved} onClick={()=>{setSelected([i]);note({title:a.title??activityId,inspected,hypothesis,reason:v});finish(`${hypothesis}: a question for a new test, not a promise.`);}}/>)}</div>
  </>}</>}
  {a.count&&chosen&&<><p className="reference-explanation">How many of these {trials.length} results matched?</p>{answerButtons(`How many of these ${trials.length} results matched?`,Array.from({length:trials.length+1},(_,i)=>String(i)),matches,i=>i===matches?`${matches} of these ${trials.length} matched. That describes these tests.`:'Count only the records marked Matched.')}</>}
  {a.choices&&chosen&&<><p className="reference-explanation">{a.question}</p>{answerButtons(a.question??'Your answer',a.choices,a.answer??0,i=>a.feedback?.[i]??(i===(a.answer??0)?'This test did not change the teaching collection.':'Check how you made this record.'))}</>}
  {a.comparison&&chosen&&before&&<><p className="reference-explanation">What does this pair show?</p>{answerButtons('What does this pair show?',resultChoices.slice(0,outcomeIndex===4?5:4),outcomeIndex,i=>i===outcomeIndex?`${resultChoices[i]}. This conclusion is about this drawing.`:'Compare the two answers for this same drawing.')}</>}
  <p role="status" className="reference-feedback">{feedback}</p>
 </div></section>;
}
