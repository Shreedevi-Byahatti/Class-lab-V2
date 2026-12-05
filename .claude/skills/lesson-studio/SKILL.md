---
name: lesson-studio
description: Plan the learning of a Curriculum V2 module (AI02, PY01 and the rest) as teaching decks for Suneet's review, with the lesson-studio MCP tools. Use for "write the learning deck for AI02-N01", "module plan", "learning pass", "deck", "plan the lesson", "Teach the Machine V2", and to pick up Suneet's review of a studio PR. Not for building lesson JSON, art, or production code.
---

# Lesson Studio

The Studio is the deck stage of the design order (`docs/LESSON-RULES.md`): before any lesson is built, its learning is
planned as a teaching deck, and Suneet approves it. The `lesson-studio` MCP server (from `.mcp.json`) holds the tools.

0. **The session's branch is the module's work branch:** `agent/studio-<module>`, e.g. `agent/studio-ai02`. A cloud
   session may only push the branch it started on, so start it there, never on `agent/studio-mcp` (the review base).
1. **Call `studio_start_here` with the module first**, every session. A module is designed before its lessons:
   G1 learning plan, G2 story and portfolio project, G3 stress test, each approved by Suneet's merge
   (`studio_get_rules module-brief`). Lesson tools refuse until the module is open. It syncs Suneet's approvals from GitHub and says
   where each lesson stands.
2. **Read `studio_get_rules` `deck-brief` whole** before the first slide of the session. It is the contract for how a
   deck is made, and it says which decisions are already Suneet's.
3. Follow the brief's process. The tools do the bookkeeping: they refuse a slide that breaks the format, a probe
   answer you did not run, and a publish without a passing critique.
4. **Suneet is the reviewer and the only one who merges.** `studio_publish_for_review` opens a PR to
   `agent/studio-mcp`; give him the link and stop. Never merge, never push `claude/relaxed-galileo-vspgn` or `main`.

If the tools are missing (no `studio_*` tools in this session), the session was opened as a thread inside a Claude
project, which starts without `.mcp.json` servers. Open a plain Claude Code session on this repo instead.

The work is only safe on GitHub: `studio_save_work` (commit and push the work branch, no PR) before you stop.
