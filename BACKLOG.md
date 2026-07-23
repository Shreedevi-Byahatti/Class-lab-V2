# Backlog

Deferred work — things intentionally postponed, with enough context to pick up later.

## Clickable project chips in concept bodies

The Markdown renderer (`client/src/lib/markdown.tsx`) recognizes `## In <Project>`
headings (currently just "## In Robo") and renders them as a presentational chip
(icon + "In" + project title). The data already includes the project id —
`PROJECT_CHIPS[key].id` — so wrapping the chip in a `<Link to={"/projects/" + id}>`
makes it deep-link to the project workspace. Two-line change; left as a follow-up
because today concept bodies are read in a side drawer that would need to know
to close on navigate.

## Project sharing

Project sharing is not built yet. The Share flow and its API route were
disabled earlier (the `/api/applab` route returns 404; the Share UI is
removed). When sharing is built, revisit the spots that were softened so
they don't promise a feature that doesn't exist:

- **Step 12 "shipping" concept slide** (`robo-big-day-out-v2.json` task `wrap`,
  and `ConceptBeats.tsx` `ShipLifeScene`). "Shipping" was reframed around
  *finishing/saving* because we can't yet let kids share. When sharing lands,
  restore the "share it with the world" dimension:
  - `ShipLifeScene` third card: `🏁 finished it` → `🌍 share it`.
  - Beat `ship-life` caption: "You **finished** it — that's shipping!" →
    "Finish + share = **shipping**!"
  - Beat `ship-life` say: re-add "Now you can share it!".
  - Task `wrap` theory body: the "shipping = building all the way to DONE"
    line can go back to "…and letting it exist in the world."

## Pizza ambient rail — story party renders OUTSIDE the shop + face-up served pizza (P2)

Two presentational defects in the Fraction Pizzeria (`pizza-fractions`, shipped PR #37) ambient
pizzeria rail (`PizzaStage` → `AmbientScene` → `SceneAgents`). Caught by Suneet on a live playthrough
(Step 8 "the-big-order" screenshot). The rail's focus/cast/customer are **derived in code**
(`SproutSidebar.tsx`), not the lesson JSON — every step's `stageConfig` rail-* field is empty — which
is why this isn't visible in `pizza-fractions.json`.

**Bug 1 — the story customers stand outside on the doorstep, facing the screen (should be inside).**
For `the-big-order`: `railCastFor` matches `id.includes("big-order")` ⇒ cast `"party"`
(`SproutSidebar.tsx:49`); `railFocusFor` ⇒ `"wide"` because a *teach* step is not `isOrderStep`
(`SproutSidebar.tsx:30`), so the exterior `building.png` is shown (not the interior cutaway);
`railCustomerFor` ⇒ `"cust-birthday"` (`SproutSidebar.tsx:64`). `makeAgents("party", …)` pushes
`counterCustomer(custSheet)` (`pizzaScene.tsx:307`), which sits on `floor:"storefront"`, `x:48`,
`dir:"down"` (`pizzaScene.tsx:286`). In the wide view `FLOORS_EXT.storefront = 0.9` — *"ground level in
front of the shop"* (`pizzaScene.tsx:156`) → feet at 10% from the bottom, on the pavement below the
arched entrance = **outside**. Matches the screenshot (3 birthday kids, centered, on the doorstep,
facing forward). Not the dead "filling window" (seated-diner layer is disabled, `pizzaScene.tsx:562`
`seated = 0`). Trigger set: any step whose derived cast bears a `counterCustomer`
(`order`/`rush`/`party`/`showdown`) AND whose focus stays `"wide"`.

**Bug 2 — the solved-order pizza is face-up (top-down) in a side-elevation scene.** On win
(`isCustomer && reaction === "cheer"`) the customer holds a `PizzaBit baked` (`pizzaScene.tsx:683-685`);
`PizzaBit` is by definition *"A FACE-UP pizza … Top-down so the child sees the pizza's FACE"*
(`pizzaScene.tsx:401-404`) → a flat disc floating beside the side-view family ("I can see the face of
the pizza, not side elevation"). Secondary, lower-priority instance: `building.png` has a large round
top-down pizza emblem on the facade (likely intentional shop signage — flag, probably keep).

**Fix (Blast A — presentational, one stage component; ~15-25 lines):**
1. Bug 1: place `counterCustomer` INSIDE the entrance in the wide view — give it an interior floor line
   calibrated to `building.png`'s arched doorway (a new `FLOORS_EXT` key ~0.72, or reuse the interior
   counter height) when `focus === "wide"`, instead of `storefront` 0.9. Alternative: derive
   `focus:"order"` for party/big-order steps so the party sits at the interior counter of the cutaway.
2. Bug 2: swap the held `PizzaBit baked` (`pizzaScene.tsx:683-685`) for a side-view
   `PizzaStack n={1} baked` — the primitive already used correctly for the chef's carried pizza and the
   oven (`pizzaScene.tsx:433-435, :673, :704, :710`). Leave Nonna's tossed dough (`:678-679`) — face-on
   reads fine for a mid-air toss.
3. Verify with the local rail preview harness + headless screenshots of `the-big-order` and a solved
   order step BEFORE shipping (visual bug — must be seen, not asserted).

## localStorage quota crash — unbounded `whiteboardSnapshots` (P1)

A heavy account can freeze the ENTIRE app (all navigation dead, login click
does nothing, logout loop). Root cause: `union()` in `client/src/store.ts:1254`
dedups with `Array.from(new Set([...a, ...b]))`, which for `whiteboardSnapshots`
(objects `{url, ts, taskId}`) compares by **reference**, not value. Every
local⟷server sync re-appends the whole array, so one snapshot duplicates
without bound until `class-lab-v1` blows past the ~5 MB localStorage quota →
`QuotaExceededError` on every `setItem` → every state-writing click handler
throws → UI frozen. The server also 413s the oversized payload
(`/api/state/:id`). Diagnosed 2026-07-16 on Suneet's own test account (the
`whiteboardSnapshots` array held the same snapshot URL hundreds of times);
NOT caused by the L6/L7 releases (blame on those lines: Paul, 2026-05-24 /
06-06). Immediate per-tab relief = dedup `class-lab-v1` in the console or
Clear site data.

**Fix (Blast B — store logic on a live persist path, wants a test + the gate):**
1. Dedup `union` **by value** for object arrays (key on `ts|url`), not by `Set`
   reference — or special-case `whiteboardSnapshots` in the merge at
   `store.ts:1346`.
2. **Cap** `whiteboardSnapshots` to the last ~20 per project (append at
   `store.ts:1097`).
3. **Guard the persist `setItem` in try/catch** so a quota overflow drops the
   oldest snapshots and keeps going instead of crashing the whole app — this is
   the bit that turns "one big array" into "entire product frozen"; fixing it
   makes the app resilient to this whole class of bug.
