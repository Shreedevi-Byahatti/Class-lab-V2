#!/usr/bin/env node
// Opt-in authoring contract. Old lessons are not silently certified by this check.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('..',import.meta.url));
const words=s=>s.trim().split(/\s+/).filter(Boolean).length;
export function checkOutline(p){
 const errors=[];const need=(ok,message)=>{if(!ok)errors.push(message)};
 need(p.steps.reduce((n,s)=>n+s.minutes,0)===45,'minutes must total 45');
 need(p.steps.every(s=>s.beats.length>0&&s.beats.length<=5),'each step needs 1–5 beats');
 need(p.steps.every(s=>s.title.length<=23),'step titles must fit the 23-character rail');
 need(p.steps.some(s=>s.kind==='unplugged'),'missing unplugged step');
 need(p.steps.some(s=>s.kind==='debug'),'missing debug step');
 need(p.steps.filter(s=>s.kind==='checkpoint').length===2,'need two quiz touchpoints');
 need(p.quizzes.middle.length===3&&p.quizzes.final.length===5,'quizzes must contain 3 and 5 questions');
 need(p.steps.at(-2)?.kind==='checkpoint'&&p.steps.at(-1)?.kind==='celebrate','final quiz must immediately precede recap');
 need(p.steps.every(s=>s.activity&&s.evidence),'every step needs application and evidence');
 for(const q of [...p.quizzes.middle,...p.quizzes.final])need(q.options.length>=3&&q.answer>=0&&q.answer<q.options.length&&!!q.feedback,'question needs options, valid answer and explanation');
 return errors;
}
export function checkLesson(p){
 const errors=[];const need=(ok,message)=>{if(!ok)errors.push(message)};
 const tasks=p.tasks, quizzes=tasks.filter(t=>t.stepType==='checkpoint');
 need(tasks.reduce((n,t)=>n+t.estimatedMinutes,0)===45,'minutes must total 45');
 need(tasks.every(t=>t.theory?.beats?.length>0&&t.theory.beats.length<=5),'each step needs 1–5 beats');
 need(tasks.some(t=>t.stepType==='unplugged'),'missing unplugged');need(tasks.some(t=>t.stepType==='debug'),'missing debug');
 need(quizzes.length===2&&quizzes[0].theory.beats.length===3&&quizzes[1].theory.beats.length===5,'quizzes must contain 3 and 5 beats');
 need(quizzes.every(t=>t.stageType==='teach'&&!t.stageConfig&&t.theory.beats.every(b=>b.options?.length>=3)),'quizzes must use native LabConcepts questions');
 need(tasks.at(-2)?.stepType==='checkpoint'&&tasks.at(-1)?.stepType==='celebrate','final quiz must immediately precede recap');
 need(tasks.at(-1)?.theory.beats.some(b=>b.image),'recap needs story artwork');
 for(const t of tasks)for(const b of t.theory?.beats??[]){
  if(b.say)need(words(b.say)<=7,`${t.id}: Concy exceeds seven words`);
  if(b.image){need(b.activityLayout===true,`${t.id}: story must fill the canvas`);need(!b.explainer&&!b.options&&!b.interaction,`${t.id}: separate story from dense teaching`);}
 }
 return errors;
}
if(process.argv.includes('--self-test')){
 const plans=JSON.parse(readFileSync(root+'/docs/ai-studio/g1-2/lesson-2-to-5-outlines.json','utf8'));
 assert.deepEqual(checkOutline(plans[0]),[]);
 for(const mutate of [p=>p.steps[0].title='An excessively long title that will not fit the rail',p=>p.steps[0].minutes++,p=>p.steps[0].beats.push(...Array(5).fill('extra')),p=>p.quizzes.middle.pop(),p=>p.steps.forEach(s=>{if(s.kind==='debug')s.kind='teach'}),p=>p.steps.at(-2).kind='teach']){const p=structuredClone(plans[0]);mutate(p);assert(checkOutline(p).length>0);}
 const lesson=JSON.parse(readFileSync(root+'/client/src/data/projects/doodle-l1-two-jobs.json','utf8'));assert.deepEqual(checkLesson(lesson),[]);
 for(const mutate of [p=>p.tasks[0].theory.beats[0].say='This is a deliberately too long mentor sentence for our test',p=>p.tasks.at(-1).theory.beats=p.tasks.at(-1).theory.beats.filter(b=>!b.image),p=>p.tasks.find(t=>t.stepType==='checkpoint').stageType='doodle']){const p=structuredClone(lesson);mutate(p);assert(checkLesson(p).length>0);}
 console.log('PASS contract self-test: valid outlines/L1 accepted; 9 broken fixtures rejected.');
}else if(process.argv.includes('--outlines')){
 const plans=JSON.parse(readFileSync(root+'/docs/ai-studio/g1-2/lesson-2-to-5-outlines.json','utf8'));let failed=false;
 for(const p of plans){const errors=checkOutline(p);console.log(errors.length?`FAIL L${p.number}: ${errors.join('; ')}`:`PASS L${p.number}: 45 minutes, bounded beats, unplugged/debug, 3+5 quizzes, evidence.`);failed ||= errors.length>0;}process.exitCode=failed?1:0;
}else{
 const i=process.argv.indexOf('--lesson');if(i<0||!process.argv[i+1])throw new Error('Use --outlines, --self-test, or --lesson <JSON path>');
 const p=JSON.parse(readFileSync(process.argv[i+1],'utf8')),errors=checkLesson(p);console.log(errors.length?errors.join('\n'):`PASS ${p.id}: reference lesson contract`);process.exitCode=errors.length?1:0;
}
