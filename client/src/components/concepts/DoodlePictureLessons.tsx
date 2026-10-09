import { FirstTeachingVisual, UnpluggedTeaching } from "./FirstTeachingStep";
import { DoodleLessonChapter, hasLessonChapter } from "./DoodleLessonChapter";
import { GuessWindow, ShapePicture } from "@/lib/blockly/stages/DoodlePlay";

/** L1 visual teaching scenes. Their companion sentence is in the mentor band. */
export function DoodlePictureLesson({kind,title}:{kind:string;title?:string}) {
  if(kind==='recap-board')return <section className="l1-recap-board"><h2>Look what you can do now!</h2><div className="recap-outcomes">{[
    {title:'Explain an example',line:'A picture and its name teach a group.',visual:<><ShapePicture kind="circle" label="Circle drawing"/><strong>Circle</strong></>},
    {title:'Predict and check',line:'Predict first. Compare the answer with the drawing.',visual:<><ShapePicture kind="triangle" label="Drawing"/><span aria-hidden>=</span><ShapePicture kind="triangle" label="Matching AI answer"/></>},
    {title:'Keep evidence',line:'Keep the drawing and the AI’s answer together.',visual:<><ShapePicture kind="triangle" label="Drawing"/><span aria-hidden>≠</span><ShapePicture kind="circle" label="Wrong AI answer"/></>}
  ].map(c=><article key={c.title}><span className="recap-stamp" aria-label="Practised">✓</span><div className="recap-outcome-picture">{c.visual}</div><h3>{c.title}</h3><p>{c.line}</p></article>)}</div><p className="recap-share">Choose one. Tell someone how you used it.</p></section>;
  if(kind.startsWith("first-")) return <FirstTeachingVisual kind={kind.slice(6)}/>;
  if(kind.startsWith("unplugged-")) return <UnpluggedTeaching kind={kind.slice(10)}/>;
  if(hasLessonChapter(kind)) return <DoodleLessonChapter kind={kind}/>;
  return <div className="l1-picture-lesson"><h2>{title}</h2><div className="l1-scene">
    {kind === "predict" ? <><div className="scene-card"><ShapePicture/><span>Your prediction</span></div><span className="scene-arrow" aria-hidden>→</span><GuessWindow/></> : kind === "uncertain" ? <><div className="scene-card"><svg className="play-shape" viewBox="0 0 100 100" role="img" aria-label="An oval, which may be hard to name"><ellipse cx="50" cy="50" rx="40" ry="25"/></svg><span>A tricky drawing</span></div><div className="scene-card"><ShapePicture/><span>Not sure</span></div></> : kind === "test" ? <><div className="scene-card"><span>New drawing</span><ShapePicture kind="triangle"/></div><span className="scene-arrow" aria-hidden>→</span><GuessWindow/></> : kind === "review" ? <>{[["circle","Picture"],["circle","Name: Circle"],[null,"AI guesses"],[null,"You check"]].map(([shape,label])=><div className="scene-card" key={label}><ShapePicture kind={shape}/><span>{label}</span></div>)}</> : kind === "steps" ? <>{["👣","👣","👏"].map((s,i)=><div className="scene-step" key={i}><span aria-hidden>{s}</span><small>{i===2 ? "Clap" : "Step"}</small></div>)}</> : kind === "examples" ? <><div className="scene-card"><ShapePicture kind="circle"/><span>Circle</span></div><span className="scene-arrow" aria-hidden>→</span><GuessWindow answer="circle"/></> : kind === "neither" ? <><div className="scene-card"><ShapePicture kind="circle" label="Circle"/></div><div className="scene-card"><ShapePicture kind="star" label="Star"/><span>Neither</span></div><div className="scene-card"><ShapePicture kind="triangle" label="Triangle"/></div></> : kind === "tricky" ? <><div className="scene-card"><ShapePicture kind="triangle"/><span>Drawing</span></div><span className="scene-arrow" aria-hidden>≠</span><GuessWindow answer="circle"/></> : <><img src="/tiny/doodle/concy-wave.webp" alt="Concy" style={{width:180,height:180,objectFit:"contain"}}/><div className="scene-card"><ShapePicture kind={kind==='quiz' ? null : 'circle'}/><span>{kind==='quiz' ? 'Your turn!' : 'Your drawings'}</span></div></>}
  </div></div>;
}
export function DoodleQuizPicture({concept}:{concept?:string}) {
  return <div className="l1-question-picture" aria-label={concept==='guess-then-check' ? 'Your drawing is a circle. The AI says triangle.' : undefined}>
    {concept==='guess-then-check' ? <><div className="quiz-paper"><ShapePicture kind="circle"/><span>You drew</span></div><div className="quiz-paper"><ShapePicture kind="triangle"/><span>AI says</span></div></> : (concept==='steps-vs-examples'||concept==='teaching-example') ? <GuessWindow/> : <div className="quiz-paper"><ShapePicture/><span>Your prediction</span></div>}
  </div>;
}
export function DoodleChoicePicture({concept,index}:{concept?:string;index:number}) {
  const pictures=concept==='guess-then-check' ? ['≠','✓','✎'] : (concept==='steps-vs-examples'||concept==='teaching-example') ? ['◯ Circle',concept==='teaching-example'?'👤':'👣 → 👏','◯ △'] : ['? → ⚙','⚙ → ?','—'];
  return <span className="choice-picture" aria-hidden>{pictures[index]}</span>;
}
