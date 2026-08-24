#!/usr/bin/env python3
"""Assert EVERY finding in the external curriculum review of Tiny's Candy Shop
against the real lesson data + components. One row per reviewed screen (41).
Screens the reviewer marked "keep as is" are listed as NO-ACTION so the coverage
is visible rather than implied.  Run from the repo root:  python3 scripts/audit-candy-review.py
"""
import json, re, sys
B='client/src/'
J=json.load(open(B+'data/projects/candy-shop-combos.json')); T=J['tasks']
def bt(i): return T[i]['theory']['beats']
CB=open(B+'components/concepts/ConceptBeats.tsx').read()
LB=open(B+'components/concepts/LearnBoard.tsx').read()
CS=open(B+'lib/blockly/stages/CandyStage.tsx').read()
SL=open(B+'data/projects/candy-shop-combos-slides.ts').read()

rows=[]
def chk(scr,sev,finding,cond,how): rows.append((scr,sev,finding,bool(cond),how))
def noact(scr,why): rows.append((scr,"none",why,None,"reviewer: keep as is"))

chk(1,"major","subtitle names two PARTS, not 'two ways'", J['subtitle']=="Fill candy boxes with two parts to learn number bonds, and find pairs that make 10.","lesson json")
chk(1,"major","goals use the review's wording", all(x in LB for x in ["Find two parts that make a whole","Find two parts that make 10","Find the missing part"]),"LearnBoard")
chk(1,"major","'missing part' is explicitly taught", any('missing part' in (b.get('caption','')+b.get('say','')).lower() for b in bt(5)),"t5")
noact(2,"story opener"); noact(3,"story"); 
chk(4,"minor","onboarding: two parts -> one whole", 'Two parts come together to make one whole!' in SL,"slides.ts")
noact(5,"story"); noact(6,"story"); noact(7,"story opener")
chk(8,"minor","beat shows ONE box with two distinct flavours", bt(0)[1]['image']=="/tiny/candy/onboard-flavors.jpg","t0b1 image")
chk(8,"minor","caption says two PARTS", '**two parts**' in bt(0)[1]['caption'],"t0b1")
chk(9,"minor","'can be split into two parts'", 'can be split into two parts' in LB,"LearnBoard")
chk(10,"minor","'Many ways!'", bt(0)[3]['options'][0]['label']=="Many ways!","t0b3")
chk(11,"minor","hand-bond labels read 'PART: n'", 'label={`PART: ${a}`}' in CB,"HandBondFig")
chk(12,"minor","title matches the art (no phantom box)", T[2]['title']=="Bella's candy order","t2 title")
chk("13,17,21,25,29,33","major","jar capped at the WHOLE, not a flat 16", 'const maxPerTray = config.maxPerTray ?? (target ?? 10);' in CS,"CandyStage")
chk("13,17,21,25,29,33","major","total bounded to target+3", 'const OVERSHOOT = 3;' in CS and 'target + OVERSHOOT' in CS,"CandyStage")
chk("13,17,21,25,29,33","major","the ceiling explains itself", "That's already more than ${target}!" in CS,"CandyStage")
noact(14,"story")
chk(15,"minor","staircase states part + part = whole", 'part + part = whole' in CB,"BondStaircaseFig")
chk("15,19,31","minor","every staircase beat says a swapped pair is the same pair", all('same pair' in (b.get('teacherNote') or '').lower() or 'same two parts' in (b.get('teacherNote') or '').lower() for b in [bt(3)[1],bt(4)[1],bt(7)[1]]),"teacherNote -> Tips tab")
chk(16,"minor","'Which is NEW?' names the task", bt(3)[2]['caption']=="You made 5 with **2 and 3**. Which pair is a **new way** to make 5?","t3b2")
noact(18,"story")
chk(19,"minor","+1 / -1 pattern is DRAWN, once per column", 'label="+1"' in CB and 'label="−1"' in CB and 'const Rule = ' in CB,"BondStaircaseFig")
chk(19,"minor","+1 / -1 pattern is in the teacher's script", 'goes UP by one' in (bt(4)[1].get('teacherNote') or ''),"teacherNote -> Tips tab")
# compute the staircase's real height from the source constants and check it
# against the figure slot, instead of pinning a specific layout in a string.
def _stair_h(whole):
    m=re.search(r'const tileH = (\d+), gutter = (\d+), rowH = tileH \+ gutter, top = (\d+);', CB)
    if not m: return None
    tileH,gutter,top=(int(g) for g in m.groups())
    rungs=whole//2+1
    return top + rungs*(tileH+gutter) + 32
