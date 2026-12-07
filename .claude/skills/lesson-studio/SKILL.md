---
name: lesson-studio
description: Plan the learning of a Curriculum V2 module (AI02, PY01 and the rest) as teaching decks for Suneet's review, with the lesson-studio MCP tools. Use for "write the learning deck for AI02-N01", "module plan", "learning pass", "deck", "plan the lesson", "Teach the Machine V2", and to pick up Suneet's review of a studio PR. Not for building lesson JSON, art, or production code.
---

# Lesson Studio

The Studio is the deck stage of the design order (`docs/LESSON-RULES.md`): before any lesson is built, its learning is
planned as a teaching deck, and Suneet approves it. The `lesson-studio` MCP server (from `.mcp.json`) holds the tools.

0. **One branch per lesson:** a lesson's session starts on its own branch, `agent/studio-<module>-nNN` (e.g.
   `agent/studio-ai02-n03`); module-plan work starts on `agent/studio-<module>-module`. A cloud session may only push
   the branch it started on, so never start on `agent/studio-mcp` (the review base). People starting a lesson read
   `docs/studio/START-HERE-LESSONS.md`.
1. **Call `studio_start_here` with the module first**, every session. It brings in the latest approved work (Suneet's
   finished lessons are the standard: read them before writing), syncs his approvals from GitHub and says where each
   lesson stands. A module opens for lessons when Suneet approves its learning plan (G1); lesson tools refuse before.
2. **Read `studio_get_rules` `deck-brief` whole** before the first slide of the session. It is the contract for how a
   deck is made, and it says which decisions are already Suneet's.
3. Follow the brief's process. The tools do the bookkeeping: they refuse a slide that breaks the format, a probe
   answer you did not run, and a publish without a passing critique.
4. **Suneet is the reviewer and the only one who merges.** The pilot lesson (N01) goes to him pass by pass. Every
   other lesson moves through its passes on checks and the critic (`studio_advance`), then goes to him once, finished:
   `studio_publish_for_review` at the last pass opens a PR to `agent/studio-mcp`; give him the link and stop. Never merge, never push `claude/relaxed-galileo-vspgn` or `main`.

If the tools are missing (no `studio_*` tools in this session), the session was opened as a thread inside a Claude
project, which starts without `.mcp.json` servers. Open a plain Claude Code session on this repo instead.

The work is only safe on GitHub: `studio_save_work` (commit and push the work branch, no PR) before you stop.
