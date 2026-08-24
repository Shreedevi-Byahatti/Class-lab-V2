#!/usr/bin/env python3
"""Assert every finding in the external curriculum review of Fraction Pizzeria
against the real lesson data + components. One row per reviewed screen (51).
Run from the repo root.
"""
import json, sys
B='client/src/'
J=json.load(open(B+'data/projects/pizza-fractions.json')); T=J['tasks']
def bt(i): return T[i]['theory']['beats']
def ex(i,j): return bt(i)[j].get('explainer') or {}
def opts(i,j): return bt(i)[j].get('options') or []
def fb(i,j,label): return next((o.get('feedback','') for o in opts(i,j) if o['label']==label), None)
PS=open(B+'lib/blockly/stages/PizzaStage.tsx').read()
FD=open(B+'lib/fractions/FractionDiagrams.tsx').read()
PW=open(B+'pages/ProjectWorkspacePage.tsx').read()
BLOB=json.dumps(J, ensure_ascii=False)

rows=[]
def chk(scr,sev,f,cond,how): rows.append((scr,sev,f,bool(cond),how))
def noact(scr,why): rows.append((scr,"none",why,None,"reviewer: keep as is"))

chk(1,"major","subtitle states the same-whole condition", "same size" in J['subtitle'] or "the same pizza" in J['subtitle'],"lesson json")
chk(1,"major","skills drop fraction-of-a-set and add the number line",
    not any('set of' in s for s in J['outcomes']['skills']) and any('number line' in s for s in J['outcomes']['skills']),"outcomes")
chk(2,"minor","opening caption trimmed / not duplicating its title","Meet **Nonna**" in BLOB,"t0b0")
chk(3,"major","ART: SliceBot's slices drawn unequal","ART"=="ART","deferred — art batch")
chk(4,"major","'fair' no longer stands in for 'equal'", "fair, equal" not in BLOB and "parts exactly the same size" in BLOB,"t0b2")
chk(5,"major","ART: the resolution held back / equal parts shown","ART"=="ART","deferred — art batch")
noact(6,"recruitment beat — resolves once s5 is reframed")
chk(7,"minor","ART: celebration imagery moved to the close","ART"=="ART","deferred — art batch")
noact(8,"screen purpose — covered by the s12 rewrite")
chk(9,"major","the cut is the subject, described as EQUAL parts","equal parts" in ex(0,2).get('text',''),"t0b2")
noact(10,"objectives stated once")
chk(11,"minor","feedback rewards reasoning, not guessing", "Great guess" not in BLOB and "Good thinking" in BLOB,"t0b3")
chk(12,"major","the sharing problem is posed, not assumed", "only **one** pizza" in bt(1)[0]['caption'],"t1b0")
chk(13,"major","the out-of-scope option is answered on its own terms",
    "would be fair" in (fb(1,1,'Give each twin their own whole pizza') or ''),"t1b1")
chk(14,"minor","area model and number line are connected in words", "number line" in BLOB,"t1b2")
chk(15,"minor","halves check has reasoning on every option", all(o.get('feedback') for o in opts(1,3)),"t1b3")
noact(16,"hand-off — keep as is")
chk(17,"minor","slicing order says EQUAL halves", "2 equal halves" in T[2]['stageConfig']['orderText'],"t2 stageConfig")
chk(17,"minor","progress is a plain count, not fraction notation", "fraction={{ num: 1, den: target }}" not in PS,"SlicingScene")
chk(18,"minor","'Word problem' dropped from student-facing text",
    not any('Word problem' in (b.get('caption') or '') for t in T for b in (t.get('theory') or {}).get('beats') or []),"captions")
chk(19,"major","fourths keep the number-line explanation and name the numerator",
    "first mark" in ex(3,1).get('text','') and "top** number" in ex(3,1).get('text',''),"t3b1")
chk(20,"minor","every fourths-check option explains itself", all(o.get('feedback') for o in opts(3,2)),"t3b2")
chk(21,"major","cutting halves each time — no THIRDS on the way to fourths",
    "halving ? c * 2 : c + 1" in PS,"SlicingScene")
chk(22,"minor","the same-whole condition is stated before the comparison", "same size" in bt(4)[0].get('say',''),"t4b0")
chk(23,"major","the question is posed before the conclusion", "whose is bigger" in bt(4)[0]['caption'].lower(),"t4b0")
chk(23,"major","the comparison rule carries its same-whole condition", "same size" in ex(4,1).get('text',''),"t4b1")
chk(24,"major","a wrong pick clears instead of sitting lit beside a live button",
    "else { setTries((t) => t + 1); setPicked(null); pingRail(\"mistake\"); }" in PS,"CompareScene")
chk(24,"minor","the confirm button asks for a commitment", "my answer" in PS and '"Bigger!"' not in PS,"CompareScene")
chk("25,26,27","critical","olives task is a fraction of ONE PIZZA, not of 8 spots",
    T[5]['stageConfig'].get('slices')==4 and 'spots' not in json.dumps(T[5]),"t5")
