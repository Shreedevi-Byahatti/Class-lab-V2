#!/usr/bin/env node
import {chromium} from 'playwright';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {requirePreviewServer} from './lib/preflight-preview.mjs';
await requirePreviewServer(5187);const origin='http://localhost:5187';const root=process.cwd();const files=(process.env.ONLY_LESSON?[process.env.ONLY_LESSON]:['doodle-l6-mystery','doodle-l7-make-it-do','doodle-l8-studio-swap','doodle-l9-ready-for-guests']);const content=JSON.parse(readFileSync(root+'/client/src/data/doodle-reference-scenes.json','utf8'));const out=process.env.SHOTS||'/tmp/l69-reference-check';mkdirSync(out,{recursive:true});let checks=0;const check=(s,b)=>{assert(b,s);checks++;console.log('PASS '+s)};
const browser=await chromium.launch();
try{for(const [width,height]of(process.env.ONLY_SIZE?[process.env.ONLY_SIZE.split('x').map(Number)]:[[1366,768],[1024,768],[1180,820]])){
const ctx=await browser.newContext({viewport:{width,height},storageState:process.env.STATE||'/tmp/bash-final-1024/1024-doodle-l5-mixed-up-tray-browser-state.json'});await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();page.setDefaultTimeout(12000);let errors=[];page.on('pageerror',e=>errors.push(e.message));
const nextStep=()=>(width<=1024?page.locator('.studio-footer .studio-next'):page.getByRole('button',{name:/^Next step\s+→$/})).click();
 const button=async name=>{await page.getByRole('button',{name,exact:true}).click();await page.waitForTimeout(60)};
const shot=async name=>{await page.waitForFunction(()=>Array.from(document.images).every(i=>i.complete));const started=Date.now();await page.screenshot({path:`${out}/${width}-${name}.png`,animations:'disabled'});if(Date.now()-started>2000)console.log('SLOW SCREENSHOT '+name+' '+(Date.now()-started)+'ms');};
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('class-lab-v1')).state);
const draw=async(kind,id='doodle-pad')=>{const b=await page.getByTestId(id).locator('canvas').boundingBox();assert(b);const paths={circle:Array.from({length:33},(_,i)=>[.5+.3*Math.cos(i/32*2*Math.PI),.5+.3*Math.sin(i/32*2*Math.PI)]),triangle:[[.5,.15],[.18,.8],[.82,.8],[.5,.15]],down:[[.15,.2],[.85,.2],[.5,.85],[.15,.2]],right:[[.2,.15],[.85,.5],[.2,.85],[.2,.15]]};const pts=paths[kind]??[[.15,.2],[.85,.35],[.15,.55],[.85,.8]];await page.mouse.move(b.x+pts[0][0]*b.width,b.y+pts[0][1]*b.height);await page.mouse.down();for(const [x,y]of pts.slice(1))await page.mouse.move(b.x+x*b.width,b.y+y*b.height,{steps:2});await page.mouse.up();};
const connect=async(type,targetType,label)=>{
 const move=await page.evaluate(({type,targetType,label})=>{const ws=window.__ws;const b=ws.getAllBlocks(false).find(b=>b.type===type&&!b.getParent());const target=ws.getAllBlocks(false).find(b=>b.type===targetType&&(targetType==='doodle_when_checked'?b.getFieldValue('LABEL')===label:b.getRootBlock().getFieldValue('LABEL')===label));if(!b||!target)throw Error('Missing loose block '+type);const source=b.previousConnection.getOffsetInBlock();const base=b.getRelativeToSurfaceXY();const con=targetType==='doodle_when_checked'?target.getInput('DO').connection:target.nextConnection;const xy=con.getOffsetInBlock();const dest=target.getRelativeToSurfaceXY();const r=b.getSvgRoot().getBoundingClientRect();return{x:r.x+40,y:r.y+15,dx:(dest.x+xy.x-base.x-source.x)*ws.scale,dy:(dest.y+xy.y-base.y-source.y)*ws.scale};},{type,targetType,label});
 await page.mouse.move(move.x,move.y);await page.mouse.down();await page.mouse.move(move.x+8,move.y+8,{steps:3});await page.mouse.move(move.x+move.dx,move.y+move.dy,{steps:20});await page.mouse.up();await page.waitForTimeout(450);
};
const playWorld=async(t,ti,id)=>{
 await page.locator('[data-world]').waitFor();await page.waitForFunction(()=>!!window.__ws);await page.waitForTimeout(350);
 if(t.stageConfig.mode==='check'){
 const label=t.stageConfig.focus;await connect('world_open','doodle_when_checked',label);await connect('world_play','world_open',label);
 check('real pointer drags connect the actions',await page.evaluate(()=>window.__ws.getTopBlocks(false).every(b=>b.type==='doodle_when_checked')));
 }
 await page.locator('button[aria-label="Play"]').filter({hasText:'▶️'}).first().click();await page.waitForFunction(()=>document.querySelector('[data-world]')?.getAttribute('data-listening')==='1');
 if(t.stageConfig.mode==='check'){
 for(const label of t.stageConfig.labelsNeeded===1?['circle']:['triangle','circle']){await page.getByTestId('codecheck-'+label).click();await page.waitForFunction(()=>document.querySelector('[data-world]')?.getAttribute('data-busy')==='1');await page.waitForFunction(()=>document.querySelector('[data-world]')?.getAttribute('data-busy')==='0');await page.waitForTimeout(600);}
 }else{
 await draw('outside','doodle-test-pad');await page.getByTestId('doodle-guess').click();check('live board asks what was drawn before showing the answer',await page.getByTestId('doodle-declare').count()===1&&await page.getByTestId('world-neither').count()===0);await page.getByTestId('world-declare-outside').click();await page.getByTestId('world-neither').click();check('Neither starts no world action',await page.locator('[data-world=""]').count()===1);
 await page.getByTestId('doodle-test-pad').getByRole('button',{name:/Clear/}).click().catch(()=>{});await draw('circle','doodle-test-pad');await page.getByTestId('doodle-guess').click();await page.getByTestId('world-declare-a').click();const txt=await page.getByTestId('doodle-verdict').innerText();check('live circle gets expected name',/Circle/.test(txt));await page.getByTestId('world-no').click();check('a ❌ on a right guess is refused, not praised as a catch',await page.getByTestId('doodle-look-again').count()===1&&!/Good catch/.test(await page.locator('body').innerText()));await page.getByTestId('world-yes').click();await page.waitForTimeout(2600);
 }
 await shot(id+'-'+(ti+1)+'-world-done');const next=page.getByRole('button',{name:/^Next step\s+→$/});await next.waitFor();await next.click();await page.waitForTimeout(200);
};
// ── Lesson 7 "Be the booth's human checker" (docs/ai-studio/g1-2/l3-l7-variety-outline.md) ──
// The delivery pack (packs.ts doodle-l7-delivery) in its fixed order, with each picture's true place,
// and the reason booth.ts must give for each wrong place (written here from the spec, not imported).
const DELIVERY=[['circle','taught'],['cloud','outside'],['triangle','taught'],['star','outside'],['half','ask'],['heart','outside']];
const EMOJI={circle:'⭕',triangle:'🔺'},NAME={circle:'Circle',triangle:'Triangle'};const WHY={star:'A star has 5 points.',cloud:'A cloud is bumpy all round.',heart:'A heart has a dip at the top.'};
const reasonFor=(tag,truth,place)=>truth==='taught'?(place==='outside'?`This is a ${EMOJI[tag]}. It is one of its taught shapes.`:`You can tell what this is. It is a ${EMOJI[tag]}.`):truth==='ask'?'Can you tell what it was meant to be? The maker can.':place==='taught'?`${WHY[tag]} Its shapes are ⭕ and 🔺.`:`You can tell this is a ${tag}. It is not one of its shapes.`;
let guideCounts=null;
// the store backs up to localStorage behind a 400ms debounce (client/src/store.ts createThrottledStorage)
const settled=async()=>{await page.waitForTimeout(600);return state();};
const stepTrials=async(id,tasks,expect)=>{const read=async()=>((await state()).projects[id]?.doodle?.trials??[]).filter(t=>tasks.includes(t.taskId)).sort((x,y)=>x.at-y.at);if(expect===undefined){await page.waitForTimeout(600);return read();}for(let i=0;i<40;i++){const ts=await read();if(ts.length===expect)return ts;await page.waitForTimeout(100);}return read();};
const guideSplit=ts=>({use:ts.filter(t=>['matches','not-what-i-drew'].includes(t.judgment)).length,ask:ts.filter(t=>['neither','unclear'].includes(t.judgment)).length,maker:ts.filter(t=>t.judgment==='unclear').length,notShape:ts.filter(t=>t.judgment==='neither').length});
const checkGuide=async(g,want,where)=>{const cols=g.locator('section');check(where+': the guide has its two columns',await cols.count()===2&&(await cols.nth(0).locator('h3').innerText())==='Use it for these, and check every answer'&&(await cols.nth(1).locator('h3').innerText())==='Ask us about these');
 check(where+': every routed picture sits in the right column',await cols.nth(0).locator('.guide-item').count()===want.use&&await cols.nth(1).locator('.guide-item').count()===want.ask);
 const askText=await cols.nth(1).locator('.guide-said').allInnerTexts();check(where+': ask column says why',askText.filter(x=>x==='Ask the maker').length===want.maker&&askText.filter(x=>x==='Not its shape').length===want.notShape);
 const useText=await cols.nth(0).locator('.guide-said').allInnerTexts();check(where+': use column shows each answer with its check',useText.length===want.use&&useText.every(x=>/^said\s.*[✓✗]$/.test(x.trim())));};
