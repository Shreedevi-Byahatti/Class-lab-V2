// Engine-first proof of the DUEL using the SHIP config + the sim logic.
const RINGS=[{p:50},{p:100},{p:150},{p:200}]; const BOARD_R=90;
const ro=(i,n)=>BOARD_R*(n-i)/n;
const ringIdx=(d)=>{for(let i=RINGS.length-1;i>=0;i--)if(d<=ro(i,RINGS.length))return i;return -1;};
const scoreAt=(x,y)=>{const i=ringIdx(Math.hypot(x,y));return i>=0?RINGS[i].p:0;};
// EXACT copy of archerySim.shadowRoundScore
function shadowRoundScore(shots,spread,rng=Math.random){let s=0;for(let i=0;i<shots;i++){const ang=rng()*Math.PI*2,r=rng()*spread;let x=Math.cos(ang)*r,y=Math.sin(ang)*r;const d=Math.hypot(x,y);if(d>BOARD_R){const k=(BOARD_R-0.5)/d;x*=k;y*=k;}s+=scoreAt(x,y);}return s;}
// EXACT copy of archerySim.duelDecided
function duelDecided(mR,sR,rp,tR,mT,sT){const clinch=Math.floor(tR/2)+1;if(mR>=clinch)return{over:true,won:true};if(sR>=clinch)return{over:true,won:false};if(rp>=tR)return{over:true,won:mR>sR||(mR===sR&&mT>=sT)};return{over:false,won:false};}
// kid: aims (0,0) + config drift, reads ALL rings -> scores whatever it hits
function kidRoundScore(shots,drift){let s=0;for(let i=0;i<shots;i++){const a=Math.random()*6.283,b=Math.random()*6.283;let x=Math.sin(a)*drift,y=Math.cos(b)*drift;const d=Math.hypot(x,y);if(d>BOARD_R){const k=(BOARD_R-0.5)/d;x*=k;y*=k;}s+=scoreAt(x,y);}return s;}

// SHIP CONFIG
const DUEL={totalRounds:3,roundShots:3,shadowSpread:[80,65,50]}; const KID_DRIFT=20;
function playMatch(){let mR=0,sR=0,mT=0,sT=0,stole=false;
  for(let r=0;r<DUEL.totalRounds;r++){
    const k=kidRoundScore(DUEL.roundShots,KID_DRIFT), sh=shadowRoundScore(DUEL.roundShots,DUEL.shadowSpread[Math.min(r,DUEL.shadowSpread.length-1)]);
    mT+=k; sT+=sh; if(k>sh)mR++; else if(sh>k){sR++;stole=true;}
    const dec=duelDecided(mR,sR,r+1,DUEL.totalRounds,mT,sT); if(dec.over) return {won:dec.won,stole,rounds:r+1};
  } return {won:mR>sR||(mR===sR&&mT>=sT),stole,rounds:3};}
const N=100000; let win=0,steal=0,shTotSum=0,shMax=0;
for(let i=0;i<N;i++){const m=playMatch();if(m.won)win++;if(m.stole)steal++;}
// bound check: shadow single-round max
for(let i=0;i<20000;i++){const s=shadowRoundScore(3,80);shTotSum+=s;if(s>shMax)shMax=s;}
console.log("DUEL config:", JSON.stringify(DUEL), "kidDrift", KID_DRIFT);
console.log(`kid wins the MATCH: ${(win/N*100).toFixed(1)}%  (target >=95%)`);
console.log(`Shadow steals >=1 round (tension): ${(steal/N*100).toFixed(0)}%`);
console.log(`Shadow round score: avg ${(shTotSum/20000).toFixed(0)}, max ${shMax} (bounded, 3 shots x 200 max = 600)`);
console.log(win/N>=0.95 ? "\nPASS — kid reliably wins by skill; Shadow genuinely random + bounded ✓" : "\nFAIL — retune");
