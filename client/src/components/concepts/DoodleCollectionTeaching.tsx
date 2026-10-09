import { PlayPrompt, ShapePicture } from "@/lib/blockly/stages/DoodlePlay";

/** Worked examples only. The following Studio activity saves the child's own cards. */
function CollectionTeaching({ kind }: { kind: "pair" | "name" | "start" }) {
  const title = kind === "pair" ? "A teaching example needs two parts" : kind === "name" ? "You choose the picture’s name" : "Make your first two teaching cards";
  return <section className="first-teaching collection-teaching" data-testid={`collection-teach-${kind}`}>
    <PlayPrompt>{title}</PlayPrompt>
    <div className="first-teaching-space">
      {kind === "pair" ? <>
        <div className="first-example-row"><div className="teaching-paper"><ShapePicture kind="circle" label="Circle drawing"/><span>Picture</span></div><span className="teaching-compare" aria-hidden>+</span><div className="first-name first-name-join">Circle<small>Name</small></div></div>
        <p className="collection-explanation">The <strong>picture and its name</strong> belong together.</p>
      </> : kind === "name" ? <>
        <div className="collection-model-row"><div className="teaching-paper"><ShapePicture kind="triangle" label="A drawing with three corners"/><span>Three corners</span></div><span className="teaching-compare" aria-hidden>→</span><div className="collection-model-tray"><ShapePicture kind="triangle"/><strong>Triangle</strong><span>Teaching tray</span></div></div>
        <p className="collection-explanation">This picture is a <strong>triangle</strong>.<br/>Put it in the tray with that name.</p>
      </> : <>
        <div className="first-example-row">{["circle", "triangle"].map(kind => <div className="teaching-paper" key={kind}><ShapePicture kind={kind} label={`Draw one ${kind}`}/><strong>{kind === "circle" ? "Circle" : "Triangle"}</strong></div>)}</div>
        <p className="collection-explanation"><strong>Draw one. Then choose its tray.</strong><br/>We’ll check our collection before teaching.</p>
      </>}
    </div>
  </section>;
}
export const DOODLE_COLLECTION_DIAGRAMS = {
  "doodle-collection-pair": () => <CollectionTeaching kind="pair"/>,
  "doodle-collection-name": () => <CollectionTeaching kind="name"/>,
  "doodle-collection-start": () => <CollectionTeaching kind="start"/>,
};
