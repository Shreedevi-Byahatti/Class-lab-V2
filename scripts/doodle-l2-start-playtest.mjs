#!/usr/bin/env node
// Opening slice only: four teaching beats + real saved-card activity. Not an end-to-end L2 claim.
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {requirePreviewServer} from './lib/preflight-preview.mjs';
const port=process.env.PORT||5187;await requirePreviewServer(port);const origin=`http://localhost:${port}`;
const out=process.env.SHOTS||'/tmp/l2-opening-check';mkdirSync(out,{recursive:true});
const browser=await chromium.launch();let checks=0;
const check=(label,ok)=>{assert(ok,label);checks++;console.log('PASS '+label)};
try{for(const [width,height]of [[1366,768],[1024,768],[1180,820]]){
 const ctx=await browser.newContext({viewport:{width,height}});await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();const nextStep=()=>(width<=1024?page.locator('.studio-footer .studio-next'):page.getByRole('button',{name:/^Next step\s+→$/})).click();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/projects/doodle-l2-teach-it?bypass=on');await page.getByRole('button',{name:'Skip story →',exact:true}).click();await page.getByRole('button',{name:'Begin the story',exact:true}).waitFor({state:'hidden'});
 for(let i=0;i<4;i++){
  if(i)await page.getByRole('button',{name:'Next part of this step',exact:true}).click();
  if(i)await page.getByTestId('collection-teach-'+['','pair','name','start'][i]).waitFor();
  await page.screenshot({animations:'disabled',path:`${out}/${width}-beat-${i+1}.png`});
  for(const line of await page.getByTestId('mentor-says').allTextContents())check('short mentor',line.trim().split(/\s+/).length<=7);
  if(i){const b=await page.locator('.collection-teaching').evaluate(e=>({w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight}));check(`${width} teaching beat ${i+1} fits`,b.sw<=b.w+1&&b.sh<=b.h+1);}
 }
 await page.getByRole('button',{name:/Let's try/}).click();await page.getByTestId('doodle-teaching-collection').waitFor();
 const save=kind=>page.getByRole('button',{name:`Put it in the ${kind} tray`,exact:true});
 check('empty drawing cannot be saved',await save('Circle').isDisabled()&&await save('Triangle').isDisabled());
 check('Teach absent during example preparation',await page.getByTestId('doodle-teach').count()===0);
 check('cannot advance before both names',await page.locator('.studio-footer .studio-next').count()===0);
 const draw=async kind=>{const b=await page.getByTestId('doodle-pad').locator('canvas').boundingBox();const pts=kind==='Circle'?Array.from({length:33},(_,i)=>[.5+.3*Math.cos(i/32*2*Math.PI),.5+.3*Math.sin(i/32*2*Math.PI)]):[[.5,.15],[.18,.8],[.82,.8],[.5,.15]];await page.mouse.move(b.x+pts[0][0]*b.width,b.y+pts[0][1]*b.height);await page.mouse.down();for(const [x,y]of pts.slice(1))await page.mouse.move(b.x+x*b.width,b.y+y*b.height,{steps:2});await page.mouse.up();};
 await page.waitForFunction(()=>Array.from(document.images).every(img=>img.complete));
 await page.screenshot({animations:'disabled',path:`${out}/${width}-studio-empty.png`});
 await draw('Circle');check('drawing highlights real tap targets',await page.locator('.awaits-picture').count()===2);await save('Circle').click();
 await page.getByRole('button',{name:'Take this Circle out',exact:true}).click();check('removing mistaken card restores slot',await page.getByTestId('doodle-tray-circle').locator('.collection-empty').count()===1);
 await draw('Circle');await save('Circle').click();check('one card does not complete',await page.locator('.studio-footer .studio-next').count()===0);
 await draw('Triangle');await save('Triangle').click();await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('class-lab-v1')).state.projects['doodle-l2-teach-it'].doodle.cards.filter(c=>!c.retiredAt).length>=2);
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('class-lab-v1')).state.projects['doodle-l2-teach-it'].doodle);
 check('cards saved with labels',state.cards.some(c=>c.intendedClassId==='circle')&&state.cards.some(c=>c.intendedClassId==='triangle'));
 check('saving did not train a model',state.modelVersions.length===0&&state.datasetVersions.length===0&&state.trials.length===0);
 const b=await page.locator('.doodle-play-content').evaluate(e=>({w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight}));check(`${width} Studio fits`,b.sw<=b.w+1&&b.sh<=b.h+1);
 await page.screenshot({animations:'disabled',path:`${out}/${width}-studio-complete.png`});
 await nextStep();await page.getByRole('button',{name:/Let's try/}).click();await page.getByTestId('doodle-pad').waitFor();check('first cards carry into larger collection',await page.getByTestId('doodle-tray-circle').locator('canvas').count()>=1&&await page.getByTestId('doodle-tray-triangle').locator('canvas').count()>=1);
 await page.reload();await page.getByText('Studio',{exact:true}).click();await page.getByTestId('doodle-pad').waitFor();const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('class-lab-v1')).state.projects['doodle-l2-teach-it'].doodle);check('reload retains cards',JSON.stringify(state)===JSON.stringify(after));check('no runtime errors',errors.length===0);
 await ctx.close();
}}finally{await browser.close()}
console.log(`ALL ${checks} L2 OPENING CHECKS PASS (not a complete lesson test)`);
