import json, re, sys
B='client/src/'
J=json.load(open(B+'data/projects/candy-shop-combos.json'))
T=J['tasks']
def beats(i): return T[i]['theory']['beats']
CB=open(B+'components/concepts/ConceptBeats.tsx').read()
LB=open(B+'components/concepts/LearnBoard.tsx').read()
CS=open(B+'lib/blockly/stages/CandyStage.tsx').read()
SL=open(B+'data/projects/candy-shop-combos-slides.ts').read()

rows=[]
def chk(scr,sev,finding,cond,how):
    rows.append((scr,sev,finding,"PASS" if cond else "FAIL",how))

# ── screen 1 · cover (MAJOR)
chk("1","major","subtitle names two PARTS, not 'two ways'",
    J['subtitle']=="Fill candy boxes with two parts to learn number bonds, and find pairs that make 10.","lesson json")
chk("1","major","3 goals carry their mathematics",
    all(x in LB for x in ["Find two parts that make a whole","Find two parts that make 10","Find the missing part"]),"LearnBoard")
chk("1","major","'Missing part' goal is actually taught",
    any('missing' in (b.get('caption','') or '').lower() or 'missing' in (b.get('say','') or '').lower()
        for b in beats(5)),"t5 beats")
# ── screen 4 · onboarding
chk("4","minor","onboarding: two parts -> one whole",
    'Two parts come together to make one whole!' in SL,"slides.ts")
# ── screen 8
chk("8","minor","t0b1 says two PARTS (box/jar language)",
    '**two parts**' in beats(0)[1]['caption'],"t0b1")
# ── screen 9
chk("9","minor","'can be split into two parts' (not 'is made of')",
    'can be split into two parts' in LB,"LearnBoard footer")
# ── screen 10
chk("10","minor","'Many ways!' not 'Lots of ways!'",
    beats(0)[3]['options'][0]['label']=="Many ways!","t0b3")
# ── screen 11
chk("11","minor","hand bond labels read 'PART: n'",
    'label={`PART: ${a}`}' in CB and 'label={`PART: ${b}`}' in CB,"HandBondFig")
# ── screen 12
chk("12","minor","t2 title no longer claims a 'box' the art lacks",
    T[2]['title']=="Bella's candy order","t2 title")
# ── screens 13/17/21/25/29/33 · overfill (MAJOR x5)
chk("13,17,21,25,29,33","major","jar capped at the WHOLE, not a flat 16",
    'const maxPerTray = config.maxPerTray ?? (target ?? 10);' in CS,"CandyStage")
chk("13,17,21,25,29,33","major","total bounded to target + 3",
    'const maxTotal = target != null ? target + OVERSHOOT : Infinity;' in CS and 'const OVERSHOOT = 3;' in CS,"CandyStage")
chk("13,17,21,25,29,33","major","ceiling explains itself instead of swallowing the tap",
    "That's already more than ${target}! Tap a − button to take some out." in CS,"CandyStage")
chk("25","major","'Give <name> her box' misgendering removed",
    'her box' not in CS and 'Give ${first} the box' in CS,"CandyStage")
# ── screen 15
chk("15","minor","staircase states part + part = whole",
    'part + part = whole' in CB,"BondStaircaseFig")
chk("15,19,31","minor","every staircase beat states a swapped pair is the SAME pair",
    all('SAME pair' in b['say'] for b in [beats(3)[1], beats(4)[1], beats(7)[1]]),"t3b1/t4b1/t7b1 say")
# ── screen 16
chk("16","minor","'Which is NEW?' -> names the task",
    beats(3)[2]['caption']=="You made 5 with **2 and 3**. Which pair is a **new way** to make 5?","t3b2")
# ── screen 19
chk("19","minor","friends-of-ten +1 / -1 pattern is drawn",
    'the structure BEHIND' in CB and '>+1</text>' in CB and '>−1</text>' in CB,"BondStaircaseFig")
