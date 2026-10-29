import {useEffect,useState} from 'react';
import {setPlan} from '@/lib/doodle/ledger';
import type {ActionId,WorldId} from '@/lib/doodle/types';
import {WORLDS,WORLD_ORDER,ACTIONS} from './worlds';
import {PlayPrompt,ShapePicture} from './DoodlePlay';
import {ActivityChoice} from './ActivityChoice';
import {noteDoodleBoard,type ModeProps} from './DoodleBenchKit';
import {worldPlanSummary} from '@/lib/doodle/boardSummary';
type Side={world?:WorldId;action?:ActionId};
/** Uses the bench's local ledger writer, including its isolated replay writer. */
export function ReferenceWorldPlan({ledger,world,apply,win,taskId}:ModeProps){
 const saved=world.plan;
 const [sides,setSides]=useState<Side[]>(saved?[saved.a,saved.b]:[{},{}]);
 const [at,setAt]=useState(0);const [done,setDone]=useState(false);
 const side=sides[at];const shape=at===0?'Circle':'Triangle';
 useEffect(()=>{win(done);},[done]);
 const pick=(v:Side)=>{setSides(s=>s.map((x,i)=>i===at?v:x));setDone(false);};
 const save=()=>{const [a,b]=sides;if(!a.world||!a.action||!b.world||!b.action||a.world===b.world)return;const r=setPlan(ledger,{a:{classId:'circle',world:a.world,action:a.action},b:{classId:'triangle',world:b.world,action:b.action}});if(r.ok){apply(r);setDone(true);noteDoodleBoard(ledger.lessonId,taskId,worldPlanSummary({sides:[{shape:'Circle',world:WORLDS[a.world].label,action:ACTIONS[a.action].label},{shape:'Triangle',world:WORLDS[b.world].label,action:ACTIONS[b.action].label}]}));}};
 return <section className="play-stage reference-world-plan" data-testid="doodle-world-plan"><PlayPrompt done={done?2:at} total={2}>{done?'Your two responses are planned':`Choose what ${shape} will do`}</PlayPrompt><div className="reference-space">
 {done?<><div className="reference-plan-summary">{sides.map((v,i)=><div key={i}><ShapePicture kind={i===0?'circle':'triangle'}/><img src={`/tiny/doodle/worlds/${v.world}.webp`} alt={WORLDS[v.world!].label}/><strong>{ACTIONS[v.action!].label}</strong></div>)}</div><p className="reference-explanation">Your blocks will use this saved plan.</p><button className="play-link" onClick={()=>{setAt(0);setDone(false);}}>Change my plan</button></>:<>
 <div className="reference-world-options">{WORLD_ORDER.map(w=><button key={w} type="button" data-testid={`plan-world-${w}`} aria-label={WORLDS[w].label} aria-pressed={side.world===w} disabled={sides[1-at].world===w} onClick={()=>pick({world:w})}><img src={`/tiny/doodle/worlds/${w}.webp`} alt=""/><span>{WORLDS[w].label}</span></button>)}</div>
 {side.world?<><p className="reference-explanation">What happens in {WORLDS[side.world].label}?</p><div className="reference-choices">{WORLDS[side.world].actions.map(a=><ActivityChoice key={a} label={ACTIONS[a].label} selected={side.action===a} onClick={()=>pick({...side,action:a})}><span aria-hidden>{ACTIONS[a].emoji}</span></ActivityChoice>)}</div></>:<p className="reference-explanation">Tap a world, then choose its action.</p>}
 <div className="reference-choices">{at===1&&<button className="play-link" onClick={()=>setAt(0)}>Back to Circle</button>}<button className="play-button" data-testid={at===0?'plan-next':'plan-save'} disabled={!side.world||!side.action} onClick={at===0?()=>setAt(1):save}>{at===0?'Plan Triangle next':'Save my plan'}</button></div>
 </>}
 </div></section>;
}
