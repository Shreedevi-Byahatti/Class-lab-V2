# Bug tracker

Living triage of user-reported bugs (from the in-app "Report a bug" flow → `bug_reports` table). Source of truth is `reported-bugs.csv`.

## Update rule
Every time a bug is fixed, update its row in `reported-bugs.csv` **in the same PR as the fix**:
- `status` → `Fixed`
- `fix_ref` → the PR number / commit that fixed it

New reports get appended. Don't delete rows — set `status` (`Won't-fix`, `Invalid`, etc.) so the history is preserved.

## Columns
| column | meaning |
|---|---|
| `id_short` | first 8 chars of the bug_reports UUID |
| `reported` | report date |
| `lesson` / `step` | project id + task id |
| `reporter_category` | the category the reporter picked (advisory) |
| `verdict` | our triage: `Bug` (code/tech/forcing) · `Content` (copy/quiz/image) · `UX` (flow/nav) · `Feature-request` · `Invalid` |
| `priority` | `P0` (breaks a live class) · `P1` (forcing/data) · `P2` (real defect, not blocking) · `P3` (polish) · `—` (n/a) |
| `status` | `Open` · `In-PR` · `Fixed` · `Verify` (needs a code check) · `Needs-info` · `Won't-fix` |
| `title` | one-line summary |
| `note` | root-cause / triage note |
| `fix_ref` | PR/commit that resolved it |

## Scope decision (this pass)
Triage all; then **fix `Bug` + `Content` items by priority**. `Feature-request` and `Invalid` are logged only, not actioned.
