# ADR 001 · What "their product" is in Module 8

**Status:** accepted, 2026-09-23 · **Decides:** the surface Module 8's AI
feature lives in, and therefore what the module can ship.

## Context

`module-8-lessons.md` and `DESIGN.md` both say the module "puts the AI feature
into the web app with accounts and saved data they shipped in module 6", and
call that continuity "the thing that makes this module work". It is also the
band's headline seller.

Two facts make that unbuildable as written:

1. **That app does not exist on ClassLab.** Module 6 is a curriculum class
   (54-65), not a ClassLab project. Nothing in `client/src/data/projects/`
   carries a child's own deployed app forward, and the platform has no place
   to keep one.
2. **The web runtime cannot call a model.** The `classlab.ai` bridge built for
   module 7 lives only in the Pyodide path (`client/src/lib/agent/runtime.ts`,
   `pythonShim.ts`). The one `runtime: "web"` lesson on the platform
   (`planner-blocks`) has no model access — measured, not assumed.

## Options

- **A · A Python app the child builds in the module.** Module 7's proven
  architecture: codeLab, cassettes, forcing pairs, a PDF artifact. Buildable
  and gateable today.
- **B · Build an AI bridge for the web runtime first.** True to the written
  plan, and a C-class platform change (AI + a new surface) needing the
  release-verification protocol and the still-unwritten E10 child-safety case
  BEFORE lesson 1 exists.
- **C · Split the module across both runtimes.** Rejected on sight: the
  child's app and their eval suite would live in different worlds and could
  not test each other, which breaks the module's whole spine.

## Decision

**A.** The child's product is a small Python app they build in L1-L2, and the
eval suite tests *their* feature.

## Consequences

- The module's headline outcome — **"a test that proves it behaves"** — is
  delivered in full. That is the half the curriculum sells and the half that
  survives intact.
- What is lost is the web UI with real users. The five interaction states of
  L2 become states the child's code handles, not CSS.
- **This is a real scope reduction against the written plan and is recorded as
  one**, not absorbed silently. The web-runtime AI bridge remains available as
  a later platform project that would let the UI be retrofitted.
- Suneet chose A over B and C on 2026-09-23 with these trade-offs stated.