_BUDGET=320  # FigureSlide maxHeight when the slide has no narration
chk("15,19,31","minor","staircase fits the figure slot at every whole used", all((_stair_h(w) or 9e9) <= _BUDGET for w in (5,6,7,10)),f"computed vs {_BUDGET}px budget")
chk("15,19,31","minor","the figure slot gives back the space a narration-less slide is not using", 'maxHeight: say ? 250 : 320' in CB,"FigureSlide")
chk(20,"minor","stem -> 'How many more do you need to make 10?'", bt(4)[2]['caption']=="How many **more** do you need to make **10**?","t4b2")
noact(22,"story")
chk("23,24","minor","duplicate ten-frame screens merged", len(bt(5))==2 and bt(5)[1]['type']=='question',"t5")
chk("23,24","minor","count-on feedback script", any(o.get('feedback')=="Yes! 7 + 3 = 10." for o in bt(5)[1]['options']) and any(o.get('feedback')=="Start at 7 and count on: 8, 9, 10. That's 3 more!" for o in bt(5)[1]['options']),"t5b1")
chk(25,"major","'Give <name> her box' misgendering removed", 'her box' not in CS and 'Give ${first} the box' in CS,"CandyStage")
chk(26,"major","13 framed as an extension of friends-of-ten", 'friends of ten' in bt(6)[0]['say'] and 'Fill a whole ten first' in bt(6)[0]['say'],"t6b0")
chk(27,"major","make-a-ten SHOWN: 8 fill, 2 complete, 3 loose", bt(6)[1]['figure']=={"kind":"tenFrame","frame":10,"a":8,"b":2,"extra":3,"extraFilled":3},"t6b1")
chk(28,"moderate","'how many MORE make 13' has 3 empty slots outside the ten", bt(6)[2]['figure'].get('extra')==3 and bt(6)[2]['figure'].get('extraFilled')==0,"t6b2")
chk(28,"moderate","same colour coding as the previous slide (8 pink + 2 blue)", bt(6)[2]['figure'].get('a')==8 and bt(6)[2]['figure'].get('b')==2,"t6b2")
chk(29,"major","Poppy's win names the 10 + 3 structure", T[6]['stageConfig'].get('doneText')=="13! That is a whole ten and 3 more. 10 + 3 = 13.","t6 stageConfig")
chk(29,"major","13 builds on a DOUBLE ten-frame so 10+3 is visible", T[6]['stageConfig'].get('frame')==20,"t6 stageConfig")
chk(30,"minor","prize-game story carries a maths cue", 'pair of parts' in bt(7)[0]['say'].lower(),"t7b0")
chk(31,"minor","'Find EVERY way, in order!' names the maths", bt(7)[1]['caption']=="Find **every pair** — go in order! 🏆","t7b1")
chk(32,"minor","'lucky number' -> number bonds", 'lucky' not in CS.lower(),"CandyStage picker")
chk(33,"major","create mode locks the box to the chosen whole", 'config.maxPerTray ?? (target ?? 10)' in CS,"CandyStage")
noact(34,"test item"); noact(35,"test item"); noact(36,"test item")
chk(37,"moderate","'10 and 2 more' -> the 2 are drawn", bt(8)[3]['figure']=={"kind":"tenFrame","frame":10,"a":10,"extra":2,"extraFilled":2},"t8b3")
chk(37,"moderate","child-friendly stem", bt(8)[3]['caption']=="What number is **10** and **2 more**?","t8b3")
chk(38,"minor","birds question has a figure", bt(8)[4].get('figure')=={"kind":"tenFrame","frame":7,"a":5,"b":2},"t8b4")
noact(39,"closing screen")
chk(40,"minor","recap staircase is a statement, not an instruction", 'Find them in order!' not in CB,"BondStaircaseFig")
chk(41,"minor","recap sentence does not repeat 'learned' after the heading", 'You made number bonds, found friends of ten, and found missing parts!' in LB,"LearnBoard")

# ── surface guard: stepFocus never renders `say`, so teaching must live in
# teacherNote (the Tips tab next to Notes/Console) or on the slide itself.
chk("all","structural","lesson is stepFocus -> `say` is not a rendered surface", J.get('sidebarMode')=='stepFocus' and J.get('showNarration') is not True,"lesson json")
chk("all","structural","every beat carries a teacherNote for the Tips tab", all((b.get('teacherNote') or '').strip() for t in T for b in (t.get('theory') or {}).get('beats') or []),"all beats")
PW=open('client/src/pages/ProjectWorkspacePage.tsx').read()
chk("all","structural","no authored text is stranded — `say` is surfaced in the Tips tab", 'Read aloud · ' in PW and '.map((b) => ({ say: b.say, note: b.teacherNote }))' in PW,"TipsPanel")
AS=open('api/_scripts/gen-candy-art.mjs').read()
chk("8,12","structural","new story art is generated with a caption safe-zone", 'COMPOSITION RULE for wide story scenes' in AS,"gen-candy-art.mjs STYLE")

# ── terminology sweep: "jar" must mean the manipulative only ──────────────
chk("13-33","minor","'jar' never names a prize or a whole", 'jar for your wall' not in CS and not any('jar' in (b.get('say','') or '').lower() for t in T for b in (t.get('theory') or {}).get('beats') or []),"copy sweep")

G,R,D,Y="\033[32m","\033[31m","\033[2m","\033[33m"; X="\033[0m"
w=max(len(str(r[0])) for r in rows)
fails=[r for r in rows if r[3] is False]
checked=[r for r in rows if r[3] is not None]
print(f"{'SCREEN':<{w}}  {'SEV':<9} FINDING")
print("-"*100)
for scr,sev,f,ok,how in rows:
    mark = f"{Y}·{X} n/a " if ok is None else (f"{G}✓{X} PASS" if ok else f"{R}✗{X} FAIL")
    print(f"{str(scr):<{w}}  {sev:<9} {mark}  {f}  {D}[{how}]{X}")
print("-"*100)
covered=sorted({int(s) for r in rows for s in str(r[0]).replace('-',',').split(',') if s.strip().isdigit()})
missing=[n for n in range(1,42) if n not in covered]
print(f"screens reviewed: 41 | screens covered: {len(covered)} | uncovered: {missing or 'none'}")
print(f"assertions: {len(checked)-len(fails)}/{len(checked)} pass | {len(rows)-len(checked)} screens need no action")
sys.exit(1 if fails or missing else 0)
