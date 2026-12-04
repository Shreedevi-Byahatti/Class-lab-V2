import { launchChromium } from "./lib/browser.cjs";
import {chromium} from 'playwright';
import {readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const origin='http://localhost:5187', id='doodle-l8-studio-swap', out=process.env.SHOTS||'/tmp/world-fallback';mkdirSync(out,{recursive:true});
const storage=JSON.parse(readFileSync(process.env.STATE||'/tmp/l69-final-1024/1024-doodle-l8-studio-swap-browser-state.json','utf8'));
const entry=storage.origins.find(o=>o.origin===origin).localStorage.find(x=>x.name==='class-lab-v1');const root=JSON.parse(entry.value);
for(const p of Object.values(root.state.projects))if(p.doodle){p.doodle.modelVersions=[];p.doodle.datasetVersions=[];}
root.state.projects[id].currentTaskId='draw-check-watch';entry.value=JSON.stringify(root);
const browser=await launchChromium();try{
 const ctx=await browser.newContext({viewport:{width:1024,height:768},storageState:storage});await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();
 await page.goto(origin+'/projects/'+id+'?bypass=on');await page.getByText('BlockLab',{exact:true}).click();await page.getByTestId('doodle-use-practice').waitFor();
 assert.match(await page.getByTestId('doodle-catch-up').innerText(),/Concy/);console.log('PASS missing-model recovery is explicit');
 await page.getByTestId('doodle-use-practice').click();await page.getByTestId('doodle-test-pad').waitFor();
 await page.waitForFunction(id=>JSON.parse(localStorage.getItem('class-lab-v1')).state.projects[id].doodle.modelVersions.length>0,id);
 const model=await page.evaluate(id=>JSON.parse(localStorage.getItem('class-lab-v1')).state.projects[id].doodle.modelVersions.at(-1),id);
 assert.equal(model.source,'prepared');console.log('PASS fallback records prepared ownership');
 assert(await page.locator('[data-world]').isVisible());console.log('PASS live world remains visible with focus lesson');
 await page.screenshot({path:out+'/ready.png'});
}finally{await browser.close();}
