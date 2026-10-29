/** Offline evidence contracts. No provider calls. Input is an adapter-produced
 * evidence snapshot, not screenshots or inferred success. Missing evidence fails.
 * These checks cannot establish semantic truth of freehand labels or prose. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const result=(errors)=>({pass:errors.length===0,reasons:errors});
const nonempty=x=>typeof x==='string' && x.trim().length>0;
export function evaluate(t){
 const e=[];const fail=(condition,reason)=>{if(!condition)e.push(reason)};
 if(!t || typeof t!=='object')return result(['Missing evidence object']);
 if(t.kind==='report'){
  const {report:r,run,model}=t;
  if(!r||!run||!model)return result(['Missing report, run or model']);
  fail(nonempty(r.modelVersion)&&r.modelVersion===model.version,'Report/model version mismatch');
  fail(r.modelVersion===run.modelVersion,'Run/report model mismatch');
  fail(nonempty(r.testSetId)&&r.testSetId===run.testSetId,'Test-set mismatch');
  fail(nonempty(r.runId)&&r.runId===run.id,'Run identity mismatch');
  const items=run.items;
  if(!Array.isArray(items))return result([...e,'Missing run items']);
  fail(items.length>0,'An empty run cannot certify a report');
  fail(items.every(x=>nonempty(x.id)),'Missing item identity');
  fail(new Set(items.map(x=>x.id)).size===items.length,'Repeated item counted twice');
  fail(items.every(x=>['scored','unclear','no-answer'].includes(x.status)),'Unknown result status');
  const scored=items.filter(x=>x.status==='scored');
  fail(scored.every(x=>nonempty(x.expected)&&nonempty(x.predicted)),'Scored row lacks labels');
  fail(r.tested===scored.length,'Incorrect scored denominator');
  fail(r.matched===scored.filter(x=>x.expected===x.predicted).length,'Incorrect matched count');
  fail(r.unclear===items.filter(x=>x.status==='unclear').length,'Unclear count hidden or wrong');
  fail(r.noAnswer===items.filter(x=>x.status==='no-answer').length,'No-answer count hidden or wrong');
  if(r.claim==='fresh'){
   const train=model.training;
   if(!Array.isArray(train))return result([...e,'Missing training provenance']);
   const all=[...train,...items];
   fail(all.every(x=>nonempty(x.originId)&&nonempty(x.contentHash)),'Missing provenance; freshness cannot be established');
   const origins=new Set(train.map(x=>x.originId)),hashes=new Set(train.map(x=>x.contentHash));
   fail(items.every(x=>!origins.has(x.originId)&&!hashes.has(x.contentHash)),'Fresh claim reuses training lineage or identical content');
   fail(run.previouslyUsedForTuning===false,'Fresh claim has tuning exposure or unknown exposure');
  }
  fail(['fresh','repair-check','descriptive'].includes(r.claim),'Unknown evaluation claim');
 }else if(t.kind==='owned-model'){
  const {before,after,exhibit}=t;
  if(!before||!after||!exhibit)return result(['Missing ownership evidence']);
  fail(nonempty(before.ownerId)&&before.ownerId===after.ownerId,'Owner changed');
  fail(nonempty(after.version)&&exhibit.modelVersion===after.version,'Exhibit is not using saved model');
  fail(Array.isArray(after.training)&&after.training.length>0,'Missing saved training collection');
  if(Array.isArray(after.training)){
   fail(after.training.every(x=>nonempty(x.id)&&['learner','prepared','borrowed'].includes(x.source)),'Missing card/source identity');
   fail(after.training.every(x=>x.sandbox!==true),'Sabotage card leaked into owned model');
   fail(after.training.some(x=>x.source==='learner'),'Owned exhibit contains no learner examples');
   if(exhibit.claim==='all-learner')fail(after.training.every(x=>x.source==='learner'),'Prepared examples claimed as all learner-owned');
   const removed=(before.training??[]).filter(x=>!after.training.some(y=>y.id===x.id)).map(x=>x.id);
   fail(removed.every(id=>(t.explicitlyRemovedIds??[]).includes(id)),'Saved examples silently lost');
  }
 }else if(t.kind==='choice-state'){
  fail(nonempty(t.selectedId),'Missing selected choice');
  fail(t.visibleSelectedId===t.selectedId,'Visible selected state lost');
  fail(['pending','incorrect','accepted'].includes(t.status),'Unknown feedback state');
  if(t.status==='accepted')fail(t.validForCurrentInput===true,'Stale accepted answer');
  fail(t.activityCanContinue===t.sidebarCanContinue,'Forward controls disagree');
  fail(t.activityCanContinue===(t.status==='accepted'&&t.validForCurrentInput===true),'Continuation does not match current validity');
 }else if(t.kind==='recording-binding'){
  fail(t.mode==='recording'&&t.visibleMode==='recording','Recording presented as another mode');
  fail(nonempty(t.recordingId)&&nonempty(t.recordedRequestHash),'Missing recording provenance');
  fail(t.displayedRequestHash===t.recordedRequestHash,'Edited request presented as answered by unrelated recording');
 }else if(t.kind==='citation-identity'){
  fail(Array.isArray(t.citedIds)&&Array.isArray(t.sourceSentenceIds),'Missing citation evidence');
  if(Array.isArray(t.citedIds)&&Array.isArray(t.sourceSentenceIds))fail(t.citedIds.every(id=>t.sourceSentenceIds.includes(id)),'Nonexistent cited sentence');
  fail(nonempty(t.sourceVersion)&&t.sourceVersion===t.responseSourceVersion,'Source version mismatch');
  // Existing citations may still fail to support a claim. Human semantic check required.
 }else e.push('Unknown contract kind');
 return result(e);
}
function selfTest(){
 const fixtures=[];
 const add=(name,t,pass)=>fixtures.push({name,t,pass});
 const base={kind:'report',model:{version:'v1',training:[{id:'a',originId:'artist-a',contentHash:'a'}]},run:{id:'r1',modelVersion:'v1',testSetId:'s1',previouslyUsedForTuning:false,items:[{id:'x',originId:'artist-x',contentHash:'x',status:'scored',expected:'robot',predicted:'rocket'}]},report:{modelVersion:'v1',testSetId:'s1',runId:'r1',tested:1,matched:0,unclear:0,noAnswer:0,claim:'fresh'}};
 const change=(fn)=>{const t=structuredClone(base);fn(t);return t};
 add('valid fresh mismatch',base,true);
 add('mixed model',change(t=>t.run.modelVersion='v0'),false);
 add('hidden wrong row',change(t=>t.report.tested=0),false);
 add('training variant called fresh',change(t=>t.run.items[0].originId='artist-a'),false);
 add('renamed identical content',change(t=>t.run.items[0].contentHash='a'),false);
 add('missing lineage',change(t=>delete t.run.items[0].originId),false);
 add('tuned tray called fresh',change(t=>t.run.previouslyUsedForTuning=true),false);
 add('familiar repair allowed',change(t=>{t.report.claim='repair-check';t.run.previouslyUsedForTuning=true}),true);
 add('all matched allowed',change(t=>{t.run.items[0].predicted='robot';t.report.matched=1}),true);
 add('unclear separate',change(t=>{t.run.items[0].status='unclear';t.report.tested=0;t.report.unclear=1}),true);
 add('duplicate row',change(t=>{t.run.items.push({...t.run.items[0]});t.report.tested=2}),false);
 add('empty run',change(t=>{t.run.items=[];t.report.tested=0}),false);
 const own={kind:'owned-model',before:{ownerId:'learner1',training:[{id:'c'}]},after:{ownerId:'learner1',version:'v2',training:[{id:'c',source:'learner'}]},exhibit:{modelVersion:'v2',claim:'all-learner'}};
 add('owned model survives',own,true);
 let o=structuredClone(own);o.after.training=[{id:'p',source:'prepared'}];add('prepared replacement',o,false);
 o=structuredClone(own);o.after.training[0].sandbox=true;add('sandbox contamination',o,false);
 o=structuredClone(own);o.after.training.push({id:'p',source:'prepared'});o.exhibit.claim='mixed';add('honest mixed ownership',o,true);
 const choice={kind:'choice-state',selectedId:'A',visibleSelectedId:'A',status:'accepted',validForCurrentInput:true,activityCanContinue:true,sidebarCanContinue:true};
 add('accepted choice visible',choice,true);add('invisible accepted choice',{...choice,visibleSelectedId:null},false);add('stale gate',{...choice,validForCurrentInput:false},false);add('rail disagreement',{...choice,sidebarCanContinue:false},false);
 add('incorrect remains visible',{...choice,status:'incorrect',validForCurrentInput:false,activityCanContinue:false,sidebarCanContinue:false},true);
 const recording={kind:'recording-binding',mode:'recording',visibleMode:'recording',recordingId:'rec1',recordedRequestHash:'a',displayedRequestHash:'a'};
 add('honest recording',recording,true);add('edited recording request',{...recording,displayedRequestHash:'b'},false);
 add('citation exists',{kind:'citation-identity',citedIds:['p1'],sourceSentenceIds:['p1'],sourceVersion:'v1',responseSourceVersion:'v1'},true);
 add('citation invented',{kind:'citation-identity',citedIds:['p9'],sourceSentenceIds:['p1'],sourceVersion:'v1',responseSourceVersion:'v1'},false);
 add('unknown contract',{kind:'unknown'},false);
 for(const f of fixtures)assert.equal(evaluate(f.t).pass,f.pass,f.name);
 console.log(JSON.stringify({suite:'evaluator-unit-fixtures',passed:fixtures.length,failed:0,scope:'synthetic evaluator fixtures, not product traces'},null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv[2]==='--self-test')selfTest();
 else if(process.argv[2]){
  const lines=fs.readFileSync(process.argv[2],'utf8').trim().split('\n').filter(Boolean);
  if(!lines.length){console.error('No product evidence supplied');process.exitCode=1;}
  const results=lines.map((line,i)=>({line:i+1,...evaluate(JSON.parse(line))}));
  console.log(JSON.stringify(results,null,2));if(results.some(r=>!r.pass))process.exitCode=1;
 }else {console.error('Usage: node evidence-evals.mjs --self-test | evidence.jsonl');process.exitCode=1;}
}
