# Harness² pilot work area

- [Plan](plan.md) and [execution checklist](todo.md)
- [Capability audit and limitation](capability-map.md)
- [Development briefs](development-briefs.json) — draft, not frozen lessons
- [Blind review rubric](review-rubric.md) — educator calibration pending
- [Run manifest](run-manifest.json) — US$5 interpreted model cap, US$0 spent
- [Retained browser report](evidence/2026-11-02-controls-v2/report.json) — corrected unreachable fixture; 17 cases, 16 passing and one reproduced semantic bypass; probe exits 1

## Run the offline control probe

From the repository root on this Mac, with installed workspace dependencies and Google Chrome:

```sh
node tasks/harness2-pilot/probe.mjs
```

The runner starts its own loopback-only Vite server with no loaded app env files, dummy connection settings, no API proxy, and fresh browser contexts. It never starts `pnpm dev`. Network and environment-route guards are checked before cases run. Temporary report/screenshot paths are printed at the end; server and browser are closed afterward. The current script uses the installed macOS Chrome path explicitly.

The fixture loads serialized Blockly programs through its test controls and clicks the real Play button. It observes the actual store completion state and expected app feedback. It does not replace worker, stage, or completion rules with mocks.

**Expected current limitation:** the loose-budget `zero-loop` negative control completes when it should not. The probe deliberately exits nonzero for this finding. Do not turn it into a passing lesson outcome. Tight-budget controls check whether authored restrictions reject that specific bypass without rejecting valid alternatives; this is not a proof against every bypass.

This loopback component harness is not a security boundary for arbitrary generated scripts and does not protect held-out material stored in the repository. Keep that material outside its served filesystem; give future authoring processes only their assigned public inputs.

## Verification commands

```sh
client/node_modules/.bin/tsc -p tasks/harness2-pilot/tsconfig.json --noEmit
node --check tasks/harness2-pilot/probe.mjs
api/node_modules/.bin/tsx tasks/harness2-pilot/static-controls.ts
pnpm typecheck
pnpm build
pnpm validate:lessons
```

The custom TypeScript configuration includes the fixture, which is outside the normal client typecheck include. Browser runtime checks remain separate from static checks. No production lessons or application source have been changed by this pilot setup.
