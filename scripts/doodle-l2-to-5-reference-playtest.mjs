#!/usr/bin/env node
import {chromium} from 'playwright';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {requirePreviewServer} from './lib/preflight-preview.mjs';
await requirePreviewServer(5187);const origin='http://localhost:5187';const root=process.cwd();const files=['doodle-l2-teach-it','doodle-l3-tester','doodle-l4-which-way-up','doodle-l5-mixed-up-tray'];const content=JSON.parse(readFileSync(root+'/client/src/data/doodle-reference-scenes.json','utf8'));const out=process.env.SHOTS||'/tmp/five-reference-check';mkdirSync(out,{recursive:true});let checks=0;const check=(s,b)=>{assert(b,s);checks++;console.log('PASS '+s)};
const browser=await chromium.launch();
try{for(const [width,height]of(process.env.ONLY_SIZE?[process.env.ONLY_SIZE.split('x').map(Number)]:[[1366,768],[1024,768],[1180,820]])){
const ctx=await browser.newContext({viewport:{width,height},...(process.env.STATE?{storageState:process.env.STATE}:{})});await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();page.setDefaultTimeout(12000);let errors=[];page.on('pageerror',e=>errors.push(e.message));
const nextStep=()=>(width<=1024?page.locator('.studio-footer .studio-next'):page.getByRole('button',{name:/^Next step\s+→$/})).click();
 const button=async name=>{await page.getByRole('button',{name,exact:true}).click();await page.waitForTimeout(60)};
const shot=async name=>{await page.waitForFunction(()=>Array.from(document.images).every(i=>i.complete));const started=Date.now();await page.screenshot({path:`${out}/${width}-${name}.png`,animations:'disabled'});if(Date.now()-started>2000)console.log('SLOW SCREENSHOT '+name+' '+(Date.now()-started)+'ms');};
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('class-lab-v1')).state);
const ring=r=>Array.from({length:33},(_,i)=>[.5+r*Math.cos(i/32*2*Math.PI),.5+r*Math.sin(i/32*2*Math.PI)]);
const draw=async(kind,id='doodle-pad')=>{const b=await page.getByTestId(id).locator('canvas').boundingBox();assert(b);const paths={circle:ring(.3),small:ring(.1),borderline:ring(.135),triangle:[[.5,.15],[.18,.8],[.82,.8],[.5,.15]],down:[[.15,.2],[.85,.2],[.5,.85],[.15,.2]],right:[[.2,.15],[.85,.5],[.2,.85],[.2,.15]]};const pts=paths[kind];await page.mouse.move(b.x+pts[0][0]*b.width,b.y+pts[0][1]*b.height);await page.mouse.down();for(const [x,y]of pts.slice(1))await page.mouse.move(b.x+x*b.width,b.y+y*b.height,{steps:2});await page.mouse.up();};
// ── Lesson 3 "Be the test designer" (docs/ai-studio/g1-2/l3-l7-variety-outline.md) ──
// One path per run, deterministically: the question is "small circles" and tries 3-4 are drawn by
// the partner (with one "Not sure"). The guest path is played in the step's "↻ Try again" replay,
// the same board on a practice ledger, so it never touches the saved notebook.
const L3='doodle-l3-tester',QKEY='ttm-test-question:'+L3;const QUESTIONS=['Does it know small circles?','Does it know coloured-in circles?','Does it know triangles with a gap?'];let notebookLine=null;
const labels=loc=>loc.evaluateAll(b=>b.map(x=>x.getAttribute('aria-label')));
const settled=async()=>{await page.waitForTimeout(500);return state();};
const verdictName=async()=>(await page.getByTestId('doodle-verdict').getByRole('img',{name:/AI says/}).getAttribute('aria-label')).replace('AI says ','');
// the store backs up to localStorage behind a 400ms debounce (client/src/store.ts createThrottledStorage): let it settle before reading
const l3Trials=async expect=>{const read=async()=>((await state()).projects[L3]?.doodle?.trials??[]).filter(t=>t.taskId==='four-fair-tries').sort((x,y)=>x.at-y.at);if(expect===undefined){await page.waitForTimeout(600);return read();}for(let i=0;i<40;i++){const ts=await read();if(ts.length===expect)return ts;await page.waitForTimeout(100);}return read();};
const readyBtn=()=>page.getByRole('button',{name:/^(Drawing ready →|Done! Hand it back →)$/});
const rows=async scope=>({me:await scope.getByTestId('doodle-notebook-row-me').count(),partner:await scope.getByTestId('doodle-notebook-row-partner').count(),guest:await scope.getByTestId('doodle-notebook-row-guest').count()});
const sentenceFor=ts=>{const clear=ts.filter(t=>['matches','not-what-i-drew','neither'].includes(t.judgment)).length,matched=ts.filter(t=>t.judgment==='matches').length,unsure=ts.filter(t=>t.judgment==='unclear').length;return{clear,matched,unsure,right:clear===0?'We could not check any of them.':matched===clear?`All ${clear} matched this time.`:matched===0?`None of these ${clear} matched.`:`${matched} of these ${clear} matched.`};};
const judge=async(truth,{persist=true,wrongFirst=false,guest=false}={})=>{
 const said=await verdictName();const match=said===truth;const before=persist?(await l3Trials()).length:0;
 if(wrongFirst){await page.getByRole('button',{name:match?'Not what was drawn':'Yes, it matches',exact:true}).click();const la=page.getByTestId('doodle-look-again');await la.waitFor();check('a wrong judgement is refused with Look again',await la.isVisible());if(guest)check("a guest's look-again names the guest's shape",(await la.innerText()).includes("Concy's guest drew a ⭕ Circle"));if(persist)check('a refused judgement records nothing',(await l3Trials()).length===before);}
 await page.getByRole('button',{name:match?'Yes, it matches':'Not what was drawn',exact:true}).click();
 if(!match){const d=page.getByTestId('doodle-tricky-decide');await d.waitFor();check('a mismatch asks the Tricky List question in the picture layout',await d.locator('.drawing-paper').count()===1);await page.getByTestId('doodle-tricky-add').click();}
 if(persist){const after=await l3Trials(before+1);check('the judged try is recorded once',after.length===before+1);check('the recorded judgment is what the child checked',after.at(-1).judgment===(match?'matches':'not-what-i-drew')&&after.at(-1).returned===said);}
};
const ownTry=async({first=false,persist=true}={})=>{
 if(first){
  await draw('circle','doodle-test-pad');await readyBtn().click();const note=page.locator('.kind-note[role=status]');await note.waitFor();
  check('a big circle is refused for small circles',(await note.innerText()).trim()==='Too big. Draw it as small as a coin.'&&await page.getByTestId('doodle-declare-circle').count()===0);
  await page.getByRole('button',{name:'Clear the drawing',exact:true}).click();check('clearing the pad removes the refusal',await page.locator('.kind-note').count()===0);
  await draw('borderline','doodle-test-pad');await readyBtn().click();await page.waitForTimeout(60);
  check('an in-between size is never refused',await page.locator('.kind-note').count()===0&&await page.getByTestId('doodle-declare-circle').isVisible());
  await button('Change my drawing');check('Change my drawing returns to an empty pad',await readyBtn().isDisabled());
 }
 await draw('small','doodle-test-pad');await readyBtn().click();
 if(first){await page.getByTestId('doodle-declare-triangle').click();check('declaring another shape blocks Guess',await page.getByTestId('doodle-guess').isDisabled()&&(await page.locator('.kind-note').innerText()).includes('This test needs a ⭕ Circle'));}
 await page.getByTestId('doodle-declare-circle').click();await page.getByTestId('doodle-guess').click();await judge('circle',{persist,wrongFirst:first});
};
const handOver=async who=>{const h=page.getByTestId('doodle-hand-over');await h.waitFor();check('after two tries the child chooses who draws next',await h.getByRole('button',{name:'My partner',exact:true}).isVisible()&&await h.getByRole('button',{name:"Concy's guest drawings",exact:true}).isVisible());await shot(L3+'-hand-over');await h.getByRole('button',{name:who,exact:true}).click();};
const partnerTry=async unsure=>{
 check('the partner pad shows the No peeking banner',(await page.locator('.notebook-peek').innerText()).includes('No peeking'));
 await draw('small','doodle-test-pad');await page.getByRole('button',{name:'Done! Hand it back →',exact:true}).click();
 check('the partner declare offers Not sure',await page.getByTestId('doodle-declare-unsure').isVisible());
 if(!unsure){await page.getByTestId('doodle-declare-circle').click();await page.getByTestId('doodle-guess').click();return judge('circle');}
 const before=(await l3Trials()).length;await page.getByTestId('doodle-declare-unsure').click();await page.getByTestId('doodle-guess').click();await page.getByTestId('doodle-keep-unsure').waitFor();
 check('Not sure skips the match buttons',await page.getByRole('button',{name:'Yes, it matches',exact:true}).count()===0);await shot(L3+'-partner-not-sure');await page.getByTestId('doodle-keep-unsure').click();
 const after=await l3Trials(before+1);check('Not sure is kept, as unclear',after.length===before+1&&after.at(-1).judgment==='unclear');
};
const guestTry=async first=>{
 check('a guest drawing has no pad and no declare',await page.getByTestId('doodle-test-pad').count()===0&&await page.getByTestId('doodle-declare-circle').count()===0);
 check("the prompt names Concy's guest",(await page.getByTestId('doodle-bench').locator('.play-prompt h2').innerText()).includes("Concy's guest drew this."));
 await page.getByTestId('doodle-guess').click();check('Neither is not offered for a guest drawing',await page.getByTestId('doodle-neither').count()===0);await judge('circle',{persist:false,wrongFirst:first,guest:true});
};
try{for(const id of files){
 const lesson=JSON.parse(readFileSync(root+'/client/src/data/projects/'+id+'.json','utf8'));check(id+' bounded beats',lesson.tasks.every(t=>t.theory.beats.length<=5));check(id+' 45 minutes',lesson.tasks.reduce((n,t)=>n+t.estimatedMinutes,0)===45);
 await page.goto(origin+'/projects/'+id+'?bypass=on');await page.getByRole('button',{name:'Begin the story',exact:true}).click();
 for(let slide=1;slide<=8;slide++){await page.getByText('Skip →',{exact:true}).waitFor();await page.locator('img[src*="/tiny/doodle/"]').last().evaluate(async e=>{await e.decode();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});await shot(id+'-onboarding-'+slide);check('onboarding artwork loaded',await page.locator('img').evaluateAll(imgs=>imgs.some(i=>i.currentSrc.includes('/tiny/doodle/')&&i.naturalWidth>0)));const next=page.getByRole('button',{name:'Next part of the story',exact:true});if(await next.count())await next.click();else{await button('Start the game');await page.getByRole('button',{name:'Start the game',exact:true}).waitFor({state:'hidden'});break;}}
 for(const [ti,t]of lesson.tasks.entries()){
  console.log('STEP '+width+' '+id+'/'+t.id);
  for(const [bi,b]of t.theory.beats.entries()){
   if(b.options){const wrong=b.options.find(o=>!o.correct);await button(wrong.label);await button(b.options.find(o=>o.correct).label);check('native quiz stays in concepts',await page.getByTestId('doodle-bench').count()===0);}
   if(b.explainer?.diagram?.startsWith('doodle-ref-'))await page.getByTestId('reference-scene').waitFor();
   if(b.explainer?.diagram==='doodle-l3-notebook'){const nb=page.getByTestId('doodle-notebook-page');await nb.waitFor();const r=await rows(nb);check('L3 recap shows the saved notebook page',(await nb.innerText()).includes('📓 '+notebookLine)&&r.me===2&&r.partner===2);}
   if(b.explainer?.diagram==='doodle-l4-bridge'){const br=page.getByTestId('doodle-l4-bridge');await br.waitFor();check("L4 opens with the child's L3 question",(await br.innerText()).includes('You asked about turned triangles. Today you test them.'));}
   await shot(`${id}-${ti+1}-beat-${bi+1}`);
   const heading=page.locator('.reference-scene h2');if(await heading.count()){check('canvas does not repeat the step title',(await heading.innerText()).trim().toLowerCase()!==t.title.trim().toLowerCase());const contrast=await heading.evaluate(e=>{const rgb=getComputedStyle(e).color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return 1.05/(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]+.05)});check('teaching heading contrast',contrast>=4.5);}
   if(b.image)check('story artwork loaded',await page.locator('img').evaluateAll(imgs=>imgs.some(i=>i.currentSrc.includes('/tiny/doodle/')&&i.naturalWidth>0)));
   const inner=page.locator('.reference-scene .reference-space');if(await inner.count())check('teaching content fits',await inner.evaluate(e=>e.scrollHeight<=e.clientHeight+2));
   for(const line of await page.getByTestId('mentor-says').allTextContents())check('Concy ≤7 words',line.trim().split(/\s+/).length<=7);
   const frame=page.locator('.reference-scene,.collection-teaching').first();const overflow=await frame.count()?await frame.evaluate(e=>({w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight})):null;if(overflow)check('teaching frame fits',overflow.sw<=overflow.w+2&&overflow.sh<=overflow.h+2);
   if(bi<t.theory.beats.length-1)await button(b.options?'Next question':'Next part of this step');
  }
  if(t.stepType==='checkpoint'){
   await page.waitForTimeout(650);const saved=await page.evaluate(()=>localStorage.getItem('classlab.quiz.v1'));const xp=JSON.stringify((await state()).profile);
   await button('↻ Try again');for(const [qi,q]of t.theory.beats.entries()){await button(q.options.find(o=>o.correct).label);if(qi<t.theory.beats.length-1)await button('Next question');}
   await page.waitForTimeout(650);check('quiz replay preserves history',saved===await page.evaluate(()=>localStorage.getItem('classlab.quiz.v1')));check('quiz replay preserves XP',xp===JSON.stringify((await state()).profile));
  }
  if(t.stageType==='teach'){
   if(ti===lesson.tasks.length-1){await button('Finish →');await page.getByRole('heading',{name:'You did it!',exact:true}).waitFor();check(id+' reaches completion',true);await shot(id+'-finished');}
   else await page.locator('button:visible').filter({hasText:/^(Continue|Next)(.*→)?$/}).last().click();
   await page.waitForTimeout(120);continue;
  }
  await page.getByRole('button',{name:/Let's try/}).click();await page.getByTestId('doodle-bench').waitFor();const c=t.stageConfig;await shot(`${id}-${ti+1}-studio-start`);
  if(c.mode==='learn'){
   if(c.review){const tray=k=>page.getByTestId(`doodle-review-${k}`).getByTestId('doodle-review-card');const say=async(k,i,a)=>{await tray(k).nth(i).click();await page.getByTestId(`doodle-review-say-${a}`).click();await page.waitForTimeout(100);};check('no tray-level All right (F-02)',await page.getByRole('button',{name:/All right/}).count()===0);await tray('circle').first().click();await page.getByTestId('doodle-review-say-out').click();if(await page.getByTestId('doodle-review-look-again').count())await page.getByTestId('doodle-review-say-out').click();check('taken-out card leaves a short tray',await page.getByTestId('doodle-review-draw').isVisible());await page.getByTestId('doodle-review-undo').click();for(const k of ['circle','triangle']){const n=await tray(k).count();for(let i=0;i<n;i++)await say(k,i,k);}await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});await tray('circle').first().click();await page.getByTestId('doodle-review-say-out').click();if(await page.getByTestId('doodle-review-look-again').count())await page.getByTestId('doodle-review-say-out').click();await page.locator('.studio-footer .studio-next').waitFor({state:'detached'});check('changed checked tray gates Next',await page.locator('.studio-footer .studio-next').count()===0);await page.getByTestId('doodle-review-undo').click();{const n=await tray('circle').count();for(let i=0;i<n;i++)await say('circle',i,'circle');}}
   else if(c.kinds){for(let i=0;i<c.kinds.need;i++){await page.getByTestId('doodle-kind-cards').getByRole('button').first().click();await button('Put it in the Triangle tray');}}
   else if(c.teach!==false){await page.getByTestId('doodle-teach').click();}
   else{check('blank teaching card blocked',await page.getByRole('button',{name:'Put it in the Circle tray',exact:true}).isDisabled());let st=await state();const all=Object.values(st.projects).flatMap(p=>p.doodle?.cards??[]).filter(c=>c.drawnAs==='train'&&!c.retiredAt&&c.source==='child');for(const kind of ['circle','triangle'])for(let i=all.filter(c=>c.intendedClassId===kind).length;i<c.minPerClass;i++){await draw(kind);await button(`Put it in the ${kind==='circle'?'Circle':'Triangle'} tray`);}}
  }else if(c.mode==='practice'){
   const a=content.activities[c.referenceActivity];const box=page.getByTestId('reference-practice');
   if(a.steps){for(const [i,s]of a.steps.entries()){
    if(a.select){const wrong=s.choices.find((_,j)=>!s.answer.includes(j));await box.getByRole('button',{name:wrong,exact:true}).click();await button('Check my choices');check('wrong shape selection stays gated',await page.locator('.studio-footer .studio-next').count()===0);check('wrong shape is visibly selected',await box.getByRole('button',{name:wrong,exact:true}).getAttribute('data-verdict')==='wrong');await box.getByRole('button',{name:wrong,exact:true}).click();for(const j of s.answer)await box.getByRole('button',{name:s.choices[j],exact:true}).click();await button('Check my choices');}
    else{await box.getByRole('button',{name:s.choices.find((_,j)=>j!==s.answer),exact:true}).click();check('wrong choice retains visible selection',await box.locator('.activity-choice[data-verdict=wrong][aria-pressed=true]').count()===1);check('wrong practice answer stays gated',await page.locator('.studio-footer .studio-next').count()===0);await box.getByRole('button',{name:s.choices[s.answer],exact:true}).click();}
    check('accepted choice retains visible selection',await box.locator('.activity-choice[data-verdict=correct][aria-pressed=true]').count()>0);await shot(`${id}-${ti+1}-answer-${i+1}`);if(i<a.steps.length-1)await button('Next part →');
   }}else if(a.order){await button(a.order.at(-1));check('wrong order stays gated',await page.locator('.studio-footer .studio-next').count()===0);for(const v of a.order)await button(v);}
   else{
    if(a.evidence)await button('Inspect result 1');
    if(a.hypothesis){await button('A downward triangle');await button('It looks different from some examples');}
    else if(a.count){const st=await state();const ts=st.projects[id].doodle.trials.filter(t=>t.taskId===a.evidence);await button(String(ts.filter(t=>t.judgment==='matches').length));}
    else if(a.comparison){const st=await state();const l=st.projects[id].doodle;const after=l.trials.find(t=>t.taskId==='after');const before=l.trials.find(t=>t.taskId==='before'&&t.cardId===after.cardId);const b=before.judgment==='matches',m=after.judgment==='matches';await button(!b&&m?'Improved on this drawing':b&&m?'Still matched':!b&&!m?'Still did not match':'Got worse on this drawing');}
    else await button(a.choices[a.answer]);
   }
  }else if(c.mode==='question'){
   const box=page.getByTestId('doodle-question');check('three test questions are offered',JSON.stringify(await labels(box.locator('.activity-choice')))===JSON.stringify(QUESTIONS));check('Next waits for a question',await page.locator('.studio-footer .studio-next').count()===0);
   await box.getByRole('button',{name:QUESTIONS[0],exact:true}).click();check('the chosen question is kept for this session',await page.evaluate(k=>sessionStorage.getItem(k),QKEY)==='tiny');check('the pick is confirmed in words',(await box.locator('.reference-feedback').innerText()).includes('small circles'));
  }else if(c.mode==='test'&&c.question){
   if(await page.getByTestId('doodle-use-practice').count())await page.getByTestId('doodle-use-practice').click();
   check('the question chosen earlier carries into the tests',await page.getByTestId('doodle-question-inline').count()===0&&(await page.getByTestId('doodle-bench').locator('.play-prompt h2').innerText()).includes('small circle'));
   await ownTry({first:true});await ownTry();await handOver('My partner');await partnerTry(true);await partnerTry(false);
   const done=page.getByTestId('doodle-test-complete');await done.waitFor();const r=await rows(done);check('notebook rows name who drew each try',r.me===2&&r.partner===2&&r.guest===0);
   const ts=await l3Trials();const st=await state();const partners=st.projects[id].doodle.evidence.filter(e=>e.taskId==='four-fair-tries:partner').flatMap(e=>e.trialIds);
   check('four tries recorded, one of them Not sure',ts.length===4&&ts.filter(t=>t.judgment==='unclear').length===1);
   check('tries 3 and 4 are marked as drawn by my partner',JSON.stringify([...partners].sort())===JSON.stringify(ts.slice(2).map(t=>t.id).sort()));
  }else if(c.mode==='claim'){
   const ts=(await settled()).projects[id].doodle.trials.filter(t=>t.taskId===c.fromTask[0]);const s=sentenceFor(ts);const box=page.getByTestId('doodle-claim-'+t.id);
   const r=await rows(box);check('the sentence step shows every notebook row',r.me===2&&r.partner===2&&r.guest===0);
   const opts=await labels(box.locator('.reference-choices .activity-choice'));check('three sentences, exactly one fits the recorded results',opts.length===3&&opts.filter(o=>o===s.right).length===1);
   check('the Not sure try is kept but not counted in the sentence',s.unsure===1&&s.clear===3&&ts.length===4);
   await box.getByRole('button',{name:opts.find(o=>o!==s.right),exact:true}).click();check('a sentence the tries do not allow is refused',['Count the ✓ marks again.','These tries cannot show that. Say only what happened.'].includes(await box.locator('.reference-feedback').innerText())&&await page.locator('.studio-footer .studio-next').count()===0);
   await box.getByRole('button',{name:s.right,exact:true}).click();check('the fitting sentence is accepted, Not sure not counted',(await box.locator('.reference-feedback').innerText())==='Yes. Not sure tries are kept, but not counted.');
  }else if(c.mode==='nexttest'){
   const box=page.getByTestId('doodle-next-test');check('next-question options: the other questions, turned triangles, more of the same',JSON.stringify(await labels(box.locator('.activity-choice')))===JSON.stringify(['Coloured-in circles','Triangles with a gap','Triangles that point a new way','More of the same kind']));
   await box.getByRole('button',{name:'Triangles that point a new way',exact:true}).click();const nb=page.getByTestId('doodle-notebook-page');await nb.waitFor();
   const ts=(await settled()).projects[id].doodle.trials.filter(t=>t.taskId===c.fromTask[0]);const s=sentenceFor(ts);notebookLine=`Small circles: ${s.matched} of ${s.clear} matched, 1 not sure`;
   const txt=await nb.innerText();check('the notebook page shows the result line and the next question',txt.includes('📓 '+notebookLine)&&txt.includes('Next question: Triangles that point a new way'));const r=await rows(nb);check('the notebook page keeps who drew each try',r.me===2&&r.partner===2);
   const ev=(await state()).projects[id].doodle.evidence.filter(e=>e.taskId==='notebook');check('one notebook EvidenceCard holds all four tries',ev.length===1&&ev[0].trialIds.length===4&&ev[0].nextTry==='Triangles that point a new way'&&ev[0].noticed===notebookLine);
  }else if(c.mode==='test'){
   if(await page.getByTestId('doodle-use-practice').count())await page.getByTestId('doodle-use-practice').click();
   for(let i=0;i<c.tests;i++){
    await draw(c.directions?(i===0?'down':'right'):c.expects[i],'doodle-test-pad');await page.getByRole('button',{name:/Drawing ready/}).click();await page.getByTestId('doodle-declare-'+c.expects[i]).click();
    if(c.directions){check('direction blocks Guess',await page.getByTestId('doodle-guess').count()===0);if(i===0){await button('No, redraw it');check('redraw returns to empty pad',await page.getByRole('button',{name:/Drawing ready/}).isDisabled());await draw('down','doodle-test-pad');await page.getByRole('button',{name:/Drawing ready/}).click();await page.getByTestId('doodle-declare-triangle').click();}await button('Yes, I checked the direction');}
    await page.getByTestId('doodle-guess').click();const v=await page.getByTestId('doodle-verdict').getByRole('img',{name:/AI says/}).getAttribute('aria-label');const match=v.includes(c.expects[i]);await button(match?'Yes, it matches':'Not what I drew');if(await page.getByTestId('doodle-tricky-add').count())await page.getByTestId('doodle-tricky-add').click();
   }
  }else if(c.mode==='trick'){
   if(await page.getByTestId('doodle-use-practice').count())await page.getByTestId('doodle-use-practice').click();
   for(let i=0;i<3;i++){await page.getByTestId('doodle-fool-yes').click();await page.getByTestId('doodle-guess').click();const v=await page.getByRole('img',{name:/AI says/}).getAttribute('aria-label');await button(v.includes('triangle')?'Yes, it matches':'No, it differs');if(await page.getByTestId('doodle-tricky-add').count())await page.getByTestId('doodle-tricky-add').click();}
  }else if(c.mode==='fix'){
   if(await page.getByTestId('doodle-use-practice').count())await page.getByTestId('doodle-use-practice').click();await page.getByTestId('doodle-fix-run').click();if(c.phase==='after')await page.getByTestId('doodle-fix-stamp').click();
  }else throw Error('Unhandled mode '+c.mode);
  await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});if(c.referenceActivity)check('completed activity retains answer verdict',await page.locator('.reference-practice .activity-choice[data-verdict=correct][aria-pressed=true]').count()>0);await shot(`${id}-${ti+1}-studio-done`);const inner=page.locator('.reference-practice .reference-space');if(await inner.count())check('Studio activity content fits',await inner.evaluate(e=>e.scrollHeight<=e.clientHeight+2));
  if(c.mode==='test'||c.mode==='trick'){await page.waitForTimeout(650);const old=JSON.stringify((await state()).projects[id].doodle);const xp=JSON.stringify((await state()).profile);if(c.question)await page.evaluate(k=>sessionStorage.removeItem(k),QKEY);await button('↻ Try again');
   if(c.question){const inline=page.getByTestId('doodle-question-inline');await inline.waitFor();check('a lost question is asked again inline, same three choices',JSON.stringify(await labels(inline.locator('.activity-choice')))===JSON.stringify(QUESTIONS));await shot(id+'-question-inline');await inline.getByRole('button',{name:QUESTIONS[0],exact:true}).click();check('the inline pick is kept for the session',await page.evaluate(k=>sessionStorage.getItem(k),QKEY)==='tiny');}
   check('Studio replay starts fresh',await page.locator('.play-progress').getAttribute('aria-label')===`0 of ${c.tests??3} checked`);
   if(c.question){await ownTry({persist:false});await ownTry({persist:false});await handOver("Concy's guest drawings");await guestTry(true);await guestTry(false);const done=page.getByTestId('doodle-test-complete');await done.waitFor();const r=await rows(done);check("the guest path's rows are labelled Concy's guest",r.me===2&&r.guest===2&&r.partner===0&&(await done.getByTestId('doodle-notebook-row-guest').first().innerText()).includes("Concy's guest"));await shot(`${id}-${ti+1}-guest-path`);}
   await page.reload();await page.getByText('Studio',{exact:true}).click();await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});await page.waitForTimeout(650);check('Studio replay preserves ledger',old===JSON.stringify((await state()).projects[id].doodle));check('Studio replay preserves XP',xp===JSON.stringify((await state()).profile));}
  const bounds=await page.locator('.doodle-play-content').evaluate(e=>({w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight}));check('Studio outer frame fits',bounds.sw<=bounds.w+2&&bounds.sh<=bounds.h+2);await nextStep();await page.waitForTimeout(120);
 }
 await page.waitForTimeout(600);const st=await state();writeFileSync(`${out}/${width}-${id}-state.json`,JSON.stringify(st.projects[id],null,2));check(id+' no runtime errors',errors.length===0);await ctx.storageState({path:`${out}/${width}-${id}-browser-state.json`});
}
const st=await state();const five=st.projects[files[3]].doodle;const before=five.trials.filter(t=>t.taskId==='before'),after=five.trials.filter(t=>t.taskId==='after');check('same held-out identities',JSON.stringify(before.map(t=>t.cardId).sort())===JSON.stringify(after.map(t=>t.cardId).sort()));check('comparison uses different models',before[0].modelId!==after[0].modelId);check('test cards never trained',five.datasetVersions.every(d=>before.every(t=>!d.cardIds.includes(t.cardId))));
}catch(e){await shot('FAILURE');writeFileSync(out+'/failure.txt',await page.locator('body').innerText());throw e;}finally{await ctx.close();}
}}finally{await browser.close();}
console.log(`ALL ${checks} REFERENCE CHECKS PASS`);
