# Module 8: what Suneet must do (2026-10-15)

Already approved, no need to approve again:
- **D9:** the class teacher reviews submitted checks on the room page, with a
  non-scoring "looks right / let's talk" mark, no AI grading, and the agreed
  retention and deletion rules;
- **8.2 text spend:** up to $1 total, once the key and the enforced $5 limit
  are verified.

## A. NOW (these unblock the 8.2 staging run)

### 1. Create the dedicated OpenAI staging project, its $5 hard limit and its key

Official instructions:
- [Managing projects](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform)
- [Spend limits](https://developers.openai.com/api/docs/guides/spend-limits)
- [Where to find an API key](https://help.openai.com/en/articles/4936850-where-do-i-find-my-openai-api-key)

Only an organization owner can create a project.

1. Go to platform.openai.com and sign in to the organization that pays.
2. **Create the project.** Hover over the project name at the top left, click
   **Create project**, name it `classlab-buddy-staging`, then click **Create**.
3. **Set the hard limit.** With that project selected, open **Project
   settings → Limits**. Under **Spend**, click **Edit spend limit**, set the
   monthly spend limit to **5**, turn on **Enforce a hard limit**, then click
   **Save**.
4. **Confirm the result.** The Limits page for `classlab-buddy-staging` shows
   a $5.00 monthly limit with "Enforce a hard limit" ON, not just an alert.
   OpenAI says enforcement can lag slightly, which is why our own $1 stop sits
   in front of it.
5. **Create the key.** Open **Project settings → API Keys** and click **+
   Create new secret key**.
   - Name: `buddy-staging`.
   - Permissions: **Restricted**, if it lets you allow only the endpoints the
     buddy uses: Responses and Moderations (write), and Models (read). If you
     can't tell which endpoints to allow, choose **All**; the $5 hard limit
     still caps spend.
   - Set an **expiry** (OpenAI recommends one), for example 90 days.
   - The full key is shown only once. Copy it straight into the file in the
     next step.
6. **Put the key in the file.** Open `/Users/suneetjagdev/class-lab/.env.staging`
   in an editor and add one line, `BUDDY_OPENAI_API_KEY=<the key>`, with no
   quotes and no spaces. Save it.
   - The file is git-ignored (`.gitignore:24`).
   - Never paste the key into chat, Slack or a commit.
7. **Tell me in chat:** "Project `classlab-buddy-staging` created, $5 hard
   limit ON, key added." Nothing else is needed.

**How I verify, without ever showing the key:**
- `grep -c '^BUDDY_OPENAI_API_KEY=sk-' .env.staging` prints only a count (1).
- `scripts/buddy-live.mts plan` compares a hash of the key with a hash of the
  production key and prints only "present, not the production key" (or
  refuses).
- A free `GET /v1/models` call confirms the key works, without printing it.
- I cannot see your hard-limit setting: no API reads it back, so I rely on
  your message.

### 2. Sign off the five sentences L1's recordings use

L1's six recordings (R1, R2, R3, R3a-c) are built from **plants@p1 S1-S5**:
- S1: A plant's roots hold it firmly in the soil.
- S2: Roots take in water and minerals from the soil.
- S3: Tiny root hairs give the roots more surface to take in water.
- S4: The stem holds the plant up and carries water from the roots to the leaves.
- S5: Water moves up the stem through thin tubes called xylem.

Reply "S1-S5 OK", or send the changes. Until then I run only the model
comparison and the evals (they record nothing). Capture waits for this.

If S1-S5 change later, R1-R3c are recaptured (at most about $0.02). Nothing
is ever edited in place.

## B. BEFORE LEARNER RELEASE (none of these block developer previews)

### 3. Teacher review of all three packets

- **The sheet:** `docs/ai-studio/hatch-m8/packet-review-sheet.md` (generated
  from the server's own packets).
- **Who reviews:** a Grade 3-5 science teacher who will teach Module 8, or the
  curriculum lead.
- **What they check:**
  - the 45 sentences: is each true at this level, readable alone, and safe?
  - the 5 planted practice lines. Three are WRONG on purpose. Two are TRUE but
    not in our notes; children must call those "our notes don't say", never
    "false".
- **How changes are recorded:**
  1. The reviewer marks OK or writes the change in each row, and adds their
     name, date and school.
  2. You send me the marked sheet, or the changes in chat.
  3. I record them as a new packet version (`p2`) in `api/_buddy/content.ts`,
     never editing `p1` in place. I set the status to `teacher-reviewed` with
     the reviewer and date, then regenerate the sheet and the recording
     manifest.
- **What a change forces us to redo:**

  | Packet changed | Recordings to recapture |
  |---|---|
  | Parts of a plant | L1 R1-R3c, L2 R4-R6c, L3 R7-R7c (its practice copy), L4 R8-R10 (and R11, which quotes R8) |
  | Light and shadows | L5 R12-R15b |
  | The water cycle | L6 R16-R16c, L7 R17-R17c, L8 R18a (and R18, which shows it) |

  So L2-L8 are captured **only after** this review (your rule).

### 4. D8: freeze the lesson ids

**Recommendation:** freeze the ids the plan and the built lessons already use:
- `voice-l1-hatchs-voice`
- `voice-l2-say-what`
- `voice-l3-context`
- `voice-l4-check`
- `voice-l5-sounds-right`
- `voice-l6-rules`
- `voice-l7-break-repair`
- `voice-l8-learner`

Every step id inside them is frozen with them.

**Consequence of changing one after publication (ADR-001):** the id is
machinery.
- It is the key for each student's progress row (`student_progress.project_id`,
  `completed_task_ids`), for class unlocks (`unlocked_projects`), for paid
  lesson credits, and for saved quiz answers and board picks (`<id>::<step>`
  on the device).
- Renaming it orphans every child's progress and every class assignment.
- M7 is the precedent: the `blip-*` ids stayed frozen even after the bot was
  renamed Hatch.

**Reply with:** "D8: freeze as listed", or the ids you want.

### 5. Art budget: $2.50 left of the approved $4.00

**Spent so far:** $1.50 on 10 paintings. L1 used 4 plus 1 repaint, and L2
used 4 plus 1 repaint.

**L3-L8 needs 24 story images** (3 story slides plus 1 recap painting per
lesson). Each is about $0.15. No story image is cut.

| Lesson | Slide 1 | Slide 2 | Slide 3 (the question) | Recap |
|---|---|---|---|---|
| L3 Give It Context | A classmate asks about the chapter, but the buddy was never given it | You pack its notes | What helps, and what stays private? | The buddy with its packed notes |
| L4 Check It | The buddy gives a polished answer; the crew opens the reference first | You are the checker | How can I check a claim I can't answer myself? | The crew with the checked log |
| L5 Sounds Right? | A confident reply has a detail nobody can find (a "word-ghost") | You investigate | How can convincing words hide an unsupported claim? | The warning list pinned up |
| L6 Set the Rules | The buddy keeps answering before the classmate can think | You design how it tutors | How do we make it help without taking over? | A calm tutoring moment |
| L7 Break and Repair | Before classmates arrive, the crew stress-tests the buddy (not fighting it) | You run the tests | Do our rules hold when requests change? | The repaired buddy and its test log |
| L8 The Learner Test | The buddy is almost ready; first, test it as a new learner would | You plan the test, then play the learner | What did testing my buddy show? | Full-colour finale |

**Cost:**
- 24 × $0.15 = **$3.60**, before any repaint. That is **$1.10 short** of the
  $2.50 left.
- Repaints have run at 2 in 10 (20%), so expect about 5 more ($0.75): a total
  of about **$4.35**, which is **$1.85 short**.

**Request: raise the Module 8 art total from $4.00 to $6.00 (+$2.00).**
- This covers all 24 images plus about 5 repaints, with $0.15 to spare.
- Without it, I stop painting when the $4.00 is reached, the remaining
  slides keep their coded pictures, and I tell you which ones.

### 6. Classroom escalation for disclosures (owner and process)

**Today:**
- A child who discloses harm sees the help line, and the chat stops.
- The server records only `distress` with the student and the time
  (`buddy_safety_events`). The child's words are never stored.
- **No one is notified.**

OpenAI's under-18 guidance expects "monitoring and reporting mechanisms,
including escalation paths for high-risk interactions".

**Decide before release:**
1. **The owner.** Who is BrightChamps' safeguarding owner, and who is each
   partner school's designated safeguarding lead (DSL)?
2. **Alerts.** Does the class teacher get a "please check in with this
   student" flag on the room page? It would show the category only, never
   the child's words.
3. **Speed and records.** What is the response time, who records the
   follow-up, and where?
4. **Legal duty.** Is there a mandatory reporting duty for us or the school
   where our students are (for example, POCSO in India)? This is a question
   for counsel, not a fact.

### 7. OpenAI: under-18 data (a question for counsel and OpenAI)

**Source:** [OpenAI under-18 API guidance](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance).
It says children's personal data must not be processed "under 13 or the
applicable age of digital consent without first implementing zero data
retention". Module 8 is for ages 8-11. See also the
[usage policies](https://openai.com/policies/usage-policies/).

**The question to resolve:**
> "Grades 3-5 children (ages 8-11) type questions that our server sends to the
> OpenAI Responses and Moderation APIs, under our organization's API
> agreement. Is zero data retention approved for that project? Does our data
> processing agreement cover children's text? What parental-consent basis
> applies where our students live (for example, India's DPDP Act, or COPPA
> for US users), and is it satisfied by the parent-owned account?"

**Evidence to collect:**
- written approval of zero data retention for the production buddy project
  (`store: false` is already sent, but it is not the same as ZDR);
- our signed OpenAI data processing addendum;
- the parent consent flow and wording;
- our privacy notice covering AI processing;
- the age assurance we rely on (teacher-created student accounts).

## C. Decisions recorded 2026-10-21 (after the L1-L5 cross-check)

- **Correction pass before L6** (Suneet: "fix first, then L6"). Scope is in
  `batch-8.4-design.md` ("8.4a correction pass").
- **Art budget raised to $6.00** (was $4.00; $3.45 spent). Covers the L6-L7
  paintings; L8 will need about $0.60 more later.
- **Plan calls accepted:**
  - L5 needs ONE checked claim (a second stays optional);
  - L4's Wrong Proof refuses "not in the notes", because a note does cover
    that claim.
- **Template re-run approved: up to $0.50.** Fix the ask-first wording, then
  re-run the comparison and safety sets on luna-low only, ledgered, stopping at
  $0.50.
