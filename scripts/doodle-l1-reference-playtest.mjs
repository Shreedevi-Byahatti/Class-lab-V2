#!/usr/bin/env node
// Local-only Lesson 1 regression: every beat, Studio gate, Concy limit and real drawing.
import {chromium} from 'playwright';
import {fileURLToPath} from 'node:url';
import {runnerOrigin} from './lib/runner-origin.mjs';
// ORIGIN (exactly staging, or a localhost dev server) + STATE (a student play-session
// storageState) replay the same plays as a real student; there is no ?bypass then.
const {origin,bypass:BYPASS}=await runnerOrigin(process.env.PORT||'5187');
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('..',import.meta.url));
const lesson=JSON.parse(readFileSync(root+'/client/src/data/projects/doodle-l1-two-jobs.json','utf8'));
assert(lesson.tasks.every(t=>t.theory.beats.length<=5));assert.equal(lesson.tasks.reduce((n,t)=>n+t.estimatedMinutes,0),45);
const checkpoints=lesson.tasks.filter(t=>t.stepType==='checkpoint');assert.deepEqual(checkpoints.map(t=>t.theory.beats.length),[3,5]);assert(checkpoints.every(t=>t.stageType==='teach'&&!t.stageConfig));assert.equal(lesson.tasks.at(-2).id,'final-check');
const out=process.env.SHOTS||'/tmp/l1-reference-review';mkdirSync(out,{recursive:true});
function checkDialogue(x){if(Array.isArray(x))x.forEach(checkDialogue);else if(x&&typeof x==='object')for(const [k,v]of Object.entries(x)){if(k==='say')assert(v.trim().split(/\s+/).length<=7,'Long Concy line: '+v);checkDialogue(v);}}checkDialogue(lesson);
const browser=await chromium.launch();let count=0;const checks=(name,ok)=>{assert(ok,name);count++;console.log('PASS '+name)};
try{for(const [width,height] of (process.env.ONLY_SIZE?[process.env.ONLY_SIZE.split('x').map(Number)]:[[1366,768],[1024,768],[1180,820]])){
 const ctx=await browser.newContext({viewport:{width,height},...(process.env.STATE?{storageState:process.env.STATE}:{})});await ctx.addInitScript(()=>{const t=localStorage.getItem('classlab_student_token');if(t)window.__storeKey='class-lab-v1:stu-'+t;});await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);const seen=[];
 const button=async(name)=>{await page.getByRole('button',{name,exact:true}).click();await page.waitForTimeout(80*Number(process.env.WAIT_SCALE||1))};
 const shot=async name=>page.screenshot({path:out+'/'+width+'-'+name+'.png'});
 const solve=async(kind)=>{
  if(kind==='doodle-first-repair'||kind==='doodle-first-missing'){await button('Circle');const hint=page.getByTestId('mentor-says');checks('wrong-answer Concy stays short',(await hint.innerText()).trim().split(/\s+/).length<=7);checks('hint appears only in Concy',await page.locator('.first-feedback').innerText()==='');checks(kind+' wrong answer stays gated',await page.getByRole('button',{name:'Next part of this step',exact:true}).count()===0);await button('Triangle');}
  else if(kind==='doodle-teach-neither'){await button('Circle');await button('Neither shape');checks('Neither answer stays highlighted',await page.getByRole('button',{name:'Neither shape',exact:true}).getAttribute('data-verdict')==='correct');}
  else if(kind==='doodle-teach-evidence'){await button('Keep only the answer');await button('Keep both');}
  else throw new Error('Unhandled interaction '+kind);
 };
 await page.goto(origin+'/projects/doodle-l1-two-jobs'+BYPASS);await page.getByRole('button',{name:/Begin the story/}).click();for(let i=0;i<2;i++)await page.locator('button:visible').filter({hasText:/^Next →$/}).last().click();await button('Start the game');
 for(const [ti,task]of lesson.tasks.entries()){
  for(const [bi,beat]of task.theory.beats.entries()){
   if(beat.interaction)await solve(beat.interaction);
   if(beat.type==='question'){await page.getByRole('button',{name:beat.options.find(o=>!o.correct).label,exact:true}).click();await page.getByRole('button',{name:beat.options.find(o=>o.correct).label,exact:true}).click();checks('checkpoint remains in LabConcepts',await page.getByTestId('doodle-bench').count()===0);}
   for(const line of await page.locator('[data-testid=mentor-says]').allTextContents())checks('Concy has at most seven words',line.trim().split(/\s+/).length<=7);
   const content=await page.locator('main').innerText();seen.push({step:task.title,beat:bi+1,text:content});
   checks(`${width} ${task.id} beat ${bi+1} has no filler`,!content.includes('Look closely. Let’s find out together.'));
   if(!beat.say&&!beat.interaction)checks(`${width} ${task.id} beat ${bi+1} no forced Concy`,await page.getByTestId('mentor-says').count()===0);
   const frame=page.locator('.first-teaching,.l1-lesson-chapter,.l1-teaching').first();const box=await frame.count()?await frame.evaluate(e=>({h:e.clientHeight,sh:e.scrollHeight,w:e.clientWidth,sw:e.scrollWidth})):null;
   if(box)checks(`${width} ${task.id} beat ${bi+1} fits`,box.sh<=box.h+2&&box.sw<=box.w+2);
   await shot(`${ti+1}-beat-${bi+1}`);
   if(bi<task.theory.beats.length-1)await button(beat.type==='question'?'Next question':'Next part of this step');
  }
  if(task.stepType==='checkpoint'){
   const original=await page.evaluate(()=>localStorage.getItem('classlab.quiz.v1'));
   await button('↻ Try again');for(const [qi,q]of task.theory.beats.entries()){await button(q.options.find(o=>o.correct).label);if(qi<task.theory.beats.length-1)await button('Next question');}
   checks('quiz replay preserves original answers',original===await page.evaluate(()=>localStorage.getItem('classlab.quiz.v1')));

  }
  if(task.stageType==='teach'){if(ti===lesson.tasks.length-1){await shot('final-recap');await button('Finish →');await page.getByRole('heading',{name:'You did it!',exact:true}).waitFor();checks('final Finish reaches completion celebration',true);continue;}await page.locator('button:visible').filter({hasText:/^(Continue|Next)(.*→)?$/}).last().click();await page.waitForTimeout(120);continue;}
  await page.getByRole('button',{name:/Let's try/}).click();await page.getByTestId('doodle-bench').waitFor();checks(`${width} ${task.id} final CTA opens Studio`,await page.getByTestId('doodle-bench').isVisible());
  const mode=task.stageConfig.mode;
  if(mode==='sort'){
   for(const [i,g]of ['circle','triangle','circle','triangle'].entries()){await button('Picture '+(i+1));await button('Label picture '+g)}await button('To decorate the picture');checks('sort explanation gate',await page.locator('.studio-footer .studio-next').count()===0);await button('To tell the AI the group');
  }else if(mode==='practice'){
   const a=task.stageConfig.practiceActivity;
   if(a==='identity'||a==='jobs'){
    const answers=a==='identity'?['People','Pictures with names']:['Speech AI','No, it has only two names'];
    for(let i=0;i<2;i++){await button(answers[i]);checks('L1 accepted answer remains visibly selected',await page.getByRole('button',{name:answers[i],exact:true}).getAttribute('data-verdict')==='correct');if(i===0)await button('Next visitor →');}
   }else if(a==='predict'){await page.getByTestId('doodle-predict-unsure').click();await button('Guess!');checks('prediction waits for comparison',await page.locator('.studio-footer .studio-next').count()===0);await button('Same name');checks('wrong comparison stays gated',await page.locator('.studio-footer .studio-next').count()===0);await button('I chose Not sure');checks('prediction retained',await page.locator('.prediction-token').isVisible());}
   else if(a==='trace'){const panel=page.getByTestId('teach-shelf');await panel.getByRole('button').nth(0).click();await panel.getByRole('button').nth(1).click();await button('Try a new picture');await button('Show its guess');}
   else if(a==='debug'){await button('Ask the AI');await button('Accept it');checks('debug correction gate',await page.getByRole('button',{name:'Repair a practice example →',exact:true}).count()===0);await button('Say it does not match');await button('Repair a practice example →');await button('Triangle');await button('Circle');await page.locator('.studio-mentor').filter({hasText:'That name fits. Tell someone why.'}).waitFor();checks('debug mentor updates after repair',true);}
  }else if(mode==='demo'){
   for(let i=0;i<3;i++){await page.getByTestId('doodle-predict-unsure').click();await page.getByTestId('doodle-guess').click();if(i===0){await button('Did not match');await button('Did not match');checks('contradiction gets feedback',await page.getByTestId('doodle-look-again').isVisible())}await button(i===2?'Not sure':'It matched');}
  }else if(mode==='test'){
   const paths=[Array.from({length:33},(_,i)=>[.5+.3*Math.cos(i/32*2*Math.PI),.5+.3*Math.sin(i/32*2*Math.PI)]),[[.5,.15],[.2,.8],[.8,.8],[.5,.15]],[[.15,.7],[.3,.3],[.5,.7],[.7,.3],[.85,.7]]];
   for(let i=0;i<3;i++){const pad=await page.getByTestId('doodle-test-pad').locator('canvas').boundingBox();await page.mouse.move(pad.x+paths[i][0][0]*pad.width,pad.y+paths[i][0][1]*pad.height);await page.mouse.down();for(const [x,y]of paths[i].slice(1))await page.mouse.move(pad.x+x*pad.width,pad.y+y*pad.height,{steps:2});await page.mouse.up();await page.getByRole('button',{name:/Drawing ready/}).click();await page.getByTestId('doodle-predict-unsure').click();await page.getByTestId('doodle-guess').click();if(i===2){await page.getByTestId('doodle-neither').click();if(await page.getByTestId('doodle-look-again').count())await page.getByTestId('doodle-neither').click();}else{const v=await page.getByTestId('doodle-verdict').getByRole('img',{name:/AI says/}).getAttribute('aria-label');if(v.includes(i===0?'circle':'triangle'))await button('Yes, it matches');else{await button('Not what I drew');await button(i===0?'⭕ Circle':'🔺 Triangle');}}if(await page.getByTestId('doodle-tricky-add').count())await page.getByTestId('doodle-tricky-add').click();}
  }else if(mode==='list'){const cards=await page.getByTestId('doodle-tour-entry').count();for(let i=0;i<cards;i++){if(i)await page.getByRole('button',{name:/Back to drawings/}).click();await page.getByTestId('doodle-tour-entry').nth(i).click();}}
  else if(mode==='quiz'){for(const [i,label]of ['Say it is wrong','Pictures with names','Before Guess'].entries()){await page.getByRole('button',{name:new RegExp(label)}).click();await page.getByRole('button',{name:i===2?/See my drawings/:/Next question/}).click();}continue;}
  else if(mode==='gallery'){await button('Explain drawing 3');await button('AI guesses are always right');await button('I need to check AI guesses');}
  for(const line of await page.locator('.studio-mentor').allTextContents())checks('Studio Concy has at most seven words',line.trim().split(/\s+/).length<=7);
  const bounds=await page.locator('.doodle-play-content').evaluate(e=>({h:e.clientHeight,sh:e.scrollHeight,w:e.clientWidth,sw:e.scrollWidth}));checks(`${width} ${task.id} Studio fits`,bounds.sh<=bounds.h+2&&bounds.sw<=bounds.w+2);await shot(`${ti+1}-studio`);
  if(['demo','test'].includes(mode)){
   // Persistence is throttled by 400 ms. Observe the committed baseline first.
   await page.waitForFunction((expected)=>JSON.parse(localStorage.getItem(window.__storeKey||'class-lab-v1')).state.projects['doodle-l1-two-jobs'].doodle.trials.length===expected,mode==='demo'?3:6);
   const xpBefore=await page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem(window.__storeKey||'class-lab-v1')).state.profile));
   const original=await page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem(window.__storeKey||'class-lab-v1')).state.projects['doodle-l1-two-jobs'].doodle));
   await button('↻ Try again');checks('replay opens a fresh activity',await page.locator('.play-progress').getAttribute('aria-label')==='0 of 3 checked');
   if(mode==='demo'){await page.getByTestId('doodle-predict-unsure').click();await page.getByTestId('doodle-guess').click();await button('It matched');}
   await page.reload();await page.getByText('Studio',{exact:true}).click();await page.waitForTimeout(600);checks('practice awards no extra XP',xpBefore===await page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem(window.__storeKey||'class-lab-v1')).state.profile)));const after=await page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem(window.__storeKey||'class-lab-v1')).state.projects['doodle-l1-two-jobs'].doodle));if(original!==after)writeFileSync(out+'/replay-diff.json',JSON.stringify({before:JSON.parse(original),after:JSON.parse(after)},null,2));checks('practice preserves original evidence',original===after);
  }
  if(mode!=='gallery')await page.locator('.studio-footer .studio-next').click();await page.waitForTimeout(150);
 }
 checks('no replay strips',await page.locator('.practice-bar').count()===0);checks(`${width} no browser errors`,errors.length===0);const trials=await page.evaluate(()=>JSON.parse(localStorage.getItem(window.__storeKey||'class-lab-v1')).state.projects['doodle-l1-two-jobs'].doodle.trials);checks('only real Studio tests enter ledger',trials.length===6);writeFileSync(out+'/beat-review-'+width+'.json',JSON.stringify(seen,null,2));await ctx.storageState({path:`${out}/${width}-doodle-l1-two-jobs-browser-state.json`});await ctx.close();
}}finally{await browser.close()}
console.log(`ALL ${count} AUDIT CHECKS PASS`);
