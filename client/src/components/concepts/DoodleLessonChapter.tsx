import type { ReactNode } from "react";
import { GuessWindow, PlayPrompt, ShapePicture } from "@/lib/blockly/stages/DoodlePlay";
import { PixelThumb } from "@/lib/blockly/stages/DoodleBenchKit";
import { getPack } from "@/lib/trainer/packs";
import { classify, makeExample } from "@/lib/trainer/engine";
import { rasterize } from "@/lib/trainer/raster";

const picture = (kind: string, label: string) => <div className="chapter-picture"><ShapePicture kind={kind} label={label}/><strong>{label}</strong></div>;
const examples = <div className="chapter-examples">{getPack("doodle-l1-teacher")!.cards.filter(c=>c.classId==='circle').map(c=><PixelThumb key={c.id} pixels={rasterize(c.doodle)} size={86} title="A different drawing of a circle"/>)}</div>;
type Chapter = { title:string; visual:ReactNode; paragraphs:string[]; word?:string; meaning?:string; discuss:string };
/** Teacher-led explanation is visible on the canvas, never hidden in a clipped mentor bubble. */
function ChapterVisual({kind,frame,fallback}:{kind:string;frame:number;fallback:ReactNode}) {
  if(kind==='ai') {
    if(frame===0)return <div className="chapter-ai-name"><span>AI</span><strong>Artificial intelligence</strong></div>;
    if(frame===1)return <div className="chapter-program"><strong>Computer instructions</strong><ol><li>Read the picture</li><li>Compare examples</li><li>Choose a name</li></ol><small>Inside our picture AI</small></div>;
    if(frame===2)return <div className="chapter-example-pair">{picture('circle','Circle')}{picture('triangle','Triangle')}</div>;
    if(frame===3)return <div className="chapter-example-pair"><img className="chapter-concy" src="/tiny/doodle/concy-wave.webp" alt="Concy chooses teaching examples"/><span className="chapter-plus" aria-hidden>→</span><GuessWindow/></div>;
  }
  if(kind==='everyday'&&frame>0)return <><div className="chapter-example-pair">{picture('circle','Circle')}{picture('triangle','Triangle')}</div>{frame===2&&<div className="chapter-picture"><svg viewBox="0 0 120 100" width="112" height="100" role="img" aria-label="A banana drawing"><path d="M25 12c-8 47 32 70 72 33-14 49-70 58-85 8-4-16 0-30 13-41Z" fill="#fde68a" stroke="#a16207" strokeWidth="4"/></svg><strong>A visitor’s new drawing</strong></div>}</>;
  if(kind==='trace') {
    const cards=getPack('doodle-l1-teacher')!.cards;
    const drawing=getPack('doodle-l1-tray')!.cards[0];
    const result=classify(cards.map(c=>makeExample(c.id,c.classId,rasterize(c.doodle),'pack')),['circle','triangle'],rasterize(drawing.doodle),1)!;
    return <><div className="chapter-example-pair"><div className="chapter-picture"><PixelThumb pixels={rasterize(drawing.doodle)} size={112} title="New drawing"/><strong>New drawing</strong></div><span className="chapter-plus" aria-hidden>→</span><GuessWindow answer={frame===1?result.classId:undefined}/></div>{frame===1&&<><div className="chapter-examples">{cards.filter(c=>c.classId===result.classId).map(c=><div key={c.id} className={c.id===result.nearestId?'closest-example':'comparison-example'}><PixelThumb pixels={rasterize(c.doodle)} size={70} title={c.id===result.nearestId?'Closest teaching example':'Teaching example'}/>{c.id===result.nearestId&&<span>Closest match</span>}</div>)}</div><strong>The AI uses this example’s name.</strong></>}</>;
  }
  if(kind==='debug')return <div className="chapter-example-pair">{picture('circle','Practice drawing')}<span className="chapter-plus" aria-hidden>≠</span><div className="chapter-label">Triangle<small>Wrong name</small></div></div>;
  if(kind==='gallery'||(kind==='ai'&&frame===4))return <img className="chapter-story-art" src={`/tiny/doodle/beats/${kind==='gallery'?'l1-studio-begun':'l1-the-invitation'}.jpg`} alt={kind==='gallery'?'Concy welcomes you back to the picture booth after your investigation':'Concy waits beside the picture machine at the Doodle Expo'}/>;
  if(kind==='evidence')return <><small>Practice example</small>{fallback}</>;
  return <>{fallback}</>;
}
const chapters: Record<string,Chapter> = {
  reflect:{title:"Should we trust every AI guess?",visual:<div className="chapter-example-pair">{picture('triangle','Drawing')}{picture('circle','AI answer')}<span className="recap-human-check">≠</span></div>,paragraphs:["An AI can give the wrong name. You learned to compare its answer with the drawing. People still need to check."],discuss:"How did you check?"},
  trace:{title:"How does this AI choose a name?",visual:null,paragraphs:["Our picture AI compares a new drawing with the teaching examples Concy gave it.","It finds the most similar example and uses that example’s name. Similar does not always mean correct."],discuss:"Which teaching picture might explain its answer?"},
  debug:{title:"Find the problem before visitors do",visual:null,paragraphs:["A guess can be wrong. Compare the answer with the drawing to find the problem.","A teaching picture can have the wrong name, too. In Studio, practise finding and repairing one."],discuss:"What needs fixing: the drawing or its name?"},
  mission: {
    title:"Can a computer recognise your drawing?",
    visual:<><img className="chapter-concy" src="/tiny/doodle/concy-wave.webp" alt="Concy"/><GuessWindow/></>,
    paragraphs:["Concy is making a drawing booth for the Doodle Expo. You draw a shape. Her computer tries to name it.","But Concy has a question: can she trust every answer? Today, you will find out how her machine works and become its checker."],
    discuss:"Before we start: how could a computer know the name of a drawing?"
  },
  ai: {
    title:"Meet artificial intelligence: AI",
    visual:<div className="chapter-computer"><span className="chapter-ai">AI</span><div className="chapter-example-pair">{picture('circle','Pictures')}{picture('triangle','Examples')}</div></div>,
    paragraphs:["AI is short for artificial intelligence. It is a kind of computer program.","A program is a set of instructions for a computer.","Many AI programs learn from examples to do a job. Concy’s AI learns from pictures with names.","An AI is not a person inside the computer. People build it and choose what to teach it."],
    word:"AI",meaning:"A computer program that can learn from examples to do a job.",
    discuss:"What job will our AI do? Tell someone in your own words."
  },
  everyday: {
    title:"Different AI tools do different jobs",
    visual:<div className="chapter-example-pair"><div className="chapter-picture"><span className="chapter-symbol" aria-hidden>🎙</span><strong>Speech → words</strong></div><div className="chapter-picture"><ShapePicture kind="circle"/><strong>Picture → name</strong></div></div>,
    paragraphs:["Some AI tools help turn spoken words into writing. Others help recognise things in pictures.","Learning one job does not mean knowing everything. Our picture machine has learned two names: Circle and Triangle. It has not learned the name of everything you could draw."],
    discuss:"Could our two-name machine name a banana? Why might that be hard?"
  },
  notice: {
    title:"You already know something the machine must learn",
    visual:<>{examples}<span className="chapter-group-name">Circle</span></>,
    paragraphs:["Look closely. These drawings are not exactly the same. Some are wobbly. Yet we can give them the same name: Circle.","People can recognise a group even when its pictures look different. To help her machine do this job, Concy collected different pictures and gave each one the right name."],
    discuss:"Point to something that is different. What still makes each one a circle?"
  },
  labels: {
    title:"One teaching example has two parts",
    visual:<div className="chapter-example-pair">{picture('triangle','Picture')}<span className="chapter-plus" aria-hidden>+</span><div className="chapter-label">Triangle<small>Name / label</small></div></div>,
    paragraphs:["The picture shows what the shape looks like. Its name tells the machine which group it belongs to. A label is the name we give a teaching picture.","A picture with the correct label is a teaching example. Concy used examples to teach her AI. We will practise preparing examples, then test the AI she already taught."],
    word:"Label",meaning:"The name we give a teaching picture.",
    discuss:"What could happen if we named every triangle Circle?"
  },
  predict: {
    title:"Predict first. Then find out.",
    visual:<div className="chapter-example-pair">{picture('?','Your prediction')}<span className="chapter-plus" aria-hidden>→</span><GuessWindow/></div>,
    paragraphs:["A prediction is what you think will happen before you try. In Studio, look at a new drawing and choose the name you think our AI will give it.", "Then press Guess and compare. Your prediction can be different from the answer. That gives you something interesting to investigate."],
    word:"Prediction",meaning:"What you think will happen before you try.",
    discuss:"Finish this sentence: I think it will say ___ because ___."
  },
  uncertain: {
    title:"Checking means looking carefully",
    visual:<div className="chapter-example-pair"><div className="chapter-picture"><svg className="play-shape" viewBox="0 0 100 100" role="img" aria-label="A stretched oval"><ellipse cx="50" cy="50" rx="39" ry="24"/></svg><strong>A tricky drawing</strong></div>{picture('?','Not sure')}</div>,
    paragraphs:["When you check, compare the AI’s answer with the drawing. Does the name fit what you can see? Do not just check whether it agrees with your prediction.","Some drawings are hard to name. You can say Not sure and ask someone to look with you. A careful checker does not have to pretend to know."],
    discuss:"Is this a circle, an oval, or hard to tell? Listen to someone else’s reason."
  },
  test: {
    title:"Now you are the investigator",
    visual:<div className="chapter-example-pair">{picture('triangle','Your new drawing')}<span className="chapter-plus" aria-hidden>→</span><GuessWindow/></div>,
    paragraphs:["Concy has already taught this AI. In Studio, your job is to test it with drawings it has not seen before.","Try a circle, a triangle and a wobbly circle. Predict, run and check each one. Does changing your drawing change its answer? These tests do not teach the AI new examples."],
    word:"Test",meaning:"Try something new to find out how it works.",
    discuss:"What will you change in your wobbly drawing? What will stay the same?"
  },
  evidence: {
    title:"A mistake gives us a clue",
    visual:<div className="chapter-example-pair">{picture('triangle','Drawing')}{picture('circle','Wrong answer')}</div>,
    paragraphs:["If the AI makes a wrong guess, keep the drawing and its answer together. That pair shows us what went wrong. Evidence is something we can show to explain what happened.","The Tricky List keeps these clues for later. Saving a mistake does not fix the AI by itself. First we look carefully; later we can decide what teaching it needs."],
    word:"Evidence",meaning:"Something we can show to explain what happened.",
    discuss:"Why would keeping only the AI’s answer lose an important clue?"
  },
  review: {
    title:"Tell the story of an AI guess",
    visual:<div className="chapter-story">{['1. Named examples','2. New drawing','3. AI guess','4. Human check'].map((label,i)=><div className="chapter-picture" key={label}>{i===3?<span className="recap-human-check" aria-label="A person checks that the two shapes match">△ = △<span>✓</span></span>:<ShapePicture kind={i===0?'circle':'triangle'}/>}<strong>{label}</strong></div>)}</div>,
    paragraphs:["Concy taught her AI with pictures and names. It used those examples to guess a name for a new drawing. You checked whether the name fitted.","That is more than pressing Guess. You can explain what went into the machine, what came out, and why someone should check it."],
    discuss:"Explain the four pictures to a partner. Then try the questions on your own."
  },
  gallery: {
    title:"You have an AI investigation to share",
    visual:<><img className="chapter-concy" src="/tiny/doodle/concy-wave.webp" alt="Concy"/><div className="chapter-label">I can explain my evidence.</div></>,
    paragraphs:["You helped Concy get her picture booth ready. You tested its guesses and checked the answers. People still need to check, even when an answer looks right.","Today you tested Concy’s AI. Next lesson, you will choose teaching pictures for your own AI. What examples would you give it?"],
    discuss:"Try: I drew ___. The AI said ___. I checked by looking at ___."
  }
};
/** Keep the full teaching script, but reveal one small part through the existing Next control. */
function teachingFrames(chapter:Chapter) {
  const frames:string[]=[];
  for(const paragraph of chapter.paragraphs) {
    const sentences=paragraph.split(/(?<=[.!?])\s+/);
    let thought="";
    for(const sentence of sentences) {
      if(thought && (thought+" "+sentence).split(/\s+/).length>35) {frames.push(thought);thought="";}
      thought=thought ? thought+" "+sentence : sentence;
    }
    if(thought) frames.push(thought);
  }
  return [...frames,chapter.discuss];
}
function chapterKey(kind:string) { return kind.replace(/-(?:part-)?\d+$/,""); }
/** Emphasise one learning term, not the entire explanation. */
function TeachingText({text}:{text:string}) {
  const terms=['artificial intelligence','teaching examples','teaching example','prediction','correct label','Not sure','Evidence','two names','pictures with names','People build','program'];
  const term=terms.find(word=>new RegExp('\\b'+word+'\\b').test(text));
  if(!term)return <>{text}</>;
  const at=text.indexOf(term);
  return <>{text.slice(0,at)}<strong>{term}</strong>{text.slice(at+term.length)}</>;
}
export function DoodleLessonChapter({kind}:{kind:string}) {
  const chapter=chapters[chapterKey(kind)];
  if(!chapter)return null;
  const frames=teachingFrames(chapter);
  const frame=Math.min(Number(kind.match(/-(?:part-)?(\d+)$/)?.[1] ?? 0),frames.length-1);
  const discuss=frame===frames.length-1;
  return <section className="l1-lesson-chapter" data-testid={`chapter-${kind}`}>
    <PlayPrompt>{chapter.title}</PlayPrompt>
    <div className={`chapter-body ${discuss?'is-discussion':''}`}><div className="chapter-visual"><ChapterVisual kind={chapterKey(kind)} frame={frame} fallback={chapter.visual}/></div>{!discuss&&<div className="chapter-explanation" aria-live="polite"><p><TeachingText text={frames[frame]}/></p></div>}</div>
  </section>;
}
export const hasLessonChapter = (kind:string) => chapterKey(kind) in chapters;
