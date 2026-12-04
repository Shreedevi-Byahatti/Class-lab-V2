# Teach the Machine: learning objectives (final)

> **Superseded for lesson content (10 Nov 2026, later the same day).**
>
> - **Lesson rows:** the per-lesson table, words and decisions below are replaced by
>   `TEACH-THE-MACHINE-MODULE-OUTLINE.md` (draft 2 + rulings) and the lesson decks in
>   `teach-the-machine-decks/`. Where they differ, the outline wins. In particular:
>   - Lesson 1 is now "What is AI?";
>   - "example" replaces "teaching card";
>   - Concy is LabChat only and never owns the picture AI;
>   - "kind" means a way of drawing a taught name;
>   - the not-sure hand.
> - **Still current:** "How the picture AI really works", "Build needed" and the portfolio parts.
>   They are corrected and extended by these engine facts from G6-8's deck critiques
>   (`G68-L*-DECK-CRITIQUE-2026-11-10.md`):
>   - **Tiny drawings are accepted.** The L2–L10 pad refuses only a blank drawing
>     (`DoodleBench.tsx:370`); `tooSmall` runs only in the L1 puzzles. A child's tiny drawing is
>     a real result.
>   - **Small circles can flip.** At 0.15–0.20 of the pad they sometimes read Triangle, so never
>     say "small/smaller doesn't fool it". Say "bigger or moved".
>   - **Adding a Triangle-named example can only move answers toward Triangle.** So the "stayed
>     right" control in L5 is a circle.
>   - **Tests to pin before the examples pass uses them:**
>     - **L5:** one example, `kind-down-1`, on both models. Upside-down Circle→Triangle,
>       pointing-left stays Circle, tall-thin stays Triangle, `l1tray-circle-1` stays Circle; plus
>       `kind-down-2` alone flips pointing-left.
>     - **L6 reach set** on `doodle-l6-sneaky`:
>       - reached: `practice-triangle-3`;
>       - not reached: `l1teach-triangle-1`, `practice-triangle-1`, `sam-triangle`.
>     - **L7:** square → Circle.
>     - **fixKinds:** `fixKinds.test.ts:19-22` needs held-out circles; taught circles always find
>       themselves.

**Grades 1–2 (ages 6–8) · Module 8 · classes 61–70 · 10 lessons**
Final version, 10 November 2026. Agreed by Suneet.

**Built from:**
- manuscript 19 (`~/Documents/ChatGPT/CogAT/artifacts/classlab-module-redesign-2026-11-04/19-DOODLE-CONTENT-FIRST-TEACHING-MANUSCRIPT.md`);
- G6-8's critique of draft 2 (`G68-MODULE-TEACHING-TABLE-CRITIQUE-2026-11-10.md`, same folder): all P1 and P2 fixes are applied;
- Suneet's decisions on the five open questions (below).

Draft 2 (`TEACH-THE-MACHINE-LEARNING-CONTENT.md`) is the version that was reviewed. This document
replaces it as the module's teaching contract.

**Scope:** what each lesson teaches and what the child should be able to do. No story, screens,
boards or art. No lesson file is changed by this document.

**The curriculum's promise:** *"An AI that recognises their own drawings, and a list of what
confuses it."*

---

## Decisions (Suneet, 10 Nov 2026)

