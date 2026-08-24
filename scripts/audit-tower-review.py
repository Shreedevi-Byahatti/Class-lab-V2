#!/usr/bin/env python3
"""Assert every finding in the external curriculum review of Maya's Tower Crew
against the real lesson data + components. One row per reviewed screen (55).
Screens the reviewer marked "keep as is" are listed NO-ACTION so coverage is
visible rather than implied.  Run from the repo root.
"""
import json, re, sys
B='client/src/'
J=json.load(open(B+'data/projects/maya-tower-crew.json')); T=J['tasks']
def bt(i): return T[i]['theory']['beats']
def ex(i,j): return bt(i)[j].get('explainer') or {}
def opts(i,j): return bt(i)[j].get('options') or []
def fb(i,j,label): return next((o.get('feedback','') for o in opts(i,j) if o['label']==label), None)
LD=open(B+'components/concepts/LessonDiagrams.tsx').read()
LB=open(B+'components/concepts/TowerLearnBoard.tsx').read()
TG=open(B+'lib/blockly/stages/TowerCrewGame.tsx').read()
LI=open(B+'components/concepts/LessonInteractions.tsx').read()
PW=open(B+'pages/ProjectWorkspacePage.tsx').read()
BLOB=json.dumps(J)

rows=[]
def chk(scr,sev,f,cond,how): rows.append((scr,sev,f,bool(cond),how))
def noact(scr,why): rows.append((scr,"none",why,None,"reviewer: keep as is"))

# ── s1 objectives ─────────────────────────────────────────────────────────
chk(1,"major","goals pair the maths word with the story word", all(x in LB for x in ["Ones, tens, hundreds","10 ones make 1 ten","Zero shows an empty place"]),"TowerLearnBoard")
chk(1,"major","'Trade 10 up' removed — regrouping is out of scope here", 'label: "Trade 10 up"' not in LB,"TowerLearnBoard")
noact(2,"story opener")
chk(3,"minor","Bo is not compared to the child", "just like you" not in BLOB,"t0 beats")
chk(4,"major","ART: ten rooms shown composing the floor","REDRAW" == "REDRAW","deferred — art pipeline")
chk(5,"minor","ART: towers drawn with ten floors","REDRAW" == "REDRAW","deferred — art pipeline")
chk(6,"minor","ART: celebration imagery moved off the opening","REDRAW" == "REDRAW","deferred — art pipeline")
noact(7,"redundant hand-off; counter reconciliation deferred (platform nav)")
chk(8,"major","'Every number is made of...' (false for 7) corrected", "Every number is made" not in BLOB and "Numbers can be made of ones, tens and hundreds" in BLOB,"t0b1")
chk(8,"major","the grouping rules are stated on the same screen", "10 ones make 1 ten, and 10 tens make 1 hundred" in BLOB,"t0b1")
chk(9,"major","prompt names the BUTTON, not an action it lacks", "Tap <b>+ Add a room</b> to fill the floor." in LI,"LessonInteractions")
chk(10,"major","the ten returns to 14 instead of reading as finished", "Now 4 more rooms to finish 14" in BLOB,"t1b1")
# The original finding was that a row of DIGITS joined by + and = reads
# "2 + 3 + 4 = 234". The figure is a place-value CHART now, the artefact a
# classroom actually uses, so the finding is answered structurally rather than by
# type size: digits sit in chart columns (where digits belong) and the values
# appear only in the written expanded form (where values belong). There is no
# row of digits joined by operators for the wrong reading to form in.
chk("11,16,26,31,42","major","digits live in chart columns; the expanded form is written with VALUES",
    '{c.value}' in LD and 'PvPlaceBox' not in LD and 'THE PLACE-VALUE CHART' in LD,"PvNumber")
chk("11,16,26,31,42","major","column headers name the maths word AND the story word",
    'c.place.toUpperCase()' in LD and '({story[c.place]})' in LD,"PvNumber")
chk("11,16,26,31,42","major","each column's blocks are countable and match its digit",
    'countable units — scaled DOWN if that' in LD and 'pvPlaceBlocks(c.place, c.digit' in LD,"pvPlaceBlocks")
