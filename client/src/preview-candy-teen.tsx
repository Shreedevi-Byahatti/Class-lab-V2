import "./fonts-self-hosted.css"; import "./fonts-noto-emoji.css"; import "./index.css";
import { useRef } from "react"; import { createRoot } from "react-dom/client";
import { CandyStage } from "@/lib/blockly/stages/CandyStage";
function B({t,c}:{t:string;c:any}){const r=useRef(null);return(<div><div style={{color:"#fff",fontSize:12,fontWeight:800,margin:"8px 0 6px"}}>{t}</div><div style={{width:1000,height:600,overflow:"hidden",borderRadius:10}}><CandyStage ref={r} config={c}/></div></div>);}
createRoot(document.getElementById("root")!).render(<div style={{padding:16}}>
  <B t="within-20: make 13 (empty double ten-frame + ten line)" c={{customer:"remy",target:13}}/>
  <B t="within-20: make 13, tray1 prefilled 8 (make-a-ten start)" c={{customer:"finn",target:13,prefill:{tray:1,count:8}}}/>
</div>);