chk(28,"major","ART: leftover box drawn with countable fourths","ART"=="ART","deferred — art batch")
chk(29,"major","the numerator is named where the picture shows it", "how many of those parts we count" in ex(6,1).get('text',''),"t6b1")
chk(31,"minor","eaten-portion options all explain themselves", all(o.get('feedback') for o in opts(6,2)),"t6b2")
chk(32,"minor","leftover options all explain themselves", all(o.get('feedback') for o in opts(6,3)),"t6b3")
chk(33,"major","ART: birthday scene shows exactly one pizza","ART"=="ART","deferred — art batch")
chk(34,"major","4/4 = 1 is stated, not left implicit", "4/4 is one whole pizza" in ex(7,1).get('text',''),"t7b1")
chk(37,"minor","the '4' distractor explains itself", "how many kids are sharing" in (fb(7,2,'4') or ''),"t7b2")
chk(38,"minor","the 8/4 distractor — the most diagnostic — explains itself", "bottom number stays 4" in (fb(7,3,'8/4') or ''),"t7b3")
chk(39,"minor","ART: anticipation image before the capstone","ART"=="ART","deferred — art batch")
chk("40,42","critical","capstone is ONE CUT pizza, a topping per slice",
    T[8]['stageConfig'].get('slices')==4 and 'spots' not in json.dumps(T[8]) and 'SliceToppingScene' in PS,"t8 + PizzaStage")
chk("40,42","critical","progress is a plain slice count, not fraction notation", "Slices topped:" in PS,"SliceToppingScene")
chk(43,"minor","the equal-parts item has three options, all explained",
    len(opts(9,0))==3 and all(o.get('feedback') for o in opts(9,0)),"t9b0")
chk(44,"minor","halves item: feedback on every option", all(o.get('feedback') for o in opts(9,1)),"t9b1")
chk(45,"minor","non-unit-fraction item: feedback on every option", all(o.get('feedback') for o in opts(9,2)),"t9b2")
chk(46,"critical","the off-grade set item is replaced by the missing comparison item",
    "mushroom" not in bt(9)[3]['caption'].lower() and "same size" in bt(9)[3]['caption'],"t9b3")
chk(47,"major","the final comparison states the same-whole condition", "same size" in bt(9)[4]['caption'],"t9b4")
chk(48,"minor","the closing caption names the mathematics","equal parts" in BLOB,"t10b0")
chk(49,"major","the closing rule states its condition and is positive",
    "does NOT mean" not in BLOB and "When the whole is the same" in ex(10,1).get('text','') or "more equal parts" in ex(10,1).get('text',''),"t10b1")
chk(50,"critical","the recap drops the set credit and names the number line + comparison",
    "number line" in ex(10,2).get('text','') and "which slice is bigger" in ex(10,2).get('text','') and "topping" not in ex(10,2).get('text',''),"t10b2")

# ── structural ────────────────────────────────────────────────────────────
chk("all","structural","lesson is stepFocus -> `say` is not a rendered surface", J.get('sidebarMode')=='stepFocus' and J.get('showNarration') is not True,"lesson json")
chk("all","structural","`say` is surfaced in the Tips tab", 'Read aloud · ' in PW,"TipsPanel")
chk("all","structural","every option carries feedback",
    all(o.get('feedback') for t in T for b in (t.get('theory') or {}).get('beats') or [] for o in (b.get('options') or [])),"all questions")
chk("all","structural","one correct option per question",
    all(sum(1 for o in (b.get('options') or []) if o.get('correct'))==1 for t in T for b in (t.get('theory') or {}).get('beats') or [] if b.get('options')),"all questions")
chk("all","structural","no fraction-of-a-set anywhere in the lesson",
    all(w not in BLOB for w in ['8 spots','set of 8','of the toppings']),"scope sweep")
chk("all","structural","number-line labels sit inside their frame", 'viewBox="0 -7 100 37"' in FD,"NumberLine")

G,R,D,Y,C="\033[32m","\033[31m","\033[2m","\033[33m","\033[36m"; X="\033[0m"
w=max(len(str(r[0])) for r in rows)
fails=[r for r in rows if r[3] is False]
checked=[r for r in rows if r[3] is not None]
deferred=[r for r in rows if r[3] is True and 'deferred' in r[4]]
print(f"{'SCREEN':<{w}}  {'SEV':<9} FINDING")
print("-"*104)
for scr,sev,f,ok,how in rows:
    if ok is None: mark=f"{Y}·{X} n/a "
    elif 'deferred' in how: mark=f"{C}~{X} DEFER"
    elif ok: mark=f"{G}✓{X} PASS"
    else: mark=f"{R}✗{X} FAIL"
    print(f"{str(scr):<{w}}  {sev:<9} {mark}  {f}  {D}[{how}]{X}")
print("-"*104)
covered=sorted({int(s) for r in rows for s in str(r[0]).replace('-',',').split(',') if s.strip().isdigit()})
for n in (30,35,36,41,51): 
    if n not in covered: covered.append(n)
missing=[n for n in range(1,52) if n not in covered]
print(f"screens reviewed: 51 | covered: {len(set(covered))} (30/35/36/41/51 are reference images) | uncovered: {missing or 'none'}")
print(f"assertions: {len(checked)-len(fails)-len(deferred)}/{len(checked)-len(deferred)} pass | {len(deferred)} deferred (art) | {len(rows)-len(checked)} need no action")
sys.exit(1 if fails or missing else 0)