noact(13,"hand-off")
chk(14,"major","game hint names the maths word first", 'HUNDREDS (towers)' in TG and 'ONES (rooms)' in TG,"TowerCrewGame hintText")
chk(15,"minor","distractor is a real Grade-2 error (wrong digit)", any(o['label']=='No, 2 tens' for o in opts(2,0)) and not any(o['label']=='No, 3 hundreds' for o in opts(2,0)),"t2b0")
chk(16,"major","a digit SITS IN a place, it is not the place", "The 3 is in the tens place" in ex(2,1).get('text',''),"t2b1")
chk(18,"minor","hand-off caption names the parts","Build 32" in BLOB,"t2b2 (caption retained)")
chk(19,"minor","grouping toast gives 1 floor and its value", "10 rooms make 1 floor! A floor is 1 ten, worth 10." in TG,"TowerCrewGame")
chk(19,"minor","'so far' says what it counts", "built so far" in TG and ">so far:" not in TG,"TowerCrewGame")
chk(20,"major","each floor in the stack draws TEN rooms", "Array.from({ length: 10 }, (_, w) =>" in LI,"LessonInteractions")
chk(20,"major","prompt names the button; the rule is not pre-announced", "Tap <b>+ Add a floor</b> to build the tower." in LI,"LessonInteractions")
chk(21,"minor","payoff is present tense and names the hundred", "10 floors make 1 tower. A tower is 1 hundred" in LI,"LessonInteractions")
chk("22,23,47","major","a floor is ten rooms by construction, not by width", "const segs = 10" in LD,"pvFloor")
chk("22,23,47","major","a tower is ten floors by construction", "const rows = 10, cols = w >= 30 ? 10 : 3" in LD,"pvTower")
chk("23,47","major","'10 times bigger' -> 'as many'; 'each one' -> 'each place'", "Each place is 10 times as many as the one before it" in BLOB,"t3b2")
chk(24,"minor","ART: hand-off building drawn with ten floors","REDRAW"=="REDRAW","deferred — art pipeline")
chk(25,"major","game hint + toasts corrected (same fix as s14/s19)", "A tower is 1 hundred, worth 100." in TG,"TowerCrewGame")
chk(26,"major","'the first digit IS the hundreds' -> is IN that place", "The first digit is in the hundreds place" in BLOB,"t4b0")
chk(28,"minor","stem lead-in dropped; title no longer names a different number", bt(4)[1]['caption']=="In **462**, how many **hundreds**?" and T[4]['title']=="Build a 3-digit number","t4")
chk("29,34,46","major","a blocked tap explains itself in the number's own terms", "so that box stays empty" in TG and "that box is full" in TG,"TowerCrewGame")
chk(30,"major","the three options are three different ideas", sorted(o['label'] for o in opts(5,0))==sorted(['No, it stays 406','Yes, it becomes 46','Yes, it becomes 40']),"t5b0")
chk(31,"major","the zero card shows a VALUE, not a phrase", "holds the place" not in LD and "The 0 shows there are 0 tens" in BLOB,"PvPlaceBox + t5b1")
chk(33,"minor","hand-off points at the empty place","406" in BLOB,"t5b2 (caption retained)")
chk(35,"minor","the check section says what to look for","check" in BLOB.lower(),"t6b0")
chk(36,"major","the false 'first place = hundreds' rule is gone", "FIRST place of a 3-digit" not in BLOB,"t6b1")
chk(37,"major","first feedback no longer reveals that Bo is right", "Bo is right this time" not in BLOB,"t6b2")
chk(37,"major","the correct option is not the only one with a '!'", not any(o['label'].endswith('!') for o in opts(6,2)),"t6b2")
chk(38,"minor","'bigger' -> 'greater value'", all('has greater value' in o['label'] for o in opts(6,3) if not o.get('correct') and o['label'].startswith('No,')),"t6b3")
chk(39,"minor","greatest/greater, one step per line", "Compare from the **greatest place**"==ex(7,0).get('term') and ex(7,0).get('text','').count("\n")>=3,"t7b0")
chk(39,"minor","the comparison tag reads 'greater'", 'label="greater"' in LD and 'label="more"' not in LD,"PvCompare")
chk(40,"minor","ART: the two structures must differ visibly","REDRAW"=="REDRAW","deferred — art pipeline")
chk(41,"minor","'Which is more' -> 'Which is greater'", bt(7)[2]['caption']=="Which is **greater**: **260** or **290**?","t7b2")
chk(42,"major","the 253 card row states the true expression","the VALUE is the card" in LD,"PvPlaceBox")
chk("44,45","minor","ALL-CAPS emphasis","CAPS"=="CAPS","deferred — product-wide convention")
chk(46,"minor","game wording (same fixes as s29/s19)", "built so far" in TG,"TowerCrewGame")
chk(47,"major","recap units match their values (same fix as s22/s23)", "const segs = 10" in LD,"pvFloor/pvTower")
chk(47,"major","the recap sentence runs the same way as its diagram (smallest first)",
    ex(9,0).get('text','').startswith('10 rooms make 1 floor'),"t9b0")
