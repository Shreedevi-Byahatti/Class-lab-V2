import { launchChromium } from "./lib/browser.cjs";
import {chromium} from 'playwright';
import {readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const repo=process.cwd();
const audit=process.env.AUDIT_ROOT;assert(audit,'Set AUDIT_ROOT to the final-audit fixture directory');
const out=process.env.SHOTS||audit+'/final-fixes';mkdirSync(out,{recursive:true});
const origin='http://localhost:5187';let checks=0;
const check=(name,ok)=>{assert(ok,name);console.log('PASS '+name);checks++};
const ids={3:'doodle-l3-tester',4:'doodle-l4-which-way-up',7:'doodle-l7-make-it-do',9:'doodle-l9-ready-for-guests'};
// the final quiz checked per lesson, and one line of its copy that must render (L3's quick-check was replaced by final-check-v2 in the L3 redesign)
const quizzes={3:['final-check-v2','One drawing is too messy to tell. What do you do?'],9:['quick-check','A new drawing checks how the updated AI handles another picture.']};
const browser=await launchChromium();
try{
 for(const width of [1024,1366])for(const n of [4,7]){
  const id=ids[n],group=n<6?'l25':'l69';
  const storage=JSON.parse(readFileSync(`${audit}/1180-${group}/1180-${id}-browser-state.json`,'utf8'));
  const entry=storage.origins.find(o=>o.origin===origin).localStorage.find(e=>e.name==='class-lab-v1');const root=JSON.parse(entry.value);
  const lesson=JSON.parse(readFileSync(`${repo}/client/src/data/projects/${id}.json`));root.state.projects[id].currentTaskId=lesson.tasks.at(-1).id;entry.value=JSON.stringify(root);
  const ctx=await browser.newContext({viewport:{width,height:768},storageState:storage});await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();
  await page.goto(`${origin}/projects/${id}?bypass=on`);await page.getByText('LabConcepts',{exact:true}).first().click();
  await page.getByRole('button',{name:'Next part of this step',exact:true}).click();await page.getByRole('button',{name:'Next part of this step',exact:true}).click();
  const evidence=page.getByLabel('Examples from your real work');await evidence.waitFor();const text=await evidence.innerText();
  check(`${width} L${n} recap distinguishes AI answer and child judgment`,text.includes('AI:')&&!text.includes('check again'));
  check(`${width} L${n} recap preserves actual ${n===7?'Neither':'mismatch'} outcome`,text.includes(n===7?'Neither':'Did not match'));
  check(`${width} L${n} recap fits canvas`,await page.locator('.reference-scene .reference-space').evaluate(e=>e.scrollHeight<=e.clientHeight+2&&e.scrollWidth<=e.clientWidth+2));
  await page.screenshot({path:`${out}/${width}-l${n}-recap.png`});await ctx.close();
 }
 for(const n of [3,9]){
  const id=ids[n],group=n<6?'l25':'l69';const storage=JSON.parse(readFileSync(`${audit}/1180-${group}/1180-${id}-browser-state.json`));
  const entry=storage.origins.find(o=>o.origin===origin).localStorage.find(e=>e.name==='class-lab-v1');const root=JSON.parse(entry.value);const [quizId,copy]=quizzes[n];root.state.projects[id].currentTaskId=quizId;entry.value=JSON.stringify(root);
  const bucket=storage.origins.find(o=>o.origin===origin).localStorage.find(e=>e.name==='classlab.quiz.v1');const answers=JSON.parse(bucket.value);for(const key of Object.keys(answers))if(key.startsWith(id+'::'+quizId+'::'))delete answers[key];bucket.value=JSON.stringify(answers);
  const lesson=JSON.parse(readFileSync(`${repo}/client/src/data/projects/${id}.json`));const quiz=lesson.tasks.find(t=>t.id===quizId);
  const ctx=await browser.newContext({viewport:{width:1024,height:768},storageState:storage});await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();await page.goto(`${origin}/projects/${id}?bypass=on`);await page.getByText('LabConcepts',{exact:true}).first().click();
  let seen=false;for(const [i,b]of quiz.theory.beats.entries()){
   const answer=page.getByRole('button',{name:b.options.find(o=>o.correct).label,exact:true});if(await answer.isEnabled())await answer.click();else {console.log('SAVED ANSWER',await answer.evaluate(e=>e.outerHTML));await page.screenshot({path:`${out}/l${n}-saved-answer.png`});}
   if(i===0){await page.waitForTimeout(650);await page.reload();await page.getByText('LabConcepts',{exact:true}).first().click();const savedAnswer=page.getByRole('button',{name:b.options.find(o=>o.correct).label,exact:true});await savedAnswer.waitFor();check(`L${n} mid-quiz reload retains correct choice`,(await savedAnswer.innerText()).includes('✅'));check(`L${n} mid-quiz reload prevents editing accepted answer`,await savedAnswer.isDisabled());}
   const body=await page.locator('body').innerText();if(body.includes(copy)){seen=true;await page.waitForTimeout(600);await page.screenshot({path:`${out}/l${n}-quiz-copy.png`});}
   if(i<quiz.theory.beats.length-1)await page.getByRole('button',{name:'Next question',exact:true}).click();
  }
  check(`L${n} corrected quiz copy rendered and answer accepted`,seen);await ctx.close();
 }
 const firstStorage=JSON.parse(readFileSync(audit+'/1180-l1/1180-doodle-l1-two-jobs-browser-state.json'));
 const firstEntry=firstStorage.origins.find(o=>o.origin===origin).localStorage.find(e=>e.name==='class-lab-v1');const firstRoot=JSON.parse(firstEntry.value);
 const firstLesson=JSON.parse(readFileSync(repo+'/client/src/data/projects/doodle-l1-two-jobs.json'));firstRoot.state.projects[firstLesson.id].currentTaskId=firstLesson.tasks[0].id;firstEntry.value=JSON.stringify(firstRoot);
 const firstCtx=await browser.newContext({viewport:{width:1180,height:820},storageState:firstStorage});await firstCtx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const firstPage=await firstCtx.newPage();await firstPage.goto(origin+'/projects/'+firstLesson.id+'?bypass=on');await firstPage.getByText('LabConcepts',{exact:true}).first().click();const firstArt=firstPage.getByTestId('story-artwork');await firstArt.waitFor();await firstArt.evaluate(e=>e.decode());await firstPage.waitForTimeout(500);await firstPage.screenshot({path:out+'/l1-opening.png'});check('L1 opening story rendered without onboarding overlay',await firstPage.getByRole('button',{name:'Skip →',exact:true}).count()===0);await firstCtx.close();

}finally{await browser.close();}
console.log(`ALL ${checks} FINAL-FIX CHECKS PASS`);
