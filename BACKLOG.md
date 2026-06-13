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