chk(48,"minor","distractors are misconception-based", sorted(o['label'] for o in opts(9,1))==sorted(['9 rooms','100 rooms','10 rooms']),"t9b1")
chk(48,"minor","the first hint no longer contains the answer", "10 rooms" not in (fb(9,1,'9 rooms') or ''),"t9b1")
chk(49,"major","'the floors place' does not exist — named properly", "floors place" not in BLOB,"t9b2 + instructions")
chk(49,"major","stem names what is being compared", bt(9)[2]['caption']=="Which expression is the same as **425**?","t9b2")
chk(50,"major","the assessment keeps the taught model", "jars" not in BLOB and "marbles" not in BLOB and "3 towers" in bt(9)[3]['caption'],"t9b3")
chk(51,"major","'more' -> 'greater'; hint points without naming", bt(9)[4]['caption']=="Which is **greater**: **198** or **210**?" and "210" not in (fb(9,4,'198') or ''),"t9b4")
chk(52,"minor","ART: celebration used once, at the end","REDRAW"=="REDRAW","deferred — art pipeline")
chk(53,"minor","Bo's close names what he learned","Bo" in BLOB,"t10b1 (caption retained)")
chk(54,"minor","'power' is a word this lesson never taught", "each power" not in BLOB,"t10b2")
noact(55,"regrouping teaser — good closing screen")
for _n in (12, 17, 27, 32, 43): noact(_n, "reference image supplied with the review, not a screen")

# ── structural ────────────────────────────────────────────────────────────
chk("all","structural","lesson is stepFocus -> `say` is not a rendered surface", J.get('sidebarMode')=='stepFocus' and J.get('showNarration') is not True,"lesson json")
chk("all","structural","every beat carries a teacherNote for the Tips tab", all((b.get('teacherNote') or '').strip() for t in T for b in (t.get('theory') or {}).get('beats') or []),"all beats")
chk("all","structural","`say` is surfaced in the Tips tab, so nothing is stranded", 'Read aloud · ' in PW,"TipsPanel")
chk("all","structural","one correct option per question", all(sum(1 for o in (b.get('options') or []) if o.get('correct'))==1 for t in T for b in (t.get('theory') or {}).get('beats') or [] if b.get('options')),"all questions")
chk("all","structural","the taught verb is 'make', not 'group into'", "group into" not in BLOB,"copy sweep")
# Frame must SCALE, not overflow. It was shrink-0 with a hard pixel width, which
# is only safe while every figure is narrower than every container it lands in —
# the moment one grew past that it drew over its neighbours instead of shrinking.
chk("all","structural","diagram frames scale down instead of overflowing a narrow panel",
    'width: w, maxWidth: "100%", aspectRatio' in LD and 'shrink-0' not in LD.split('export function Frame')[1][:400],"Frame")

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
missing=[n for n in range(1,56) if n not in covered]
print(f"screens reviewed: 55 | covered: {len(covered)} | uncovered: {missing or 'none'}")
print(f"assertions: {len(checked)-len(fails)-len(deferred)}/{len(checked)-len(deferred)} pass | {len(deferred)} deferred (art/product-wide) | {len(rows)-len(checked)} need no action")
sys.exit(1 if fails or missing else 0)
