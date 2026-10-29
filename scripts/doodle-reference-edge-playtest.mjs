import {chromium} from 'playwright';
import {readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const origin='http://localhost:5187',id='doodle-l5-mixed-up-tray',out='/tmp/five-edge';mkdirSync(out,{recursive:true});
const source=JSON.parse(readFileSync(process.env.STATE||'/tmp/five-final-1024/1024-doodle-l5-mixed-up-tray-browser-state.json','utf8'));
const browser=await chromium.launch();let checks=0;const check=(s,b)=>{assert(b,s);console.log('PASS '+s);checks++};
try{for(const fixture of ['missing-ai','all-matched']){
 const storage=structuredClone(source),entry=storage.origins.find(o=>o.origin===origin).localStorage.find(x=>x.name==='class-lab-v1'),root=JSON.parse(entry.value),project=root.state.projects[id];
 if(fixture==='missing-ai'){root.state.projects={[id]:project};for(const k of Object.keys(project.doodle))if(Array.isArray(project.doodle[k]))project.doodle[k]=[];project.doodle.seq=0;}
 else{project.doodle.trials=project.doodle.trials.filter(t=>!['before','after'].includes(t.taskId));project.doodle.tricky=[];for(const p of Object.values(root.state.projects))if(p.doodle)p.doodle.tricky=[];}
 project.currentTaskId='before';entry.value=JSON.stringify(root);
 const ctx=await browser.newContext({viewport:{width:1024,height:768},storageState:storage});await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();page.setDefaultTimeout(12000);
 const button=async n=>page.getByRole('button',{name:n,exact:true}).click();
 const jump=async(n,title)=>{await button(`Step ${n}: ${title}`);const sheet=page.locator('.focus-sheet');if(await page.getByRole('button',{name:'Close steps',exact:true}).isVisible())await sheet.getByRole('button').filter({hasText:title}).click();const collapse=page.getByRole('button',{name:'Collapse the steps',exact:true});if(await collapse.isVisible())await collapse.click();await page.getByText('Studio',{exact:true}).click();await page.getByTestId('doodle-bench').waitFor();};
 const state=()=>page.evaluate(id=>JSON.parse(localStorage.getItem('class-lab-v1')).state.projects[id].doodle,id);
 try{await page.goto(origin+'/projects/'+id+'?bypass=on');await page.getByText('Studio',{exact:true}).click();
 if(fixture==='missing-ai'){await page.getByTestId('doodle-use-practice').waitFor();check('missing AI asks explicitly before borrowing',await page.getByTestId('doodle-fix-run').count()===0);await page.getByTestId('doodle-use-practice').click();}
 await page.getByTestId('doodle-fix-run').click();await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});await page.waitForTimeout(650);const before=await state();check('empty tricky list still produces two held-out tests',before.trials.filter(t=>t.taskId==='before').length===2);
 await page.screenshot({path:out+'/'+fixture+'-before.png'});
 if(fixture==='all-matched'){check('all-correct outcome remains honest',before.trials.filter(t=>t.taskId==='before').every(t=>t.judgment==='matches'));}
 else{const baseline=before.datasetVersions.at(-1).cardIds;
 await jump(6,'Add a useful new kind');for(let i=0;i<2;i++){await page.getByTestId('doodle-kind-cards').getByRole('button').first().click();await button('Put it in the Triangle tray');}
 await jump(8,'Teach the new examples');await page.getByTestId('doodle-teach').click();await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});await page.waitForTimeout(650);const taught=await state();check('borrowed examples survive the update',baseline.every(x=>taught.datasetVersions.at(-1).cardIds.includes(x)));check('exactly two new teaching examples added',taught.datasetVersions.at(-1).cardIds.length===baseline.length+2);
 await jump(9,'Test the same drawings');await page.getByTestId('doodle-fix-run').click();await page.getByTestId('doodle-fix-stamp').click();await page.locator('.studio-footer .studio-next').waitFor({state:'attached'});await page.waitForTimeout(650);const done=await state();check('fallback comparison preserves test identities',JSON.stringify(done.trials.filter(t=>t.taskId==='before').map(t=>t.cardId))===JSON.stringify(done.trials.filter(t=>t.taskId==='after').map(t=>t.cardId)));await page.screenshot({path:out+'/missing-ai-after.png'});
 }
 }catch(e){await page.screenshot({path:out+'/'+fixture+'-FAILURE.png'});console.log(await page.locator('body').innerText());throw e;}finally{await ctx.close();}
}}finally{await browser.close();}console.log('ALL '+checks+' EDGE CHECKS PASS');
