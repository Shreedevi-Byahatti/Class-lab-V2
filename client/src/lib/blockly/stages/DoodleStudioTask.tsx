import {ReferenceActivity} from "./DoodleReference";
import { DoodleGuidedPractice } from "./DoodleGuidedPractice";
import { useMemo, useState } from "react";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import { DoodleExampleWorkshop } from "./DoodleExampleWorkshop";
import { DOODLE_INTERACTIONS_E } from "@/components/concepts/DoodleInteractionsE";
import type { DoodleConfig } from "@/data/projects/schema";
import type { DoodleWorld } from "@/lib/doodle/fold";
import { CheckedPictures, PlayPrompt } from "./DoodlePlay";
import { noteDoodleBoard } from "./DoodleBenchKit";
import { DoodleL1PuzzleSlot } from "./DoodleL1PuzzleSlot";

/** Studio owns action. ConceptBeatsPlayer is reused only as the durable quiz engine. */
export function DoodleStudioTask({config,world,projectId,taskId,onDone,onReset,onAdvance,onMentorText}:{config:DoodleConfig;world:DoodleWorld;projectId:string;taskId:string;onDone:()=>void;onReset?:()=>void;onAdvance?:()=>void;onMentorText?:(text:string)=>void}) {
  const questions = useMemo(() => (config.questions ?? []).map(q => ({...q,type:"question",activityLayout:true as const})), [config.questions]);
  const [selectedId,setSelectedId] = useState<string>();
  const [reflection, setReflection] = useState<string | null>(null);
  const [reflected, setReflected] = useState(false);
  const onNote = (lines: string[]) => noteDoodleBoard(projectId, taskId, lines);
  if(config.mode === "practice" && config.l1Puzzle) return <DoodleL1PuzzleSlot puzzle={config.l1Puzzle} projectId={projectId} taskId={taskId} onDone={onDone} onMentorText={onMentorText} onNote={onNote}/>;
  if(config.mode === "practice" && config.referenceActivity) return <ReferenceActivity activityId={config.referenceActivity} world={world} projectId={projectId} onDone={onDone} onReset={onReset} onMentorText={onMentorText} onNote={onNote}/>;
  if(config.mode === "practice") return <DoodleGuidedPractice activity={config.practiceActivity!} onDone={onDone} onMentorText={onMentorText} onNote={onNote}/>;
  if(config.mode === "sort") return <DoodleExampleWorkshop onDone={onDone} onMentorText={onMentorText} onNote={onNote}/>;
  if(config.mode === "list") {
    const List=DOODLE_INTERACTIONS_E["doodle-tricky-tour-concy"];
    return <div className="play-studio-list"><List onDone={onDone} projectId={projectId} onNote={onNote}/></div>;
  }
  if(config.mode === "quiz") return <div className="play-studio-quiz"><ConceptBeatsPlayer beats={questions} projectId={projectId} taskId={taskId} fill className="h-full w-full" requireAllAnswers finishLabel="See my drawings →" onFinish={()=>{onDone();onAdvance?.();}}/></div>;
  const model=world.currentModel;
  const own=model ? (world.trialsByModel.get(model.id) ?? []).filter(t=>t.taskId === "try-your-own-drawing") : [];
  const selected=own.find(t=>t.id===selectedId);
  const judgment=selected?.judgment=== "matches" ? "It matched my drawing." : selected?.judgment==="unclear" ? "I was not sure, so I needed another look." : selected?.judgment==="neither" ? "Neither of its names fitted my drawing." : "It did not match my drawing.";
  return <div className="play-stage play-gallery" data-testid="doodle-gallery"><PlayPrompt>You're the checker!</PlayPrompt>{!own.length && <p className="gallery-kicker">Your drawings will appear here.</p>}{model && <CheckedPictures world={world} modelId={model.id} taskId="try-your-own-drawing" selectedId={selectedId} onSelect={setSelectedId}/>}<div className="gallery-reflection"><p>Choose a drawing to explain to someone.</p>{selected&&<p className="gallery-evidence">The AI said <strong>{selected.returned}</strong>. {judgment}<br/>Tell someone: “I know because I can see…”</p>}<div className="teaching-choices"><button type="button" disabled={reflected || !selected} onClick={()=>{setReflection("Yes. Compare the answer with your drawing, every time.");setReflected(true);onDone();}}>I need to check AI guesses</button><button type="button" disabled={reflected || !selected} onClick={()=>setReflection("A guess can be wrong, even if it looks confident. Look at your drawings again.")}>AI guesses are always right</button></div><p role="status">{reflection}</p></div></div>;
}