1. **The machine's name on screen:** "the picture AI". It is "Concy's picture AI" in L1 and "my picture AI" from L2 onwards. "Picture learner" is a teacher word only.
2. **What the child predicts:** the **name** (Circle or Triangle) wherever the live picture AI runs. "A Circle card or a Triangle card?" is allowed only in a worked example where the method is on screen. **Never** ask for the exact card.
3. **Very tiny drawings:** kept as in the manuscript, as a **Grade 2 extension** in L8 and L9 (G6-8's alternative). L4 uses a *small* triangle, never a tiny one.
4. **The portfolio is built inside this module.** L10 is not held back. Its data design comes next, because the cross-device carry and the Tricky List reasons need the same design.
5. **No voice recording** of children. The child's sentences are chosen sentence frames or written down by the teacher.

## The whole module, as a child would say it at the end

> "I drew pictures and gave them names. My picture AI compares a new drawing with my pictures
> and says one of the names I taught it. It can't say anything else, and it can be wrong, so a
> person checks. I tested it fairly, found what tricks it and why, and I can show you."

## The ten lessons

G1 = what a Grade 1 child shows (pointing, choosing, saying aloud). G2 = what a Grade 2 child adds
(a short spoken reason, less help). Neither grade has to read much or type.

| # | Lesson question | What we teach | How we teach it (worked example) | Learning objective: the child can… | Help we take away | Wrong idea we correct | Carries to next lesson |
|---|---|---|---|---|---|---|---|
| **1** | **What can a picture AI do?** | We **can** name a drawing with a rule we say out loud ("3 corners, so triangle"). Concy's **prepared** picture AI has no rule. It has **picture cards with names**. It compares a new drawing with them and says the **name of the closest card**. Its guess can be wrong, so **a person checks**. | Paper circle and triangle; the teacher counts corners aloud (the rule). Then two named cards and a new roundish drawing: "It compares, then says one card's name. It doesn't use our corner rule." Here, "a Circle card or a Triangle card?" is allowed. Then the live prepared picture AI: the child predicts **Circle or Triangle**, runs it, sees the card it used, and checks. Use clear drawings only, never an in-between one. | **G1:** predict a name, point to the card it used, say *fits / does not fit / not sure*. **G2:** say "I predicted __, it said __, the card it used was __." | None yet: the teacher models every move, and the child chooses from the three check buttons. | "The AI (or Concy) knows every drawing." | The question "Those cards were made for us. Could we make our own?" |
| **2** | **What should I teach it?** | A **teaching card** is a drawing **plus its correct name**. A wrong name teaches it the wrong thing. Drawings of one shape can look a bit different and still share a name. **Teach** makes *my picture AI, version 1* from checked cards. | A circle with a Circle name card, placed together. Then a triangle under a Circle name: "What would that tell it?" Move the name: "The picture didn't change. We fixed what we told it." The teacher draws and checks one card slowly; the child makes 4 circles and 4 triangles, checks each one, then presses Teach. **4 + 4 is a classroom scaffold, not a rule of how AI works. The first try after Teach may fit or may not.** | **G1:** make cards whose picture and name agree, point to picture and name to check each, press Teach. **G2:** explain why a wrongly named card could cause a wrong guess later. | The teacher checks the first card with the class; the child checks the rest alone. | "I can put a card in any tray; it'll know what I mean." · "It needs exactly 4 to learn." | The child's own checked cards and **version 1**. |
| **3** | **How can I test it fairly?** | **Teaching and testing are different jobs.** A teaching card always finds **itself**, so testing with it tells us little. A fair test is a **new drawing**. **Trying a drawing does not teach it**; only Teach does. Keep 3 things apart: *I thought / It said / I checked*. | The L2 circle card next to a newly drawn circle: "Which did we teach with? Which is a new try?" Then a three-place mat, filled only from the child's real prediction and the picture AI's real answer. | **G1:** sort "taught with" from "new to try", fill the mat, choose fits / does not fit. **G2:** explain why testing an old teaching card is less useful. | The child fills the mat from their **own** prediction; no answer is offered. | "Trying a new picture teaches it." | A saved **new test** with its result. ⚠ *Build needed: the child's own AI must load on any device, with a named recovery route if it's missing (today it silently falls back to the prepared AI).* |
| **4** | **Can I find its edge?** | It makes every drawing **fill its square box**, so small, big, tall and moved drawings look alike to it. It **never turns** a drawing. A turned triangle can end up **closest to a circle card**, and the card it used explains the name. | A **small** (not tiny), a tall and an upside-down triangle go through a big visible "picture box": the first two still point up, the third still points down. A prepared picture AI with only upright triangle cards calls the upside-down one Circle. Then the child designs their own hard drawing, predicts a name, runs it, and sees the card. A triangle that still gets Triangle is an honest result. | **G1:** make a turned drawing, predict a name, point to the card it used. **G2:** compare a sideways and an upside-down result, without saying every picture AI would do the same. | The child **designs** the hard drawing; no buttons to choose from. | "Making it bigger or moving it is the same as turning it." | One **real hard or surprising case**. |
| **5** | **Did a new example help?** | A **missing kind** of card can help. We find out by trying **the same drawings before and after** the change. **Changed is not the same as improved**: a drawing can stay wrong. | A prepared practice picture AI with only upright triangles. Three pictures first: **upside-down** (it says Circle), **pointing-left** (it says Circle) and an **upright triangle** (it says Triangle). Add **one** upside-down Triangle card, Teach, run the same three: **upside-down changes to Triangle** (now right), **pointing-left stays Circle** (same, still wrong), **upright stays Triangle** (same, right). Then the child does the same with their own L4 case, with the teacher, and reports what really happened. The word "control" is for teachers only ("a picture it already got right"). | **G1:** put *same* or *changed* beside each picture, and say whether it's right now. **G2:** say "On these pictures it changed __; we haven't tried every drawing." | The child **picks which drawings** to run again. | "More cards always make it better." · "Changed means fixed." | Before and after **for each picture**, with the version. |
| **6** | **Is a teaching card misleading it?** | Two **different causes**: a **wobbly card with the right name** is fine; a **clear drawing with the wrong name** is wrong teaching. A wrong name only affects drawings **closest to that card**, not every drawing. | In a marked **practice booth** (never the child's own cards): a wobbly triangle named Triangle and a clear triangle named Circle. "Which one tells it the wrong name?" A test drawing close to the wrong card gets the wrong name; fix the card and test the same drawing again. Then the child checks their own cards. "None found" is a fine answer. | **G1:** point to the card whose picture and name don't agree. **G2:** explain "for a drawing close to this card, it may say the wrong name on the card." | The child **checks their own cards alone**; "none found" is allowed. | "A wobbly drawing is a bad card." | The repaired practice case; the child's own cards **checked**, with any fixes. |
| **7** | **When should a person decide?** | A picture AI taught only Circle and Triangle **must say Circle or Triangle** for any drawing, even a square. It has no "neither". **A person decides**: if we never taught this kind, **ask a person**. Only a guess **a person has checked** may make something happen. | A clear circle and a clear square (never taught). "Did we teach this kind?" The live picture AI still names the square Circle or Triangle; show its real answer. **G2 adds** a scribble and a second question, "Can we tell what was drawn?" Then BlockLab: a **program that is already made**; the child adds **one** block, "a person checked the guess", and sees the lamp stay off until a person checks. | **G1:** ask "Did we teach this kind?", choose *use it* or *ask a person*, and see that an unchecked guess lights nothing. **G2:** sort taught, untaught and unclear drawings, and explain why the square still got a taught name. | The teacher asks the question for the first drawing; the child asks it for the rest. | "It named it, so that's what it is." | The **ask-a-person rule** and an honest **limit case** (the square). ⚠ *Build needed: the lamp action and the "a person checked the guess" block do not exist yet.* |
| **8** | **Which cases confuse it?** | A **Tricky List** entry is a real case in 4 parts: **drawing → it said → we checked → possible reason**. There are **three different reasons**, each with its own fix: *this card has the wrong name* (rename it) · *we had no card drawn this way* (add a card like it) · *we never taught this name* (a person decides). *Not sure yet* is allowed. A hard try that fit can go on the list too. | One real saved case shown as a 4-part picture strip, **already filled in** from the record except the reason. The reason is chosen only after looking at the card it used. The three reasons are taught one at a time, with the L6, L4 and L7 cases as examples. The child picks 2–3 of their own cases. **G2 extension:** a very tiny drawing may have lost detail, so don't automatically blame a missing card. | **G1:** point to a reason for one case (or say *not sure yet*); the teacher writes the sentence. **G2:** compare two causes and defend one entry. | The child **chooses the cases and the reasons**. | "The list is just my mistakes, like a score." | The child's own **Tricky List**. ⚠ *Build needed: a Tricky List entry can't store a reason or a "hard try that fit" yet; it also needs the cross-device carry from L3.* |
| **9** | **Can our list predict a visitor's drawing?** | **Other people draw differently.** Use your own list to **predict** which visitor drawing will be hard, test it, then **update the list**. One test proves only that picture on that version. | Read a list entry: "upside-down triangles were hard". A visitor's **sideways** triangle (a prepared classmate drawing) arrives: "Will this be hard too?" Predict from the list, run it, compare. It fools even a picture AI that learned upside-down triangles, so the list's reason **widens to "turned triangles"**. Update the list either way. **G2 extension:** one new challenge not on the list, a very tiny circle (only once it has been tested on the picture AI). | **G1:** point to a drawing the list says will be hard, then update one list picture after the run. **G2:** say whether the list's reason still fits. | The child **predicts from their own list**, with no hint. | "Everyone draws like me." | A **starred, real visitor case**. |
| **10** | **The Doodle Expo: can I show and explain my picture AI?** (portfolio project) | Putting it all together: a claim about my picture AI needs **examples, a new test, a person's check, and a limit**. The child explains how it works, shows it live on a visitor's drawing, backs one claim with evidence, and names something it still can't do or a next test. | The class rehearses with real cards: "I drew these pictures and named them. It compares a new drawing with them and says one of its names. A person checks." Then a worked prepared mini-exhibit, pointing to the part behind each claim. Then the child builds their own and runs a new visitor drawing in front of the class. | **G1:** point, choose pictures, and finish the two sentences aloud. **G2:** explain one result and a next test with less help. *Sentences:* "On this picture it said __ and we checked __." · "A picture it still needs help with is __" or "It fit every picture I tried, so next I'd try __." | **Sentence frames only**; the child chooses what to show. | "Expo means everything is solved." | **The portfolio project** (below). Next module: the story machine works on instructions, a different kind of input. ⚠ *Build needed: the portfolio (see below).* |

## The portfolio project (Lesson 10)

A saved project the child owns and can reopen after the lesson. It is made from their real work,
never from a template. **Every result shows the exact version of the picture AI it came from.**

| Part | Comes from | What it shows |
|---|---|---|
| My teaching cards | L2, plus cards added in L5 and name fixes from L6 | "I drew these and named them." |
| How my picture AI guesses | L10 rehearsal (the L1 idea, applied to the child's own picture AI) | The child's sentence, as a chosen sentence frame or written down by the teacher. **No voice recording.** |
| A live test on a visitor's drawing | L10, run on the version shown | What it said, what the person checked, and the version. |
| My Tricky List | L8, updated in L9 | 2–3 real entries: what it said, what we checked, the reason. |
| The starred visitor case | L9 | A real visitor drawing, labelled "a classmate" or "a visitor", never by a name. |
| Before and after (only if real) | L5 | The same drawing on two versions. Never invented. |
| My two sentences | L10 | One result with evidence, and one limit or next test. |

The teacher can open it **read-only**.

## Build needed (named so no lesson pretends these work)

| What | Needed by | Today |
|---|---|---|
| The child's own picture AI loads on any device, with a named recovery route | L3–L10 | Same browser only; a new device silently falls back to the prepared AI |
| A Tricky List entry stores a reason and "hard try that fit" | L8–L10 | Status is only tricky / fixed / outside (`client/src/lib/doodle/schema.ts:101`); no reason field |
| The lamp action and the "a person checked the guess" block | L7 | Not in the action list (`schema.ts:15`); no such block |
| The portfolio: save, reopen, teacher read-only view, version on every result | L10 | Does not exist. Built inside this module; it writes children's work to the database, so it is release class C |
| L5's three-picture before and after locked in a test | L5 | True by G6-8's engine run (10 Nov); `fixKinds.test.ts` uses 2 cards and checks circles only |
| L6's wobbly-but-right card, L7's square and scribble, and L9's tiny circle | L6, L7, L9 | Not authored or not yet run on the picture AI; no slide may state their result until run |

**Next:** design the data contract (versions, where each case came from, Tricky List reasons). The
carry, the Tricky List and the portfolio all depend on it.

## The five skills the child uses again before the Expo

1. **Example quality** (L2, L6): picture and name agree.
2. **Fair testing** (L3, L9): a new drawing, not a teaching card.
3. **Finding the cause** (L4, L6, L7, L8): which of the three reasons.
4. **Fair comparison** (L5, L9): the same drawing before and after.
5. **A person checks** (L1, L3, L7, L10): it can only guess.

Each lesson takes away some help (see the "Help we take away" column), so later lessons do not
repeat the same buttons.

## How the picture AI really works (checked in code, 10 Nov 2026)

Every lesson must agree with these facts.

- **It uses the one closest card.** The engine's default is 5 cards (`client/src/lib/trainer/engine.ts:167`), but all 43 Doodle board settings use `"k": 1`, `TrainerStage.tsx:398` defaults to 1, and the bench calls `classify(…, 1)` (`DoodleBench.tsx:411`). **Every new board must use k = 1**; with 5, "the card it used explains the name" and "a teaching card finds itself" can both be false.
- **The box:** it crops to the ink and stretches the drawing to fill the box (`engine.ts:100-128`). It does **not** turn drawings.
- **It always answers** with one of its taught names (`engine.ts:182-183`). It has no "neither".
- **Testing does not teach.** A guess records a check and adds no card (`DoodleBench.tsx:411-416`); only Teach changes it.
- **A teaching card tested again finds itself.**
- **Close calls:**
  - Cards can be almost equally close (L1: 0.916 vs 0.909), so never ask for the exact card.
  - Some in-between drawings sit almost exactly between the two **names** (`l1n-namer-between`: Circle card 0.703 vs Triangle card 0.686), so never use one as a predict-the-name item.
- **A very tiny drawing can flip.** It is used only as a Grade 2 extension in L8 and L9.
