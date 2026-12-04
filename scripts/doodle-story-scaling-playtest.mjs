import { launchChromium } from "./lib/browser.cjs";
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const origin='http://localhost:5187',out=process.env.SHOTS||'/tmp/story-scaling';mkdirSync(out,{recursive:true});let checks=0;const rows=[];
const browser=await launchChromium();try{for(const [width,height]of[[740,820],[920,820],[1024,768],[1180,820],[1366,768],[1920,1080]]){
const ctx=await browser.newContext({viewport:{width,height}});await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();await page.goto(origin+'/projects/doodle-l6-mystery?bypass=on');await page.getByRole('button',{name:'Begin the story',exact:true}).click();await page.getByRole('button',{name:'Skip →',exact:true}).waitFor();await page.locator('img[src*="/tiny/doodle/"]').last().evaluate(async e=>{await e.decode();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});await page.waitForTimeout(500);await page.screenshot({path:out+'/'+width+'-onboarding.png'});await page.getByRole('button',{name:'Skip →',exact:true}).click();await page.getByRole('button',{name:'Skip →',exact:true}).waitFor({state:'hidden'});
for(const mode of ['initial','toggled']){
 if(mode==='toggled'){const collapse=page.getByRole('button',{name:'Collapse the steps',exact:true});if(await collapse.isVisible())await collapse.click();else await page.getByRole('button',{name:'Show all steps',exact:true}).click();}
 const art=page.getByTestId('story-artwork');await art.waitFor();await art.evaluate(async e=>{await e.decode()});await page.waitForTimeout(200);
 const info=await art.evaluate(e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e),frame=e.closest('[data-testid="story-image-frame"]').getBoundingClientRect();const scale=Math.min(b.width/e.naturalWidth,b.height/e.naturalHeight);return{fit:s.objectFit,transform:s.transform,w:b.width,h:b.height,naturalW:e.naturalWidth,naturalH:e.naturalHeight,drawW:e.naturalWidth*scale,drawH:e.naturalHeight*scale,frameW:frame.width,frameH:frame.height,overflow:document.documentElement.scrollWidth>innerWidth};});
 assert.equal(info.fit,'contain');assert.equal(info.transform,'none');assert(info.drawW<=info.frameW+.5&&info.drawH<=info.frameH+.5);assert(!info.overflow);checks+=4;rows.push({width,height,mode,...info});await page.screenshot({path:out+'/'+width+'-'+mode+'.png'});
 console.log('PASS '+width+'×'+height+' '+mode+' complete artwork, no scale transform, no clipping, no horizontal overflow');
}
await ctx.close();
}}finally{await browser.close();}writeFileSync(out+'/geometry.json',JSON.stringify(rows,null,2));console.log('ALL '+checks+' STORY-FRAMING CHECKS PASS');