try{for(const id of files){
 const lesson=JSON.parse(readFileSync(root+'/client/src/data/projects/'+id+'.json','utf8'));check(id+' bounded beats',lesson.tasks.every(t=>t.theory.beats.length<=5));check(id+' 45 minutes',lesson.tasks.reduce((n,t)=>n+t.estimatedMinutes,0)===45);
 await page.goto(origin+'/projects/'+id+'?bypass=on');await page.getByRole('button',{name:'Begin the story',exact:true}).click();
 for(let slide=1;slide<=8;slide++){await page.getByText('Skip →',{exact:true}).waitFor();await page.locator('img[src*="/tiny/doodle/"]').last().evaluate(async e=>{await e.decode();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});await shot(id+'-onboarding-'+slide);check('onboarding artwork loaded',await page.locator('img').evaluateAll(imgs=>imgs.some(i=>i.currentSrc.includes('/tiny/doodle/')&&i.naturalWidth>0)));const next=page.getByRole('button',{name:'Next part of the story',exact:true});if(await next.count())await next.click();else{await button('Start the game');await page.getByRole('button',{name:'Start the game',exact:true}).waitFor({state:'hidden'});break;}}
 for(const [ti,t]of lesson.tasks.entries()){
  console.log('STEP '+width+' '+id+'/'+t.id);
  for(const [bi,b]of t.theory.beats.entries()){
   if(b.options){const wrong=b.options.find(o=>!o.correct);await button(wrong.label);await button(b.options.find(o=>o.correct).label);check('native quiz stays in concepts',await page.getByTestId('doodle-bench').count()===0);}
   if(b.explainer?.diagram?.startsWith('doodle-ref-'))await page.getByTestId('reference-scene').waitFor();
   if(b.explainer?.diagram==='doodle-l7-guide'){const g=page.getByTestId('doodle-booth-guide');await g.waitFor();await checkGuide(g,guideCounts,'L7 recap');}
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
  await page.getByRole('button',{name:/Let's try/}).click();const c=t.stageConfig; if(t.stageType==='world'){await playWorld(t,ti,id);continue;} await page.getByTestId('doodle-bench').waitFor();await shot(`${id}-${ti+1}-studio-start`);
  if(c.referenceActivity==='world-plan'){
 await page.getByTestId('plan-world-ocean').click();await button('fish swim');await page.getByTestId('plan-next').click();await page.getByTestId('plan-world-space').click();await button('rocket launch');await page.getByTestId('plan-save').click();
 }else if(c.mode==='sneaky'){
 await page.getByTestId('doodle-sneaky-run').click();await page.getByTestId('doodle-sneaky-other').first().click();check('wrong teaching card does not unlock Move',await page.getByTestId('doodle-sneaky-move').count()===0);await page.getByTestId('doodle-sneaky-card').click();await page.getByTestId('doodle-sneaky-move').click();check('moving alone does not unlock retest',await page.getByTestId('doodle-sneaky-rerun').count()===0);await shot(id+'-moved-not-taught');await page.getByTestId('doodle-sneaky-teach').click();await page.getByTestId('doodle-sneaky-rerun').click();
 }else if(c.mode==='check'){
 const st=await state();let cards=Object.values(st.projects).flatMap(p=>p.doodle?.cards??[]).filter(c=>c.drawnAs==='train'&&!c.retiredAt&&(c.source==='child'||['doodle-l5-kinds','doodle-l9-friend'].includes(c.pack?.id)));
 const count=await page.getByTestId('doodle-check-strip').getByRole('button').count();
 for(let i=0;i<count;i++){const selected=page.getByTestId('doodle-check-strip').getByRole('button').nth(i);await selected.click();const name=cards[i]?.intendedClassId==='triangle'?'Triangle':'Circle';await button(name);await button('Next picture');}
 await page.getByTestId('doodle-check-finish').click();
 }else if(c.mode==='teachone'){
 if(await page.getByRole('button',{name:'Keep the real results and try a fresh drawing',exact:true}).count()){await button('Invent a mistake to repair');await button('Keep the real results and try a fresh drawing');}
 else{await button('Circle teaching group');if(await page.getByRole('button',{name:'Triangle teaching group',exact:true}).count())await button('Triangle teaching group');await page.getByTestId('doodle-teachone-teach').click();await page.getByTestId('doodle-teachone-try').click();}
 }else if(c.mode==='star'){
 const entries=page.getByTestId('doodle-star-entry');if(await entries.count()){await entries.first().click();await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});await entries.first().click();await page.locator('.studio-footer .studio-next').waitFor({state:'detached'});check('unstar re-gates completion',await page.locator('.studio-footer .studio-next').count()===0);check('unstar also gates sidebar completion',await page.getByRole('button',{name:/^Next step\s+→$/}).count()===0);await entries.first().click();}else await button('A real matching test and its limits');
 }else if(c.mode==='learn'){
   if(c.review){const tray=k=>page.getByTestId(`doodle-review-${k}`).getByTestId('doodle-review-card');const say=async(k,i,a)=>{await tray(k).nth(i).click();await page.getByTestId(`doodle-review-say-${a}`).click();await page.waitForTimeout(100);};check('no tray-level All right (F-02)',await page.getByRole('button',{name:/All right/}).count()===0);await tray('circle').first().click();await page.getByTestId('doodle-review-say-out').click();if(await page.getByTestId('doodle-review-look-again').count())await page.getByTestId('doodle-review-say-out').click();check('taken-out card leaves a short tray',await page.getByTestId('doodle-review-draw').isVisible());await page.getByTestId('doodle-review-undo').click();for(const k of ['circle','triangle']){const n=await tray(k).count();for(let i=0;i<n;i++)await say(k,i,k);}await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});await tray('circle').first().click();await page.getByTestId('doodle-review-say-out').click();if(await page.getByTestId('doodle-review-look-again').count())await page.getByTestId('doodle-review-say-out').click();await page.locator('.studio-footer .studio-next').waitFor({state:'detached'});check('changed checked tray gates Next',await page.locator('.studio-footer .studio-next').count()===0);await page.getByTestId('doodle-review-undo').click();{const n=await tray('circle').count();for(let i=0;i<n;i++)await say('circle',i,'circle');}}
   else if(c.kinds){for(let i=0;i<c.kinds.need;i++){await page.getByTestId('doodle-kind-cards').getByRole('button').first().click();await button('Put it in the Triangle tray');}}
   else if(c.teach!==false){await page.getByTestId('doodle-teach').click();}
   else{check('blank teaching card blocked',await page.getByRole('button',{name:'Put it in the Circle tray',exact:true}).isDisabled());let st=await state();const all=Object.values(st.projects).flatMap(p=>p.doodle?.cards??[]).filter(c=>c.drawnAs==='train'&&!c.retiredAt&&(c.source==='child'||['doodle-l5-kinds','doodle-l9-friend'].includes(c.pack?.id)));for(const kind of ['circle','triangle'])for(let i=all.filter(c=>c.intendedClassId===kind).length;i<c.minPerClass;i++){await draw(kind);await button(`Put it in the ${kind==='circle'?'Circle':'Triangle'} tray`);}}
  }else if(c.mode==='practice'){
   const a=content.activities[c.referenceActivity];const box=page.getByTestId('reference-practice');
   if(c.referenceActivity==='l7-repair-check')check('Fix the booth sign: problem, new sign, then triangle / zigzag / half a shape',a.steps.length===5&&a.steps[1].choices[a.steps[1].answer]==='⭕ 🔺: use it and check. Others: ask us.'&&JSON.stringify(a.steps.slice(2).map(s=>[s.cards[0].label,s.choices[s.answer]]))===JSON.stringify([['Triangle','Use it, then check'],['Zigzag','Ask us'],['Half a shape','Ask the maker']]));
   if(c.referenceActivity==='l7-neither-unsure')check('the unsure choice is now Ask the maker',a.steps.every(s=>s.choices.includes('Ask the maker')&&!s.choices.includes('Not sure')));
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
  }else if(c.mode==='route'){
   if(await page.getByTestId('doodle-use-practice').count())await page.getByTestId('doodle-use-practice').click();
   for(const [i,[tag,place]]of DELIVERY.entries()){
    const board=page.getByTestId('doodle-route');await board.waitFor();check(`delivery ${i+1}: the places wait for a Guess`,await page.getByTestId('route-taught').count()===0);
    await page.getByTestId('doodle-guess').click();const said=(await board.getByRole('img',{name:/AI says/}).getAttribute('aria-label')).replace('AI says ','');
    for(const wrong of ['taught','outside','ask'].filter(p=>p!==place)){
     await page.getByTestId('route-'+wrong).click();const hint=page.getByTestId('route-hint');await hint.waitFor();
     check(`${tag} sent to ${wrong} is refused with the picture's reason`,(await hint.innerText()).trim()===reasonFor(tag,place,wrong));
     if(wrong==='taught'){const v=page.getByTestId('route-visitor');check(`${tag}: the pretend visitor sees the AI's real answer`,(await v.innerText()).includes(`the AI would tell them “${NAME[said]??said}”`));if(i===1)await shot(id+'-route-visitor');}
     else check(`${tag}: no visitor card for ${wrong}`,await page.getByTestId('route-visitor').count()===0);
    }
    check(`${tag}: refused places record nothing`,(await stepTrials(id,[t.id])).length===i);
    await page.getByTestId('route-'+place).click();
    if(place==='taught'){
     const right=said===tag;check(`${tag}: a taught shape asks whether the answer is right`,await page.getByTestId('route-hint').count()===0&&await page.getByTestId('route-right').isVisible());
     await page.getByTestId(right?'route-wrong':'route-right').click();await page.getByTestId('route-check-hint').waitFor();
     check(`${tag}: a wrong ✓/✗ on the AI's answer is refused`,await page.getByTestId('route-taught').count()===0&&(await stepTrials(id,[t.id])).length===i);
     await page.getByTestId(right?'route-right':'route-wrong').click();
    }
    const ts=await stepTrials(id,[t.id],i+1);const card=(await state()).projects[id].doodle.cards.find(x=>x.id===ts.at(-1)?.cardId);
    check(`${tag}: routed and recorded as what really happened`,ts.length===i+1&&ts.at(-1).returned===said&&ts.at(-1).judgment===({taught:said===tag?'matches':'not-what-i-drew',outside:'neither',ask:'unclear'})[place]&&card?.pack?.cardId==='delivery-'+tag);
   }
   const done=page.getByTestId('doodle-route-done');await done.waitFor();check('all 6 delivery pictures routed',(await stepTrials(id,[t.id])).length===6);
   await checkGuide(done.getByTestId('doodle-booth-guide'),guideSplit(await stepTrials(id,[t.id])),'delivery done');
  }else if(c.mode==='guide'){
   const g=page.getByTestId('doodle-booth-guide');await g.waitFor();const ts=await stepTrials(id,c.fromTask);guideCounts=guideSplit(ts);
   check('the guide is built from the delivery and the mystery drawings',ts.filter(x=>x.taskId==='mixed-delivery').length===6&&ts.filter(x=>x.taskId==='mystery-drawings').length===lesson.tasks.find(x=>x.id==='mystery-drawings').stageConfig.tests&&guideCounts.use+guideCounts.ask===ts.length);
   await checkGuide(g,guideCounts,'booth guide');check('Next waits for the guide to go up',await page.locator('.studio-footer .studio-next').count()===0);
   const before=JSON.stringify((await settled()).projects[id].doodle);await page.getByTestId('doodle-guide-up').click();await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});
   check('putting the guide up stores nothing new',before===JSON.stringify((await settled()).projects[id].doodle));
  }else if(c.mode==='test'){
   if(await page.getByTestId('doodle-use-practice').count())await page.getByTestId('doodle-use-practice').click();
   for(let i=0;i<c.tests;i++){
    await draw(c.directions?(i===0?'down':'right'):c.expects[i],'doodle-test-pad');await page.getByRole('button',{name:/Drawing ready/}).click();await page.getByTestId('doodle-declare-'+c.expects[i]).click();
    if(c.directions){check('direction blocks Guess',await page.getByTestId('doodle-guess').isDisabled());if(i===0){await button('No, redraw it');check('redraw returns to empty pad',await page.getByRole('button',{name:/Drawing ready/}).isDisabled());await draw('down','doodle-test-pad');await page.getByRole('button',{name:/Drawing ready/}).click();await page.getByTestId('doodle-declare-triangle').click();}await button('Yes, I checked the direction');}
    await page.getByTestId('doodle-guess').click();const v=await page.getByTestId('doodle-verdict').getByRole('img',{name:/AI says/}).getAttribute('aria-label');const match=v.includes(c.expects[i]);if(c.expects[i]==='outside'){await button('Yes, it matches');check('outside cannot be accepted',await page.getByTestId('doodle-verdict').count()===1);await page.getByTestId('doodle-neither').click();}else await button(match?'Yes, it matches':'Not what I drew');if(await page.getByTestId('doodle-tricky-add').count())await page.getByTestId('doodle-tricky-add').click();
   }
  }else if(c.mode==='trick'){
   if(await page.getByTestId('doodle-use-practice').count())await page.getByTestId('doodle-use-practice').click();
   for(let i=0;i<3;i++){if(!c.friend)await page.getByTestId('doodle-fool-yes').click();await page.getByTestId('doodle-guess').click();const v=await page.getByRole('img',{name:/AI says/}).getAttribute('aria-label');const truth=c.friend?(await page.getByTestId('doodle-trick-card').innerText()).split(' ·')[0].trim().toLowerCase():'triangle';await button(v.toLowerCase().includes(truth)?'Yes, it matches':'No, it differs');if(await page.getByTestId('doodle-tricky-add').count())await page.getByTestId('doodle-tricky-add').click();}
  }else if(c.mode==='fix'){
   if(await page.getByTestId('doodle-use-practice').count())await page.getByTestId('doodle-use-practice').click();await page.getByTestId('doodle-fix-run').click();if(c.phase==='after')await page.getByTestId('doodle-fix-stamp').click();
  }else throw Error('Unhandled mode '+c.mode);
  await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});if(c.referenceActivity&&c.referenceActivity!=='world-plan')check('completed activity retains answer verdict',await page.locator('.reference-practice .activity-choice[data-verdict=correct][aria-pressed=true]').count()>0);await shot(`${id}-${ti+1}-studio-done`);const inner=page.locator('.reference-practice .reference-space');if(await inner.count())check('Studio activity content fits',await inner.evaluate(e=>e.scrollHeight<=e.clientHeight+2));
  if(c.mode==='test'||c.mode==='trick'){await page.waitForTimeout(650);const old=JSON.stringify((await state()).projects[id].doodle);const xp=JSON.stringify((await state()).profile);await button('↻ Try again');check('Studio replay starts fresh',await page.locator('.play-progress').getAttribute('aria-label')===`0 of ${c.tests??3} checked`);await page.reload();await page.getByText('Studio',{exact:true}).click();await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});await page.waitForTimeout(650);check('Studio replay preserves ledger',old===JSON.stringify((await state()).projects[id].doodle));check('Studio replay preserves XP',xp===JSON.stringify((await state()).profile));}
  const bounds=await page.locator('.doodle-play-content').evaluate(e=>({w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight}));check('Studio outer frame fits',bounds.sw<=bounds.w+2&&bounds.sh<=bounds.h+2);await nextStep();await page.waitForTimeout(120);
 }
 await page.waitForTimeout(600);const st=await state();writeFileSync(`${out}/${width}-${id}-state.json`,JSON.stringify(st.projects[id],null,2));check(id+' no runtime errors',errors.length===0);await ctx.storageState({path:`${out}/${width}-${id}-browser-state.json`});
}
check('all requested lessons traversed',true);
}catch(e){await shot('FAILURE');writeFileSync(out+'/failure.txt',await page.locator('body').innerText());throw e;}finally{await ctx.close();}
}}finally{await browser.close();}
console.log(`ALL ${checks} REFERENCE CHECKS PASS`);
