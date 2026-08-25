import "./fonts-self-hosted.css"; import "./fonts-noto-emoji.css"; import "./index.css";
import { useRef } from "react"; import { createRoot } from "react-dom/client";
import { CandyStage } from "@/lib/blockly/stages/CandyStage";
function B({t,c}:{t:string;c:any}){const r=useRef(null);return(<div><div style={{color:"#fff",fontSize:12,fontWeight:800,margin:"8px 0 6px"}}>{t}</div><div style={{width:1000,height:600,overflow:"hidden",borderRadius:10}}><CandyStage ref={r} config={c}/></div></div>);}
createRoot(document.getElementById("root")!).render(<div style={{padding:16}}>
  <B t="a-different-way (REAL config: rejects Bella's first pair 2+3)" c={{customer:"bella",target:5,phases:1,frame:5,usedAlready:[[2,3]]}}/>
  <B t="bella make 5 (start)" c={{customer:"bella",target:5,phases:1,frame:5}}/>
  <B t="finn make 10 prefill 7" c={{customer:"finn",target:10,phases:1,frame:10,prefill:{tray:1,count:7}}}/>
</div>);
