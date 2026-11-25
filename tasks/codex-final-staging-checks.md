# Final staging checks — 2026-09-15

Candidate `18e9b812`, reported staging merge `f22e120d`. This closes the remaining validation of the bounded reliability + lesson-fix package. It does not mark the whole teacher-feedback report implemented, approve an unreviewed production diff, or claim anything has shipped.

## Accepted-C leg: PASS

After reopening the in-app browser, Files still marked C **chosen**. Its preview URL ended `1789448310769-196a619e-hero.png`; step 3's remix screenshot showed the red-coat/green-boots C selected, with A and B unchecked.

Recovered the prior Python-produced `identity-check.png` from its observed Files download URL (`?v=1789448363587`). Decoded RGB pixel hashes of the stored C and that saved output were equal:

```text
source C (1024, 1024) 74bbae5d9249c73d7e416bdf56702c3ebe5f9fb9a466cc506f6465038d229507
saved Python output (1024, 1024) 74bbae5d9249c73d7e416bdf56702c3ebe5f9fb9a466cc506f6465038d229507
```

The final fresh browser run after reload also produced C's same hash, below. Together with the previous A-preservation tests in `codex-identity-fix-validation.md`, this closes the previously unobserved accept-C leg.

## Failure, retry, change words, sample: PASS within tested boundary

Used step 3's actual teacher generation wizard with a final prompt longer than the server's 2,000-character limit. This exercises a real deployed validation rejection, not a mocked browser state or deliberately exhausted provider budget.

- Failure card appeared with **Try again**, **Change the words**, **Use the sample picture**, and **Dismiss**.
- **Try again** repeated the rejected request and returned to a usable failure card. It remained present over an observed 10-second wait.
- **Change the words** opened the wizard; cancelling it left the failure card intact.
- The previous prompt was retained in the final Review textarea (observed length 2309). The intermediate Idea field was empty; final Review is the preserved submitted prompt. Do not claim every wizard field retained its value.
- **Use the sample picture** removed the failed state, added `strip.png`, and advanced to coding. The sample remained in Files after reload, including in the separately opened Chrome sandbox.
- Repeated a validation failure, reopened **Change the words**, replaced the final Review prompt with a valid short four-panel request, and submitted. Real generation succeeded and displayed **New strip.png**, **Use this one**, and **Keep mine**. The already-chosen sample was protected from automatic replacement.
- Clicked **Keep mine**, reloaded, and completed the Python readback of the sample. The generated candidate was not silently substituted.

Final in-app browser console:

```text
11:21:28 ▶️ Running…
11:21:30 FINAL READBACK hero.png (1024, 1024) 74bbae5d9249c73d7e416bdf56702c3ebe5f9fb9a466cc506f6465038d229507
11:21:30 FINAL READBACK strip.png (1024, 1024) e0f7261f978db66f6eef43c83c17e3327d0a14ef201aef42a51f2a3bc3181886
hero size; opened strip.png
✓ Task complete: Run your first code, then edit it ▶️✏️
```

Independent local decoding of `client/public/demo/comic/strip.png`:

```text
BUNDLED SAMPLE (1024, 1024) e0f7261f978db66f6eef43c83c17e3327d0a14ef201aef42a51f2a3bc3181886
```

Thus both the accepted generated hero and sample input reached Python after reload with the expected pixels. The diagnostic program prints the step's required words; this result is evidence about file identity and decode, not an assessment of a learner's independent solution.

## Release and limits

Fresh deployed release check: **RELEASE OK (10/10)**, including `/api/tools/image` unauthenticated -> 401. Earlier typecheck/build, ESM import, 25 handler, 16 art and output-freshness results for the unchanged candidate remain recorded in `codex-identity-fix-validation.md`.

Observed limits, not silently closed:

- Overlength-prompt failure text exposes truncated Zod JSON. Recovery works, but error copy needs a plain-language follow-up.
- Earlier Runs stayed on Running in both browsers; Pillow had loaded and no error was captured. A fresh final in-app run completed in two seconds. Cause is not established; do not attribute it to identity, declare it fixed, or generalize the two-second run to classroom-device performance.
- The tool's automatic permission review timed out once on a read-only snapshot; the permitted single retry succeeded. This was not a rejected action or an application failure.
- This validates a real synchronous server rejection, repeated retry, corrected-request success, and sample fallback. It does not simulate every provider/network/late-response failure or close async correlation and spend-accounting work.
- The full report's pending curriculum/milestones/explanations/accessibility items, misleading AI consistency copy, pale-art contrast, PDF inline-viewer cause, representative-device timing, and size-limit questions remain separate from this package.

No application code changes, pushes, merges, or deployments were made. This validation pass is complete; proceed to the production PR/review decision for the bounded package, preserving the outstanding report work as a separately scoped plan.
