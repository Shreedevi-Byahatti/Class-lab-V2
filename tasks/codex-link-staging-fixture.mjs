import {readFileSync} from 'node:fs';
if(!process.argv.includes('--staging')) throw new Error('--staging required');
const env={};for(const l of readFileSync('/Users/suneetjagdev/class-lab/.env.staging','utf8').split('\n')){const m=l.match(/^([A-Z_]+)=(.*)$/);if(m)env[m[1]]=m[2].trim().replace(/^["']|["']$/g,'');}
const url=env.STAGING_SUPABASE_URL,key=env.STAGING_SUPABASE_SERVICE_ROLE_KEY;
if(new URL(url).host!=='wbtxcesxuabjuykhqljc.supabase.co')throw new Error('Not staging');
const headers={apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'};
const uid='ef49cbe4-5ac4-47ad-922d-809f4853030a';
async function req(p,opts={}){const r=await fetch(`${url}/rest/v1/${p}`,{...opts,headers});if(!r.ok)throw new Error(`HTTP ${r.status}`);const t=await r.text();return t?JSON.parse(t):null;}
const rows=await req(`library_assets?user_id=eq.${uid}&filename=eq.alias_fixture.png&source_project_id=eq.hero-comic-studio&select=id,storage_path,metadata`);
const tagged=rows.filter(r=>String(r.metadata?.fixture||'').startsWith('e3fixture-'));
if(tagged.length!==3)throw new Error(`Expected exactly three tagged fixture rows, got ${tagged.length}`);
const states=await req(`project_states?user_id=eq.${uid}&project_id=eq.hero-comic-studio&select=id,state`);
if(states.length!==1)throw new Error('Expected existing test sandbox');
const current=states[0];const state={...current.state,outputIds:[...new Set([...(current.state.outputIds||[]),...tagged.map(r=>r.id)])]};
await req(`project_states?id=eq.${current.id}&user_id=eq.${uid}`,{method:'PATCH',body:JSON.stringify({state})});
console.log(JSON.stringify({staging:true,attachedFixtureIds:tagged.map(r=>r.id),priorOutputs:current.state.outputIds?.length||0,nextOutputs:state.outputIds.length}));