chk("19","minor","the +1/-1 pattern is also said aloud",
    'One part goes up by 1 and the other goes down by 1' in beats(4)[1]['say'],"t4b1 say")
chk("15,19,31","minor","staircase fits the 250px figure slot at every whole",
    'const tileH = rungs > 4 ? 20 : 24;' in CB and 'const H = top + rungs * rowH + 24;' in CB,"BondStaircaseFig")
# ── screen 20
chk("20","minor","stem -> 'How many more do you need to make 10?'",
    beats(4)[2]['caption']=="How many **more** do you need to make **10**?","t4b2")
# ── screens 23+24
chk("23,24","minor","duplicate ten-frame screens merged (t5 has 2 beats)",
    len(beats(5))==2 and beats(5)[1]['type']=='question',"t5")
chk("23,24","minor","count-on feedback script applied",
    any(o.get('feedback')=="Yes! 7 + 3 = 10." for o in beats(5)[1]['options'])
    and any(o.get('feedback')=="Start at 7 and count on: 8, 9, 10. That's 3 more!" for o in beats(5)[1]['options']),"t5b1")
# ── screen 26
chk("26","major","13 framed as an extension of friends-of-ten",
    'friends of ten' in beats(6)[0]['say'] and 'Fill a whole ten first' in beats(6)[0]['say'],"t6b0")
# ── screen 27
chk("27","major","make-a-ten is SHOWN (8 fill, 2 complete, 3 loose)",
    beats(6)[1]['figure']=={"kind":"tenFrame","frame":10,"a":8,"b":2,"extra":3,"extraFilled":3},"t6b1")
# ── screen 28
chk("28","moderate","'how many MORE make 13' has 3 empty slots outside the ten",
    beats(6)[2]['figure']=={"kind":"tenFrame","frame":10,"a":10,"extra":3,"extraFilled":0},"t6b2")
# ── screen 29
chk("29","major","Poppy's win names the 10 + 3 structure",
    T[6]['stageConfig'].get('doneText')=="13! That is a whole ten and 3 more. 10 + 3 = 13.","t6 stageConfig")
# ── screen 30
chk("30","minor","prize-game story carries a maths cue",
    'pair of parts' in beats(7)[0]['say'].lower(),"t7b0")
# ── screen 31
chk("31","minor","'Find EVERY way, in order!' -> names the maths",
    beats(7)[1]['caption']=="Find **every pair** — go in order! 🏆","t7b1")
# ── screen 32
chk("32","minor","'lucky number' -> connected to number bonds",
    'lucky' not in CS.lower(),"CandyStage picker")
# ── screen 37
chk("37","moderate","'10 and 2 more' -> the 2 are drawn",
    beats(8)[3]['figure']=={"kind":"tenFrame","frame":10,"a":10,"extra":2,"extraFilled":2},"t8b3")
chk("37","moderate","child-friendly stem",
    beats(8)[3]['caption']=="What number is **10** and **2 more**?","t8b3")
# ── screen 38
chk("38","minor","birds question has a figure at all",
    beats(8)[4].get('figure')=={"kind":"tenFrame","frame":7,"a":5,"b":2},"t8b4")
# ── screen 40
chk("40","minor","recap staircase is a statement, not an instruction",
    'Find them in order!' not in CB,"BondStaircaseFig")

w=max(len(r[0]) for r in rows)
npass=sum(1 for r in rows if r[3]=="PASS")
print(f"{'SCREEN':<{w}}  {'SEV':<8} {'STATUS':<6} FINDING")
print("-"*104)
for scr,sev,f,st,how in rows:
    mark = "\033[32m✓\033[0m" if st=="PASS" else "\033[31m✗\033[0m"
    print(f"{scr:<{w}}  {sev:<8} {mark} {st:<5} {f}   \033[2m[{how}]\033[0m")
print("-"*104)
print(f"{npass}/{len(rows)} checks pass")
sys.exit(0 if npass==len(rows) else 1)
