# Blind review rubric — draft for calibration

Status: prepared, not frozen; educator not yet nominated. Applies to the pilot's generated lessons, not its synthetic code controls. Do not show reviewer arm labels until all ratings are frozen.

## Acceptance

Accept only when all required structural and browser checks pass, no critical defect remains, and every quality dimension is rated at least 2. Record initial acceptance separately from acceptance after model repair and after human correction. A generated answer key is not an independent correctness source.

Critical defects: incorrect concept explanation or answer key; incorrect success/assessment feedback; required activity cannot be completed; target concept can be bypassed contrary to the brief; unsafe or developmentally inappropriate required content; missing required interaction that prevents teaching. Report defects in raw outputs even when later corrected.

## Quality dimensions

Score each 0–3 with a cited step and concrete reason. Common anchors: 0 = unusable or wrong; 1 = substantial correction required; 2 = usable with minor refinements; 3 = clear, coherent, ready for teacher use. A high story score cannot offset incorrect teaching.

| Dimension | Reviewer examines |
| --- | --- |
| Concept clarity | Explanation is accurate and the puzzle requires the intended reasoning |
| Progression | Guided work prepares for independent work; debug task tests a meaningful misconception |
| Age fit | Instructions are readable, concrete, and short enough for ages 6–8 with facilitation |
| Story coherence | Actions have an understandable purpose without obscuring the learning objective |
| Teacher usability | Hints and keys are actionable, correct, and consistent with actual behavior |
| Transfer checks | Questions test application to a new example rather than story recall or obvious cues |

## Review procedure

1. Inspect/play the anonymized artifact and record initial judgment before editing.
2. Record each defect, severity, affected step, evidence, and proposed correction.
3. Time active correction separately from reading/playback and waiting; stop correction at 20 minutes.
4. Rejected unfinished outputs have correction time ≥20 minutes, not an exact observed completion time.
5. Rate the original and corrected artifact separately. If a required check cannot be performed, label it unverified and withhold acceptance.

For secondary review, choose one output per concept per arm (nine outputs), selected from the two relevant briefs and repetitions by a recorded random seed, plus every disputed critical finding. The primary reviewer completes all 36. Resolve disagreements with reasons before revealing arm identities. If only one educator is available, report that limitation and do not claim the secondary-review gate passed.

## Review sheet columns

`anonymous_id, brief_id, reviewer_id, initial_accept, final_model_accept, after_human_accept, critical_defects, clarity, progression, age_fit, story, teacher_usability, transfer, assessment_minutes, correction_minutes, correction_censored, defect_evidence, correction_summary, disagreement_resolution`

Keep the anonymous-ID-to-arm mapping in a separate evaluator-owned file. AI review may flag issues but cannot populate human-time measurements or stand in for educator approval.
