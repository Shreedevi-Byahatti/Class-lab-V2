import { launchChromium } from "./lib/browser.cjs";
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const origin='http://localhost:5187', id='doodle-l9-ready-for-guests', out=process.env.SHOTS||'/tmp/l9-empty';mkdirSync(out,{recursive:true});
const source=JSON.parse(readFileSync(process.env.STATE||'/tmp/l9-second/1366-doodle-l9-ready-for-guests-browser-state.json','utf8'));
const browser=await launchChromium();let checks=0;const check=(s,b)=>{assert(b,s);console.log('PASS '+s);checks++};
try{for(const mode of ['teach-one-more','my-tricky-list']){
 const storage=structuredClone(source);const entry=storage.origins.find(o=>o.origin===origin).localStorage.find(e=>e.name==='class-lab-v1');const root=JSON.parse(entry.value);
 for(const p of Object.values(root.state.projects))if(p.doodle){p.doodle.tricky=[];p.doodle.trickyChanges=[];}
 root.state.projects[id].currentTaskId=mode;entry.value=JSON.stringify(root);
 const ctx=await browser.newContext({viewport:{width:1024,height:768},storageState:storage});await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();
 await page.goto(origin+'/projects/'+id+'?bypass=on');await page.getByText('Studio',{exact:true}).click();await page.getByTestId('doodle-bench').waitFor();
 const correct=mode==='teach-one-more'?'Keep the real results and try a fresh drawing':'A real matching test and its limits';
 const wrong=mode==='teach-one-more'?'Invent a mistake to repair':'A made-up tricky picture';
 await page.getByRole('button',{name:wrong,exact:true}).click();check(mode+' wrong claim does not unlock',await page.locator('.studio-footer .studio-next').count()===0);
 await page.getByRole('button',{name:correct,exact:true}).click();await page.locator('.studio-footer .studio-next').waitFor();check(mode+' honest empty path can complete',true);
 check(mode+' no universal success claim',!(/got all .*right|every drawing works/i.test(await page.getByTestId('doodle-bench').innerText())));
 await page.screenshot({path:out+'/'+mode+'.png'});await ctx.close();
}}finally{await browser.close();}console.log('ALL '+checks+' EMPTY-PATH CHECKS PASS');
