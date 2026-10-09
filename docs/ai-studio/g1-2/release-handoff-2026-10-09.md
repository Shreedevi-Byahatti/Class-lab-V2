# Grade 1–2 Lessons 1–9: release handoff

Implementation commit: `a17165d7` on `agent/ttm-redesign`.
Source worktree: `/Users/suneetjagdev/class-lab/.claude/worktrees/blip-l6-l9`.

This note supersedes earlier statements that the completed implementation is uncommitted. It is a local save point, not a production deployment. Lesson 10 is excluded.

## Verified locally

- All nine lessons traversed sequentially at 1024×768, 1366×768 and 1180×820; 4,437 assertions passed.
- Visual and teaching review completed; responsive story framing inspected at six widths.
- Four final product/content findings corrected: stale sidebar completion, lost recap judgments, overbroad L3 quiz question, and unsupported L9 improvement wording.
- Final targeted regression: 19 checks. Additional input, fallback, empty-result and replay checks passed.
- Typecheck/build passed; 63 project schemas valid; 186 client tests passed.
- Temporary bottom-right rewards are intended behavior.

Full report, checklist, logs, screenshots and isolated test fixtures:
`/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/final-audit/`

The portable release instructions are at:
`/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/production-handoff/CLAUDE-PRODUCTION-HANDOFF.txt`

## Release work remains

Compare the entire branch with the current production branch, not only this implementation commit: earlier commits contain required module code and art. Preserve unrelated work. Follow `CLAUDE.md` and `.claude/skills/release-verification/SKILL.md`; production is currently `claude/relaxed-galileo-vspgn`, not `main`. Prepare the integration, checks, deployed preview and PR before requesting the human merge. Only Suneet merges under the current repository rules.

Retest the integrated release tree and actual deployed preview, including shared-component regressions and asset availability. Physical iPad Safari, classroom timing/engagement and production authentication/persistence were not certified by the local audit. Do not equate local success with shipped verification.
