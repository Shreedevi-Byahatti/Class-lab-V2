import "./fonts-self-hosted.css"; import "./fonts-noto-emoji.css"; import "./index.css";
import { useRef } from "react"; import { createRoot } from "react-dom/client";
import { CandyStage } from "@/lib/blockly/stages/CandyStage";
function R({t,w,h,c}:{t:string;w:number;h:number;c:any}){const r=useRef(null);return(<div><div style={{color:"#fff",fontSize:12,fontWeight:800,margin:"0 0 6px"}}>{t} — {w}×{h}</div><div style={{width:w,height:h,overflow:"hidden",borderRadius:10,boxShadow:"0 6px 18px rgba(0,0,0,.4)"}}><CandyStage ref={r} config={c}/></div></div>);}
createRoot(document.getElementById("root")!).render(
  <div style={{padding:20,display:"flex",gap:18,flexWrap:"wrap",alignItems:"flex-start"}}>
    <R t="rail NARROW teach (no cust)" w={360} h={760} c={{ambient:true,served:0,totalOrders:5}}/>
    <R t="rail NARROW bella order" w={360} h={760} c={{ambient:true,customer:"bella",target:5,served:1,totalOrders:5}}/>
    <R t="rail WIDE-ish teach" w={480} h={620} c={{ambient:true,served:2,totalOrders:5}}/>
  </div>
);
