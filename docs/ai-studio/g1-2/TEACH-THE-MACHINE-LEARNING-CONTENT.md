# Teach the Machine: what each lesson teaches (from manuscript 19)

**Grades 1–2 (ages 6–8) · Module 8 · classes 61–70 · 10 lessons**
Draft 2, 10 November 2026, G1-5 session. Replaces draft 1 (same file), which restated production
instead of manuscript 19.

**Source:** `~/Documents/ChatGPT/CogAT/artifacts/classlab-module-redesign-2026-11-04/19-DOODLE-CONTENT-FIRST-TEACHING-MANUSCRIPT.md`
(passed by both sessions as the module's learning direction, gate 1, 4 Nov 2026; record in `20-CONTENT-FIRST-REVIEW-AND-GATES.md`).
This table only condenses it. Where this table and the manuscript differ, the manuscript wins
until Suneet says otherwise.

**Scope:** teaching content only. No story, screens, boards, art or step lists. Those are designed
later, from this.

**The curriculum's promise:** *"An AI that recognises their own drawings, and a list of what
confuses it."*

---

## The whole module, as a child would say it at the end

> "I drew pictures and gave them names. My picture learner compares a new drawing with my
> pictures and says one of the names I taught it. It can't say anything else, and it can be
> wrong, so a person checks. I tested it fairly, found what tricks it and why, and I can show you."

## The ten lessons

G1 = what a Grade 1 child shows (pointing, choosing, saying aloud). G2 = what a Grade 2 child adds
(a short reason, less help). Neither grade has to read much or type.

| # | Lesson question | What we teach | How we teach it (worked example) | Learning goal: the child can… | Wrong idea we correct | Carries to next lesson |
|---|---|---|---|---|---|---|
| **1** | **What can a picture learner do?** | A person names a drawing with a **rule** ("3 corners, so triangle"). Concy's **prepared** picture learner has no rule. It has **picture cards with names**, compares a new drawing with them, and says the **name of the closest card**. Its guess can be wrong, so a **person checks**. | Paper circle and triangle; the teacher counts corners aloud (the rule). Then two named cards and a new roundish drawing: "It compares, then says one card's name. It does not use our corner rule." Then the live prepared learner: predict **Circle or Triangle** (never the exact card), run it, show the card it used, check it. | **G1:** predict a name, point to the card it used, say *fits / does not fit / not sure*. **G2:** say "I predicted __, it said __, the card it used was __." | "The AI (or Concy) knows every drawing." | The question "Those cards were made for us. Could we make our own?" |
| **2** | **What should I teach it?** | A **teaching card** is a drawing **plus its correct name**. A wrong name teaches it the wrong thing. Drawings of one shape can look a bit different and still share a name. **Teach** makes *my picture learner, version 1* from checked cards. | A circle with a Circle name card, placed together. Then a triangle under a Circle name: "What would that tell the learner?" Move the name: "The picture didn't change. We fixed what we told it." The teacher draws and checks one card slowly; the child makes 4 circles and 4 triangles, checks each, then presses Teach. | **G1:** make cards whose picture and name agree, point to picture and name to check each one, press Teach. **G2:** explain why a wrongly named card could cause a wrong guess later. | "I can put a card in any tray; it'll know what I mean." | The child's own checked cards and **version 1**. |
| **3** | **How can I test it fairly?** | **Teaching and testing are different jobs.** A teaching card always finds **itself**, so testing with it tells us little. A fair test is a **new drawing**. **Trying a drawing does not teach it**; only Teach does. Keep 3 things apart: *I thought / It said / I checked*. | The L2 circle card next to a newly drawn circle: "Which did we teach with? Which is a new try?" Then a three-place mat, filled only from the child's real prediction and the learner's real answer. | **G1:** sort "taught with" from "new to try", fill the mat, choose fits / does not fit. **G2:** explain why testing an old teaching card is less useful. | "Trying a new picture teaches it." | A saved **new test** with its result. |
| **4** | **Can I find its edge?** | It makes every drawing **fill its square box**, so small, big, tall and moved drawings look alike to it. It **never turns** a drawing. A turned triangle can end up **closest to a circle card**, and the card it used explains the name. | A small, a tall and an upside-down triangle go through a big visible "picture box": the first two still point up, the third still points down. A prepared learner with only upright triangle cards calls the upside-down one Circle (engine-checked). Then the child designs their own hard drawing, predicts a name, runs it, and sees the card. A triangle that still gets Triangle is an honest result. | **G1:** make a turned drawing, predict a name, point to the card it used. **G2:** compare a sideways and an upside-down result, without saying every learner would do the same. | "Making it bigger or moving it is the same as turning it." | One **real hard or surprising case**. |
| **5** | **Did a new example help?** | A **missing kind** of card can help. We find out by trying **the same drawings before and after** the change. **Changed is not the same as improved**: a drawing can stay wrong or get worse. | A prepared practice learner with upright triangles. Fix the drawings first: an upside-down triangle plus an upright one that it already gets right (the control). Add an upside-down Triangle card, Teach, run the same drawings: the upside-down one changes Circle → Triangle and the control stays (engine-checked probe). Then the child does the same with their own L4 case and reports what really happened. | **G1:** put *same* or *changed* beside each picture. **G2:** say "On these pictures it changed __; we haven't tried every drawing." | "More cards always make it better." | Before and after **for each picture**, with the version. |
| **6** | **Is a teaching card misleading it?** | Two **different causes**: a **wobbly card with the right name** is fine; a **clear drawing with the wrong name** is wrong teaching. A wrong name only affects drawings **closest to that card**, not every drawing. | In a marked **practice booth** (never the child's own cards): a wobbly triangle named Triangle and a clear triangle named Circle. "Which one tells the learner the wrong name?" A test drawing close to the wrong card gets the wrong name; fix the card and test the same drawing again. Then the child checks their own cards. "None found" is a fine answer. | **G1:** point to the card whose picture and name don't agree. **G2:** explain "for a drawing close to this card, it may say the wrong name on the card." | "A wobbly drawing is a bad card." | The repaired practice case; the child's own cards **checked**. |
| **7** | **When should a person decide?** | A learner taught only Circle and Triangle **must say Circle or Triangle** for any drawing, even a square. It has no "neither". **A person decides** when to trust it: if we never taught this kind, or we can't tell what was drawn, **ask a person**. Only a guess **a person has checked** may make something happen. | Three drawings: a clear circle, a clear square (never taught) and a scribble. Two yes/no questions, one at a time: "Did we teach this kind?" "Can we tell what was drawn?" The live learner still names the square Circle or Triangle (show the real answer). Then a short BlockLab step: the new event "a person checked the guess" (taught explicitly) is the only thing that lights the lamp. | **G1:** answer the two questions, choose *use it* or *ask a person*, stop one unchecked action. **G2:** sort taught, untaught and unclear drawings, and explain why the square still got a taught name. | "It named it, so that's what it is." | The **ask-a-person rule** and an honest **boundary case** (the square). |
| **8** | **Which cases confuse it?** | A **Tricky List** entry is a real case in 4 parts: **drawing → it said → we checked → possible reason**. There are **three different reasons**, each with its own fix: *this card has the wrong name* (rename it) · *we had no card drawn this way* (add a card like it) · *we never taught this name* (a person decides). *Not sure yet* is allowed. A hard try that fit can go on the list too. | One real saved case shown as a 4-part picture strip. The first three parts come from the record; the reason is chosen only after looking at the card it used. The three reasons are taught one at a time, with the L6, L4 and L7 cases as examples. The child picks 2–3 of their own cases and says one sentence each; the teacher can write it. | **G1:** make one picture strip and point to a reason (or *not sure yet*). **G2:** compare two causes and defend one entry. | "The list is just my mistakes, like a score." | The child's own **Tricky List**. |
| **9** | **Can our list predict a visitor's drawing?** | **Other people draw differently.** Use your own list to **predict** which visitor drawing will be hard, test it, then **update the list**. One test proves only that picture on that version. | Read a list entry, e.g. "upside-down triangles were hard." A visitor draws a different upside-down triangle (or a named, prepared visitor drawing). Predict from the list, run it, compare, and update the list either way. Optionally, one new kind of challenge that isn't on the list yet. | **G1:** point to a drawing the list says will be hard, then update one list picture after the run. **G2:** say whether the list's reason still fits. | "Everyone draws like me." | A **starred, real visitor case**. |
| **10** | **The Doodle Expo: can I show and explain my learner?** (portfolio project) | Putting it all together: a claim about my learner needs **examples, a new test, a person's check, and a limit**. The child explains how it works, shows it live on a visitor's drawing, backs one claim with evidence, and names something it still can't do or a next test. | The class rehearses with real cards: "I drew these pictures and named them. It compares a new drawing with them and says one of its names. A person checks." Then a worked prepared mini-exhibit, pointing to the part behind each claim. Then the child builds their own and runs a new visitor drawing in front of the class. | **G1:** point, choose pictures, and finish the two sentences aloud. **G2:** explain one result and a next test with less help. *Sentences:* "On this picture it said __ and we checked __." · "A picture it still needs help with is __" or "It fit every picture I tried, so next I'd try __." | "Expo means everything is solved." | **The portfolio project** (below). Next module: the story machine works on instructions, a different kind of input. |

## The portfolio project (Lesson 10)

A saved project the child owns and can reopen after the lesson. It is assembled from their real
work, never from a template:

| Part | Comes from | What it shows |
|---|---|---|
| My teaching cards | L2 (and cards added in L5) | "I drew these and named them." |
| How it guesses | L1 explanation, said by the child | The child's own sentence about how it works. |
| A live test on a visitor's drawing | L10, run on the shown version | What it said, and what the person checked. |
| My Tricky List | L8, updated in L9 | 2–3 real entries with what it said, what we checked, and the reason. |
| The starred visitor case | L9 | A real visitor drawing, labelled with where it came from. |
| Before and after (only if real) | L5 | The same drawing on two versions. Never invented. |
| My two sentences | L10 | One result with evidence, and one limit or next test. |

Teacher: can open it read-only. **Not built yet:** saving it across devices, reopening it, and the
teacher's view. This is a build requirement, not a content claim.

## The five skills the child should use again before the Expo

1. **Example quality** (L2, L6): picture and name agree.
2. **Fair testing** (L3, L9): a new drawing, not a teaching card.
3. **Finding the cause** (L4, L6, L7, L8): which of the three reasons.
4. **Fair comparison** (L5, L9): the same drawing before and after.
5. **A person checks** (L1, L3, L7, L10): it can only guess.

Later lessons should give less help each time, not repeat the same yes/no buttons.

## Truth this content depends on (checked in code, 10 Nov 2026)

- It compares with every card and takes the **one closest** card (k = 1, e.g. `client/src/lib/doodle/l1Puzzles.ts:129`).
- It crops to the ink and **stretches to fill the box** (`client/src/lib/trainer/engine.ts:100-128`); it does **not** turn drawings.
- It **always** returns one of its taught names (`engine.ts:182-183`). It has no "neither".
- Testing does not add cards; only Teach changes it.
- A teaching card tested again finds itself.
- Two cards can be almost equally close (L1 pack: 0.916 vs 0.909), so **never ask a child to guess the exact card**.
- A very tiny drawing can flip; this is a teacher note, not a lesson idea.

## Open questions for review

1. **The word for the machine.** The manuscript says "picture learner"; the rebuilt L1 (9 Nov) says "the picture AI"; production says "my AI". Which one, everywhere?
2. **L1 prediction.** The manuscript asks for a predicted **name**. The rebuilt L1 asks for a **kind of card** ("a Circle card or a Triangle card?"). Keep one.
3. **L7 holds two ideas** (a person decides, and a checked guess gates an action in BlockLab). Is that too much for one Grade 1 class?
4. **Grade 1 load in L5 and L8** (before/after with a control; three reasons). Is either above a 6-year-old?
5. **L10 depends on an unbuilt portfolio.** Build it inside this module, or hold L10?
