# Graph Report - /Users/suneetjagdev/class-lab  (2026-08-09)

## Corpus Check
- Large corpus: 1213 files · ~7,948,803 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 2978 nodes · 4926 edges · 218 communities (168 shown, 50 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 364 edges (avg confidence: 0.61)
- Token cost: 160,000 input · 55,900 output

## Community Hubs (Navigation)
- Tiny/PiB Scenes
- Concept Cards UI
- Onboarding & Slides
- Portfolio & Settings
- Lesson Diagrams
- AI / AppLab UI
- Shared UI Primitives
- ConceptBeats Engine
- Lesson-Outcomes Design Docs
- Auth / Play Pages
- Pizza Stage
- Shootout Sim
- Coding-Fundamentals Curriculum Docs
- Level-1 Build & Maze-Art Specs
- Blockly Toolboxes
- AppLab Panel
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 63
- Community 64
- Community 65
- Community 66
- Community 67
- Community 68
- Community 69
- Community 70
- Community 71
- Community 72
- Community 73
- Community 74
- Community 75
- Community 76
- Community 77
- Community 78
- Community 79
- Community 80
- Community 81
- Community 82
- Community 83
- Community 84
- Community 85
- Community 86
- Community 87
- Community 88
- Community 89
- Community 90
- Community 91
- Community 92
- Community 93
- Community 94
- Community 95
- Community 96
- Community 97
- Community 98
- Community 99
- Community 100
- Community 101
- Community 102
- Community 103
- Community 104
- Community 105
- Community 106
- Community 107
- Community 108
- Community 109
- Community 110
- Community 111
- Community 112
- Community 113
- Community 114
- Community 115
- Community 116
- Community 117
- Community 118
- Community 119
- Community 120
- Community 121
- Community 122
- Community 123
- Community 124
- Community 125
- Community 126
- Community 127
- Community 128
- Community 129
- Community 130
- Community 131
- Community 132
- Community 133
- Community 134
- Community 135
- Community 136
- Community 137
- Community 138
- Community 139
- Community 140
- Community 141
- Community 142
- Community 143
- Community 144
- Community 145
- Community 146
- Community 147
- Community 148
- Community 149
- Community 150
- Community 151
- Community 152
- Community 153
- Community 154
- Community 155
- Community 156
- Community 157
- Community 158
- Community 159
- Community 161
- Community 162
- Community 163
- Community 164
- Community 165
- Community 166
- Community 167
- Community 168
- Community 169
- Community 170
- Community 171
- Community 172
- Community 173
- Community 174
- Community 175
- Community 176
- Community 177
- Community 178
- Community 179
- Community 180
- Community 181
- Community 182
- Community 183
- Community 184
- Community 185
- Community 186
- Community 192
- Community 193
- Community 194
- Community 195
- Community 196
- Community 197
- Community 198
- Community 200
- Community 201
- Community 202
- Community 203
- Community 204
- Community 205
- Community 207
- Community 208
- Community 209
- Community 210
- Community 211
- Community 212
- Community 213
- Community 214
- Community 215
- Community 216

## God Nodes (most connected - your core abstractions)
1. `useStore` - 127 edges
2. `request()` - 37 edges
3. `isStudentSession()` - 36 edges
4. `Platform Foundations - Raw Input for the Phased Plan` - 22 edges
5. `isMuted()` - 21 edges
6. `getCtx()` - 20 edges
7. `supabaseAdmin` - 19 edges
8. `compilerOptions` - 18 edges
9. `AppLabPanel()` - 17 edges
10. `RoboSlide` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Slug Stability Governance (ADR-002 backfill)` --semantically_similar_to--> `ADR-001: Id Grammar (freeze the live id space)`  [INFERRED] [semantically similar]
  plans/2026-06-14-agent-os-and-prod-hardening.md → docs/platform-foundations/adr/ADR-001-id-grammar.md
- `ClassLab (old Grade 9-12 product framing)` --semantically_similar_to--> `Content velocity north star`  [INFERRED] [semantically similar]
  README.md → CLAUDE.md
- `Robo's Big Day Out (reference project)` --conceptually_related_to--> `Parked projects`  [INFERRED]
  docs/classlab-platform-brief.html → client/src/data/projects/PARKED.md
- `Concept 'Used in Steps' Backlinks` --semantically_similar_to--> `Concept Graph (north-star commitment 1)`  [INFERRED] [semantically similar]
  prototypes/robo-layout-v3.html → docs/platform-foundations/PLAN.md
- `TapDemoScene()` --indirect_call--> `GREEN()`  [INFERRED]
  client/src/components/concepts/roboJrScenes.tsx → scripts/validate-lessons.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **2026-08-08 ESM-crash outage response** — _claude_skills_release_verification_skill_2026_08_08_incident, _claude_skills_release_verification_skill_static_green_law, _claude_skills_release_verification_skill_verify_release_eval, _github_workflows_ci_esm_import_guard, _github_workflows_verify_preview_verify_preview [INFERRED 0.85]
- **Vite preview harnesses family** — client_preview_beats_preview, client_preview_l9_preview, client_preview_maze_preview, client_preview_newroom_preview, client_preview_pizzafix_preview, client_preview_rail_preview, client_preview_scenes_preview, client_preview_slicing_preview, client_preview_splash_preview [INFERRED 0.85]
- **Production gotchas already paid for** — claude_emoji_font_gotcha, claude_reduced_motion_gotcha, claude_css_zoom_blockly_gotcha, claude_two_migration_dirs_gotcha, claude_worker_ai_timeout_gotcha, claude_rocket_paint_buffer_gotcha, claude_docs_drift_gotcha [INFERRED 0.85]
- **Safe-delivery release governance** — docs_prd_platform_hardening_release_gate, docs_execution_plan_release_gate, docs_operating_model_operating_model, docs_deploy_flow_migration_deploy_flow, docs_incidents_2026_08_08_api_esm_import_crash_static_green_not_shipped [INFERRED 0.75]
- **Forcing-by-construction proof mechanic** — docs_north_star_forcing_by_construction, docs_l5_redesign_plan_conditionals_forcing, docs_l5_redesign_plan_headless_forcing_verification, docs_grade78_demo_analysis_gameable_validator [INFERRED 0.75]
- **BrightChamps-derived curriculum design** — docs_paid_experience_brightchamps_concept_activity_map_concept_ladder, docs_paid_experience_brightchamps_concept_activity_map_concrete_name_practice_build, docs_paid_experience_brightchamps_lesson_1_audit_navigation_vs_creation, docs_paid_experience_build_requirements_lesson2_flight_plan [INFERRED 0.75]
- **The Coding Fundamentals G1-2 concept ladder** — docs_paid_experience_coding_fundamentals_build_plan_commands, docs_paid_experience_coding_fundamentals_build_plan_sequencing, docs_paid_experience_coding_fundamentals_build_plan_debugging, docs_paid_experience_coding_fundamentals_build_plan_loops, docs_paid_experience_coding_fundamentals_build_plan_events, docs_paid_experience_coding_fundamentals_build_plan_variables, docs_paid_experience_coding_fundamentals_build_plan_decisions, docs_paid_experience_coding_fundamentals_build_plan_nested_loops, docs_paid_experience_coding_fundamentals_build_plan_draw [EXTRACTED 1.00]
- **Competing story-world framings for the same G1-2 module slot** — docs_paid_experience_coding_fundamentals_module_skyforge_academy, docs_paid_experience_coding_fundamentals_showcase_spark_dragon, docs_paid_experience_lesson_01_arc_tiny_giant_world, docs_paid_experience_learning_journey_v2_code_valley_festival, docs_paid_experience_coding_fundamentals_10project_module_sparks_flight_school [INFERRED 0.75]
- **The cohort/subscription delivery layer (additive tables)** — docs_paid_experience_cohort_experience_concept_data_model, docs_paid_experience_cohort_experience_concept_unlock_rule, docs_paid_experience_cohort_experience_concept_course_map, docs_paid_experience_content_architecture_six_level_hierarchy [INFERRED 0.85]
- **Eight confirmed platform-foundations findings (CF-1 to CF-8)** — docs_platform_foundations_01_audit_synthesis_cf1_lesson_tax, docs_platform_foundations_01_audit_synthesis_cf2_catalog_blind, docs_platform_foundations_01_audit_synthesis_cf3_tiny_prefix, docs_platform_foundations_01_audit_synthesis_cf4_classroom_jsx, docs_platform_foundations_01_audit_synthesis_cf5_projectid_freetext, docs_platform_foundations_01_audit_synthesis_cf6_profile_localstorage, docs_platform_foundations_01_audit_synthesis_cf7_first_load_wipe, docs_platform_foundations_01_audit_synthesis_cf8_self_provision_paid [EXTRACTED 1.00]
- **The three arcade cabinets that accumulate across Module 1** — docs_paid_experience_module_1_lesson_breakdown_cabinet_1_pip_runs, docs_paid_experience_module_1_lesson_breakdown_cabinet_2_coin_dash, docs_paid_experience_module_1_lesson_breakdown_cabinet_3_your_own_game [EXTRACTED 1.00]
- **Decisions only Suneet can make (D1/D2/D4/D5)** — docs_platform_foundations_01_audit_synthesis_d1_entitlement_shape, docs_platform_foundations_01_audit_synthesis_d2_catalog_seam, docs_platform_foundations_01_audit_synthesis_d4_board_scope, docs_platform_foundations_01_audit_synthesis_d5_learner_identity [EXTRACTED 1.00]
- **The four catalog layers that jointly form the taxonomy** — docs_platform_foundations_b3_taxonomy_course, docs_platform_foundations_b3_taxonomy_curriculum, docs_platform_foundations_b3_taxonomy_module, docs_platform_foundations_b3_taxonomy_lesson [EXTRACTED 1.00]
- **P0 release-safety rails: flags, warn-before-enforce, authz matrix, staging rig** — docs_platform_foundations_plan_platform_flags, docs_platform_foundations_plan_warn_before_enforce, docs_platform_foundations_plan_authorization_matrix, docs_platform_foundations_plan_staging_rehearsal_rig [EXTRACTED 1.00]
- **The redesigned Robo shell pieces (split layout, guide box, learn/code toggle, SVG scenes)** — prototypes_robo_layout_v3_two_column_split_layout, prototypes_robo_layout_v3_guide_box, prototypes_robo_layout_v3_learn_code_toggle, prototypes_robo_layout_v3_svg_illustrated_scenes [EXTRACTED 1.00]

## Communities (218 total, 50 thin omitted)

### Community 1 - "Concept Cards UI"
Cohesion: 0.05
Nodes (49): ConceptCard(), ConceptDetail(), LockedBody(), Art, ConceptGraphic(), DecisionsGraphic(), ExhaustingStackGraphic(), LoopsGraphic() (+41 more)

### Community 2 - "Onboarding & Slides"
Cohesion: 0.06
Nodes (49): OnboardingChip, ARCHERY_CHIPS, ARCHERY_SLIDES, COMIC_DEMO_CONCEPT_CHIPS, COMIC_DEMO_SLIDES, ARCHERY, COMIC_DEMO, Onboarding (+41 more)

### Community 3 - "Portfolio & Settings"
Cohesion: 0.06
Nodes (50): PortfolioPage, BehaviorToggles(), DangerZone(), DensityPicker(), ManageTeachersDialog(), ManageTeachersSection(), SettingsModal(), ThemePicker() (+42 more)

### Community 4 - "Lesson Diagrams"
Cohesion: 0.05
Nodes (35): AimChoiceDiagram(), BLOCK_PURPLE, CONCEPT_BRIGHT, COVER_RED, ElseCoversDiagram(), EVENT_YELLOW, FiveLivesDiagram(), fx() (+27 more)

### Community 5 - "AI / AppLab UI"
Cohesion: 0.06
Nodes (45): CostCounter(), PyodideBadge(), CharacterField, CharacterSheetModal(), ChatMarkdown(), ChatPanel(), renderInline(), NotesPanel() (+37 more)

### Community 6 - "Shared UI Primitives"
Cohesion: 0.06
Nodes (36): Modal(), Wizard(), WizardStep, ASPECTS, GenerateImageModal(), ImageWizard(), LegacyGenerateImageModal(), MODELS (+28 more)

### Community 7 - "ConceptBeats Engine"
Cohesion: 0.04
Nodes (5): AnchorCard, FRACTION_WORDS, GIRL_VARIANT_IMAGES, SCENES, BeatCaptionContext

### Community 8 - "Lesson-Outcomes Design Docs"
Cohesion: 0.07
Nodes (49): Lesson Outcomes vs Portfolio Projects (design doc), BrightChamps (every-lesson-is-a-full-game model), Build Day (milestone combine lesson), Capstone Showcase / World Fair (Glow Festival), Lesson Outcome (I can...), One World, Many Pieces (connecting thread), Portfolio Project (I made...), Robo's World (persistent grown world) (+41 more)

### Community 9 - "Auth / Play Pages"
Cohesion: 0.09
Nodes (32): AuthWelcomePage, PlayPage, Flame(), OrbitSparkles(), OnboardingModal(), Member, RoomAvatarStrip(), ExitStudentButton() (+24 more)

### Community 10 - "Pizza Stage"
Cohesion: 0.07
Nodes (33): AmbientScene(), ArrayScene(), AssembleScene(), CapstoneScene(), CompareScene(), FRACTION_WORD, fractionWord(), GroupsScene() (+25 more)

### Community 11 - "Shootout Sim"
Cohesion: 0.06
Nodes (44): Aim, createShootoutSim(), Outcome, SaveReason, ShootoutConfig, ShootoutKeeper, ShootoutSim, toAim() (+36 more)

### Community 12 - "Coding-Fundamentals Curriculum Docs"
Cohesion: 0.05
Nodes (47): Coding Fundamentals 10-Project Storyline Module (concept v1, SUPERSEDED), Five bounded engine additions (debug/fix-it, sprite catch/tap, variables/score, while/repeat-until, functions), Storyline B: Spark's Flight School, Coding Fundamentals Final Build Plan (v1), Events (concept), Loops (concept), Decision: keep source-faithful order (Events before Loops, Variables before Conditionals), Variables (concept) (+39 more)

### Community 13 - "Level-1 Build & Maze-Art Specs"
Cohesion: 0.08
Nodes (45): Level 1 Switch On Pip - Build Spec, Cabinet stage skin (framed MazeStage), One common shared toolbox (locked decision), Clean emoji/CSS visual style, not pixel art (decision), Pip (arcade hero character), Level 1: Switch On Pip (lesson, Commands), Maze Game-Board Renderer - Art Asset Spec, Kenney.nl CC0 assets (alt art source) (+37 more)

### Community 14 - "Blockly Toolboxes"
Cohesion: 0.05
Nodes (41): ARCH_AIM, ARCH_DECIDE, ARCH_MATH, ARCH_MATH_RND, ARCH_SCORE, ARCH_SHOOT, ARCH_SIGNAL, ARCH_START (+33 more)

### Community 15 - "AppLab Panel"
Cohesion: 0.07
Nodes (23): AppLabPanel(), CLASSLAB_THEME, DEFAULT_PETS, ensureHat(), findMissingPaintSlots(), HAT_TYPES, masteryStars(), refreshAssetPicker() (+15 more)

### Community 16 - "Community 16"
Cohesion: 0.05
Nodes (36): dependencies, axios, cors, dotenv, express, @fal-ai/client, openai, @supabase/supabase-js (+28 more)

### Community 17 - "Community 17"
Cohesion: 0.08
Nodes (29): Audience, canonicalId(), Catalog, ConceptRef, conceptsOf(), Course, courseById, courseOf() (+21 more)

### Community 18 - "Community 18"
Cohesion: 0.07
Nodes (26): RoomStudentSummary, aanya, ago(), aria, arjun, DEV_ROOMS_MOCK, devRooms, diya (+18 more)

### Community 19 - "Community 19"
Cohesion: 0.06
Nodes (30): artifact, CAT, CHECK, conceptById, conceptsUsed, courseIds, courses, currById (+22 more)

### Community 20 - "Community 20"
Cohesion: 0.08
Nodes (31): Prove-the-forcing headless simulation, Maze / puzzle generator skill, Props catalog (maze prop art), requireBlockType mastery gate, Stealth / weave / creaky maze mechanics, coding-games engine (sibling PiB RPG repo), PiB pixel-art pipeline, Props catalog tagging (pib-art) (+23 more)

### Community 21 - "Community 21"
Cohesion: 0.11
Nodes (24): downloadAndStoreImage(), generateImage(), generateWithOpenAI(), IMAGE_MODEL_COST_CENTS, IMAGE_MODEL_LABEL, ImageModel, removeBackground(), downloadAndStoreVideo() (+16 more)

### Community 22 - "Community 22"
Cohesion: 0.06
Nodes (30): ArcheryConfig, Cell, CockpitConfig, CodeLanguage, GridSize, KNOWN_TASK_KEYS, MazeConfig, PizzaConfig (+22 more)

### Community 23 - "Community 23"
Cohesion: 0.14
Nodes (28): AIM_TOL, AimTarget, ArcherySimState, BOARD_R, colorAt(), DEFAULT_RINGS, DEFAULT_START, distFromCentre() (+20 more)

### Community 24 - "Community 24"
Cohesion: 0.10
Nodes (25): Agent, botAgent(), chefkidAgent(), counterCustomer(), crosser(), CUST_POSE, deliveryAgent(), Dir (+17 more)

### Community 25 - "Community 25"
Cohesion: 0.09
Nodes (18): MazeConfig, MazeResult, MazeStage, sleep(), ThemeName, THEMES, ThemeStyle, WIN_BURST (+10 more)

### Community 26 - "Community 26"
Cohesion: 0.26
Nodes (26): ShootoutStage, audioEls, getCtx(), isMuted(), note(), playArcheryHit(), playArcheryMiss(), playArrowThwack() (+18 more)

### Community 27 - "Community 27"
Cohesion: 0.07
Nodes (26): compilerOptions, allowImportingTsExtensions, baseUrl, isolatedModules, jsx, lib, module, moduleResolution (+18 more)

### Community 28 - "Community 28"
Cohesion: 0.12
Nodes (17): App(), ConceptsPage, LandingPage, ProjectWorkspacePage, RoomDetailPage, CONCEPT_CHIP(), COLORS, Confetti() (+9 more)

### Community 29 - "Community 29"
Cohesion: 0.09
Nodes (6): cellMid(), Dir, gridWalkKf(), MOVE, ROBO_JR_SCENES, RoboTurnLifeScene()

### Community 30 - "Community 30"
Cohesion: 0.09
Nodes (7): CreditCounter(), ICON_PROPS, ReplayStoryButton(), Tool, TopNav(), newConceptCount(), unreadWhatsNewCount()

### Community 31 - "Community 31"
Cohesion: 0.12
Nodes (25): Branch model decision (feat to develop to main), CLASSLAB_BYPASS_USER_ID must be unset, Deployment flow migration (staging + prod), 11 hand-applied SQL migrations, Production-branch swap (Phase 6), Separate staging Supabase (decision B1), Execution Plan, Milestones & Release Gate (v2), Layer 0 - Foundations (+17 more)

### Community 32 - "Community 32"
Cohesion: 0.18
Nodes (23): clampBoard(), colorAt(), data, dbg, DEFAULT_RINGS, dist(), duelDecided(), evalBool() (+15 more)

### Community 33 - "Community 33"
Cohesion: 0.13
Nodes (19): BatchResult, InviteBatchBody, InviteBody, router, PatchBody, router, router, ADMIN_EMAILS (+11 more)

### Community 34 - "Community 34"
Cohesion: 0.15
Nodes (14): AppPlayerPage, apiAiChat(), apiGenerateImage(), StagePreview, StagePreviewRef, AppLabRun, EcosystemHandlers, fetchMathProblem() (+6 more)

### Community 35 - "Community 35"
Cohesion: 0.13
Nodes (14): isOrderStep(), railCastFor(), railChalkFor(), railCustomerFor(), railFocusFor(), railSeatsFor(), railTimeFor(), renderInstr() (+6 more)

### Community 36 - "Community 36"
Cohesion: 0.14
Nodes (18): StudentRow(), apiArchiveRoom(), apiSetRoomLesson(), RoomDetail, RoomDetailProgress, GRADE_OPTIONS, gradeLabel(), subscribeRoomProgress() (+10 more)

### Community 37 - "Community 37"
Cohesion: 0.11
Nodes (12): CrewPanel(), categoryOf(), computeTotalElapsed(), formatMs(), LessonCrewMember, LessonSidebar(), LessonTaskQuiz, LessonTheoryBeat (+4 more)

### Community 38 - "Community 38"
Cohesion: 0.15
Nodes (18): EventBody, HelloBody, PlayChatBody, PlayImageBody, ProgressBody, getStudentSpendCents(), getTeacherDailySpendCents(), LIMITS (+10 more)

### Community 39 - "Community 39"
Cohesion: 0.10
Nodes (4): C, COMMANDS_SCENES, Dir, Pt

### Community 40 - "Community 40"
Cohesion: 0.14
Nodes (12): ResizeHandle(), ShellSidebar(), CockpitConfig, CockpitStage, sleep(), MazeStageRef, ScavengeConfig, ScavengeScene (+4 more)

### Community 41 - "Community 41"
Cohesion: 0.14
Nodes (19): astInspect(), AstInspection, countGifFrames(), getPyodide(), gradeSolution(), GradeVerdict, hasFile(), injectScript() (+11 more)

### Community 42 - "Community 42"
Cohesion: 0.13
Nodes (20): allFacets(), BAR_LESSONS, bfs(), CODING, CONCEPTS, coreFacets(), EMPTY_RAIL_OK, evalLesson() (+12 more)

### Community 43 - "Community 43"
Cohesion: 0.12
Nodes (10): LibraryPage, Lightbox(), UploadModal(), FilesPanel(), FilesSections(), apiListLibrary(), LibraryAsset, KIND_FILTERS (+2 more)

### Community 44 - "Community 44"
Cohesion: 0.12
Nodes (12): WhatsNewPage, notifyWhatsNewAcked(), readWhatsNewAcked(), WHATS_NEW_ACK_KEY, WHATS_NEW_ACKED_EVENT, WHATS_NEW_SLUGS, ackPost(), CAT_LABEL (+4 more)

### Community 45 - "Community 45"
Cohesion: 0.17
Nodes (17): LevelPill(), Avatar(), AvatarPicker(), ProfileWidget(), StatusDropdown(), Bubble(), AvatarId, AVATARS (+9 more)

### Community 46 - "Community 46"
Cohesion: 0.17
Nodes (16): audienceForAgeBand(), chat(), client(), expandImagePrompt(), explainError(), generateCode(), Modality, ChatBody (+8 more)

### Community 47 - "Community 47"
Cohesion: 0.11
Nodes (19): autoprefixer, devDependencies, autoprefixer, postcss, sharp, tailwindcss, @types/react, @types/react-dom (+11 more)

### Community 48 - "Community 48"
Cohesion: 0.14
Nodes (11): classroomCreateGate(), AddStudentsBody, CreateRoomBody, SetLessonBody, TeacherProgressBody, ADR-0001, audit(), AuditAction (+3 more)

### Community 49 - "Community 49"
Cohesion: 0.16
Nodes (15): bgUrl(), hasWebpTwin(), OptImage(), supportsWebp(), webpFor(), Sprite(), Props, SinkConfig (+7 more)

### Community 50 - "Community 50"
Cohesion: 0.13
Nodes (14): AppLabSidebarToolbox(), BlockPreview, splitNameEmoji(), toCssColor(), ToolboxBlock, ToolboxCategory, ToolboxItem, ToolboxSep (+6 more)

### Community 51 - "Community 51"
Cohesion: 0.11
Nodes (17): concurrently, devDependencies, concurrently, name, esbuild, packageManager, pnpm, overrides (+9 more)

### Community 52 - "Community 52"
Cohesion: 0.12
Nodes (16): compilerOptions, allowSyntheticDefaultImports, esModuleInterop, lib, module, moduleResolution, noEmit, resolveJsonModule (+8 more)

### Community 53 - "Community 53"
Cohesion: 0.21
Nodes (11): allFlags(), fetchFlags(), flag(), FLAG_DEFAULTS, FlagKey, __resetFlagCacheForTests(), response, logPolicy() (+3 more)

### Community 54 - "Community 54"
Cohesion: 0.12
Nodes (17): @blockly/continuous-toolbox, dependencies, @blockly/continuous-toolbox, @codemirror/lang-html, @codemirror/lang-javascript, @codemirror/lang-python, @codemirror/theme-one-dark, @uiw/react-codemirror (+9 more)

### Community 55 - "Community 55"
Cohesion: 0.14
Nodes (10): CodeLabSidebar(), renderInstr(), StepBody(), ConsoleEntry, ConsolePanel(), KIND_META, TracebackBody(), LessonTask (+2 more)

### Community 56 - "Community 56"
Cohesion: 0.13
Nodes (14): args, by, cfg, env(), fail(), key, KNOWN, note (+6 more)

### Community 57 - "Community 57"
Cohesion: 0.12
Nodes (12): appLabSrc, bannedOracles, blocksSrc, eventsSrc, HERE, lesson, runCodeSrc, simSrc (+4 more)

### Community 58 - "Community 58"
Cohesion: 0.16
Nodes (11): app, PORT, router, router, router, router, router, optionalAuth() (+3 more)

### Community 60 - "Community 60"
Cohesion: 0.14
Nodes (8): ReadAloudButton(), CONFETTI_GLYPHS, LevelCompleteSplash(), playWinJingle(), RescuedFriendInfo, RoboOnboardingOverlay(), ReadAloudButton(), SpeakOpts

### Community 61 - "Community 61"
Cohesion: 0.22
Nodes (16): Dormant org skeleton (organizations, org_memberships), Platform Foundations - Raw Input for the Phased Plan, Catalog-as-data + generated artifact + validator gate, CF-1: nine-file lesson tax, CF-2: server catalog-blind, CF-3: tiny- prefix carries paid/demo semantics, CF-5: projectId free text, stored raw, one-way pollution, CF-6: learner profile localStorage-only (+8 more)

### Community 62 - "Community 62"
Cohesion: 0.15
Nodes (9): AuthGate(), computeBypass(), DEV_BYPASS, GateState, STUDENT_RAW, PresenceMap, PresenceMe, PresenceMember (+1 more)

### Community 63 - "Community 63"
Cohesion: 0.22
Nodes (14): ConceptBeatsPlayer(), stripMarkup(), useFitBox(), clearQuizProgress(), getQuizAnswer(), QuizAnswer, quizKey(), readAll() (+6 more)

### Community 64 - "Community 64"
Cohesion: 0.14
Nodes (9): AppLabTapTray(), BUTTON_LABELS, HAT_TYPES, PaletteBlock, paletteBlocksFor(), Direction, DIRS, PATH_DIRS (+1 more)

### Community 65 - "Community 65"
Cohesion: 0.14
Nodes (10): MuteButton(), ballFlightTarget(), FLASH_LABEL, FlashKind, Props, SHOOTOUT_STREAK, ShootoutStageRef, sleep() (+2 more)

### Community 66 - "Community 66"
Cohesion: 0.15
Nodes (10): ALL_SLOTS, isKnownSlot(), SCENES, sleep(), SLOT_LAYOUT, WorkshopConfig, WorkshopSlotFill, WorkshopSlotId (+2 more)

### Community 67 - "Community 67"
Cohesion: 0.13
Nodes (10): args, byKind, c, days, days_seen, H, kind, ROOT (+2 more)

### Community 68 - "Community 68"
Cohesion: 0.13
Nodes (9): argIds, CONCEPTS, index, lessons, LEVELS, NAME2ID, registry, ROOT (+1 more)

### Community 69 - "Community 69"
Cohesion: 0.22
Nodes (12): mintStudentTokenRow(), Express, NOTE: students.type + classes.type/unlocked_projects require migration, Request, requireStudent(), resolveStudentToken(), StudentCtx, touchLastSeen() (+4 more)

### Community 70 - "Community 70"
Cohesion: 0.20
Nodes (8): RoomsListPage, RoomRow, enterRoom(), ClassroomCard(), fmtRoomCreated(), prettyProject(), RoomCard(), useProjectTitle()

### Community 71 - "Community 71"
Cohesion: 0.23
Nodes (11): LessonProject, getOnboarding(), deriveGradeMode(), GradeMode, isK2AgeBand(), activityTypeOf(), fillTemplate(), isActivityStep() (+3 more)

### Community 72 - "Community 72"
Cohesion: 0.16
Nodes (7): CONCEPT_META, conceptOf(), Crew, ProjectBriefPage(), ProjectDef, Task, Timeline()

### Community 73 - "Community 73"
Cohesion: 0.14
Nodes (10): broken, oversize, PROJECTS_DIR, PUBLIC, REPO, seen, shipped, SRC (+2 more)

### Community 74 - "Community 74"
Cohesion: 0.26
Nodes (12): call(), fail(), fakeBlocks(), fakeState(), lat, main(), N_STUDENTS, ok() (+4 more)

### Community 75 - "Community 75"
Cohesion: 0.19
Nodes (8): CreatedView(), Draft, NewRoomDialog(), ProjectOption, PROJECTS, NewRoomStudent, RoomDetailStudent, buildPlayLinkShare()

### Community 76 - "Community 76"
Cohesion: 0.19
Nodes (9): CategoryIcon(), LessonOutcomes, Chip(), derivePillsFromTasks(), ProjectIntroOverlay(), ToolBadge(), StickerSlot, stickerStyle() (+1 more)

### Community 77 - "Community 77"
Cohesion: 0.24
Nodes (13): Paid Coding Fundamentals - Roadmap and Checklists, Code.org (across-lessons progression benchmark), Course Map (progression shell + Wing Board), Hybrid platform (Code.org shell + ClassLab interior), Mastery ladder: Introduced to Practiced to Mastered, Phased roadmap (Phase 0-5, migration last), Post-class mission (the mastery-confirmation gate), Staging Supabase (the single biggest unblock) (+5 more)

### Community 78 - "Community 78"
Cohesion: 0.17
Nodes (10): args, c, CANARY_STUDENTS, cfg(), doWrite, fail(), flagRows, ROOT (+2 more)

### Community 79 - "Community 79"
Cohesion: 0.26
Nodes (11): applyDefaults(), attachEmbeds(), EMBEDS, matches(), parseEmbeds(), parseFilters(), pkMatch(), PKS (+3 more)

### Community 80 - "Community 80"
Cohesion: 0.20
Nodes (12): Concept Card Mascots, Mascot generation pipeline (fal.ai), Robo intro slide frames, Concept registry (205 concepts) + mastery rings, Credits, try-caps & $6/day ceiling, Four stage types (Maze/Workshop/Cockpit/Scavenge), Live teacher peek, Multi-namespace persistence (+4 more)

### Community 81 - "Community 81"
Cohesion: 0.20
Nodes (8): ExplainerSlide(), ImageSlide(), QuestionPanel(), renderCaption(), Beat, onlyTask, params, Task

### Community 82 - "Community 82"
Cohesion: 0.23
Nodes (8): RecipeCard(), RecipeCardData, RecipeDiagram, CompareRow(), EqualPartsPizza(), FD, FractionBar(), NumberLine()

### Community 83 - "Community 83"
Cohesion: 0.23
Nodes (10): EditorContextMenu(), EditorMenuAction, ITEMS, MenuItem, EditorTab, EditorTabs(), isPseudo(), langExt() (+2 more)

### Community 84 - "Community 84"
Cohesion: 0.21
Nodes (12): Parked projects, Play-link identity (no passwords for kids), Safety & trust defaults, AI4K12 Five Big Ideas / CSTA Level 2, Gameable validator (two string ops), Grade 7-8 AI-Integrated Text-Coding Demo, Zero content moderation, No run timeout on Pyodide main-thread (+4 more)

### Community 85 - "Community 85"
Cohesion: 0.27
Nodes (12): Judge's Ruling - PLAN v2 (Expert Review), A1: token-drop code-first sequence (MUST), A2: real rollback lever (Supabase platform_flags table, MUST), A3: P3 audience policy + reorder (child-facing foot-gun, MUST), A4: rewrite ADR-003 merge (XP conservation, not max, MUST), A6: measure then finish the id backfill (MUST/SHOULD), A8: restore the dropped student_events fix (projectId attribution), B2: authorization matrix as a P0 deliverable (+4 more)

### Community 86 - "Community 86"
Cohesion: 0.17
Nodes (12): Platform Foundations Live Status Dashboard, Concept Graph (north-star commitment 1), Active Slice (P5-app -> P2.1 -> P3.1 -> P3.2, staging-first), Concept = Invariant Objective; Grade/Modality/Difficulty = Delivery Tags, Platform Foundations Live Status, Pricing/SKU/Checkout/School Out of Scope (BrightCHAMPS owns commerce), Concept 'Used in Steps' Backlinks, Floating Guide Box (instructions + nav + read-aloud) (+4 more)

### Community 88 - "Community 88"
Cohesion: 0.25
Nodes (9): fmtDuration(), labelForTask(), PeekData, PeekPanel(), QuizEventPayload, TaskTiming, PeekPanel, subscribeStudentProgress() (+1 more)

### Community 89 - "Community 89"
Cohesion: 0.29
Nodes (10): ProjectSchema, CONCEPTS_PATH, DIM(), HERE, loadConceptIds(), main(), PROJECTS_DIR, readJson() (+2 more)

### Community 90 - "Community 90"
Cohesion: 0.25
Nodes (11): Build Requirements - Coding Fundamentals (Skyforge) first slice, De-hardcode lesson config into lesson JSON, Episodic-but-accreting design, The four learning surfaces, Lesson 2 'Flight Plan' (Sequence) chosen first, Pace tiers (floor/headline/ceiling), Typed steps model, Paid Project Experience (ideation) (+3 more)

### Community 91 - "Community 91"
Cohesion: 0.22
Nodes (11): Supabase Production Ground Truth (2026-08-07), audit_events unbounded log (146MB, 89% of DB, zero readers), Two stale backup tables (drop candidates), Canary fixtures (July 6 test cohort, excluded from metrics), classes.type demo/classroom (the paid concept already exists), DB projects table stillborn catalog (1 row, 0 API refs), Platform envelope MEASURED (Pro tier, Tokyo, NANO, Realtime 500 cap), student_progress composite PK (student_id, project_id) - 012 Phase C applied (+3 more)

### Community 92 - "Community 92"
Cohesion: 0.18
Nodes (8): fromFull, fromIndex, fullProjects, HERE, index, OUT, PROJ_DIR, shipped

### Community 93 - "Community 93"
Cohesion: 0.18
Nodes (9): css, exts, files, fs, missing, path, ranges, skipDirs (+1 more)

### Community 94 - "Community 94"
Cohesion: 0.29
Nodes (8): ProjectIdParam, ProjectStateRow, router, UpsertBody, idempotency(), lookup(), maybeSweep(), persist()

### Community 95 - "Community 95"
Cohesion: 0.22
Nodes (9): ALL, env, FAL_KEY, gen(), JOBS, OUT, NOTE: keep this prompt free of emphatic ALL-CAPS words (ONLY, NO, ANY, NEVER,, refFor() (+1 more)

### Community 96 - "Community 96"
Cohesion: 0.24
Nodes (10): Server-side AI behind spend caps, Content velocity north star, Gotcha: docs drift (stale README), Blockly learning engine, Lessons are data, not code, Stage registry (StageRef contract), Adding a project via JSON drop-in, Per-student AI cost model (+2 more)

### Community 97 - "Community 97"
Cohesion: 0.33
Nodes (9): coverage(), distToSeg(), Props, Pt, rad(), shapeOutline(), sleep(), TurtleConfig (+1 more)

### Community 98 - "Community 98"
Cohesion: 0.22
Nodes (10): Decision: lock Sky School / Spark over Skyforge / Sparkwing, Collection/mastery play maps 1:1 to concept beats (SDT competence), Sparkwing (buildable companion), The Static (debugging foil), Spark the dragon (Sky School hero companion), Sprout's Garden (alternate theme, IDEA), Tide-Pool Rescue (alternate theme, IDEA), codeSpark (Glitch foil, Create-A-Foo) (+2 more)

### Community 99 - "Community 99"
Cohesion: 0.20
Nodes (10): Fail-Closed Authorization Matrix (B2), Decision D4: Admin-Only Classroom Creation (permanent), Evidence Events (north-star commitment 2), One-Way Doors (irreversible changes), Staging + Rehearsal Rig (P5), Ten-Phase Delivery Roadmap (P0-P9), SEV-1 ESM Import Crash (2026-08-08), Release-Verification Rails (static-green != shipped-working) (+2 more)

### Community 100 - "Community 100"
Cohesion: 0.36
Nodes (9): DUEL, duelDecided(), kidRoundScore(), playMatch(), ringIdx(), RINGS, ro(), scoreAt() (+1 more)

### Community 101 - "Community 101"
Cohesion: 0.29
Nodes (9): bodies(), cheapestFlatWin(), DIRS, flatPrograms(), lesson, MOVES, ROOT, run() (+1 more)

### Community 102 - "Community 102"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, framework, functions, api/index.ts, headers, installCommand, outputDirectory (+1 more)

### Community 103 - "Community 103"
Cohesion: 0.25
Nodes (5): READONLY_THEME, ReadOnlyBlocklyMirror(), SLOT_DROPDOWN, SLOT_DROPDOWN_KIT, installBlocklyLocale()

### Community 104 - "Community 104"
Cohesion: 0.31
Nodes (7): Area, AREAS, BugReportButton(), AppRole, canReportBugs(), currentRole(), REPORT_ENABLED_ROLES

### Community 105 - "Community 105"
Cohesion: 0.50
Nodes (8): drawHome(), drawRobot(), drawStar(), drawTree(), PixelMazeStage, Pos, px(), sleep()

### Community 106 - "Community 106"
Cohesion: 0.28
Nodes (8): createGroupsSim(), createTraySim(), GroupsConfig, GroupsMode, GroupsSim, toInt(), TrayConfig, TraySim

### Community 107 - "Community 107"
Cohesion: 0.31
Nodes (7): ErrEntry, ERRORS, getDevice(), getReportContext(), installErrorBuffer(), pushErr(), setCurrentBeat()

### Community 108 - "Community 108"
Cohesion: 0.36
Nodes (9): Candidate ClassLab concept order, The 10-session concept ladder, BrightChamps Concept & Activity Map, Concrete to name to practice to build pedagogy, Fixed lesson DNA (55-60 min shell), Pace differentiation (Slow/Med/Fast), Commands lesson wants an Artist/draw stage, BrightChamps L1 audit vs our First Steps Out (+1 more)

### Community 109 - "Community 109"
Cohesion: 0.25
Nodes (9): Commands (concept), tiny-l1-signal (shipped Lesson 1 project), Lesson 1 'Tiny's Signal' — complete slide deck (Commands), Lesson 1 · Tiny's Signal — Teaching Deep-Dive (HTML), The puzzle FORCES the idea (you can't shortcut the learning), Six tracked concepts of L1 (commands, block-programming, sequencing, jump, call, drawing), The crux step: loop a PATTERN (repeat [right,up] staircase channel), Decision: two engines (Maze top-down + Stairs/SkyStage side-view) (+1 more)

### Community 110 - "Community 110"
Cohesion: 0.36
Nodes (9): Admin gate on classroom create (CF-8 fix), CF-4: classroom privileges JSX-only, CF-8: any teacher can self-provision a paid classroom, Authorization Matrix (P0.6, amendment B2), The 4-control authz matrix (AuthN/Owner-scoped/Admin/Entitlement), Fail-closed rule (every TBD cell = deny), Four fail-closed decisions (null-course, roster/archive, rollups, default entitlement), P7 bulk rollup cross-tenant leak risk (+1 more)

### Community 111 - "Community 111"
Cohesion: 0.28
Nodes (9): CF-7: first-load wipe of server progress, Wipe-guard (independent early track for CF-7), Architect's Critique of PLAN v1, Accessor seam (ADR-002): freeze interface, evolve storage, B1: soak gates are unobservable (audit_events as sink), B2: wipe-guard as specified breaks resetProject (intent vs accident), C2: no kill switches (env flags default-off), Re-bucket 6 to 10 phases + develop/QA/release/post-release format (+1 more)

### Community 112 - "Community 112"
Cohesion: 0.28
Nodes (9): canonicalProjectId Alias Handling, ADR-001: Id Grammar (freeze the live id space), ADR-002: Catalog Architecture (authored JSON -> generated artifact -> one accessor seam), catalog.generated.json Artifact, Static-Base + Dynamic DB Overlay Evolution Path, Frozen Accessor Seam (lib/catalog.ts), Catalog Accessor v1 (lib/catalog.ts), B3 Catalog Taxonomy (+1 more)

### Community 113 - "Community 113"
Cohesion: 0.29
Nodes (7): env, FAL_KEY, gen(), JOBS, OUT, refFor(), urls

### Community 114 - "Community 114"
Cohesion: 0.29
Nodes (7): env, FAL_KEY, gen(), JOBS, OUT, refFor(), urls

### Community 115 - "Community 115"
Cohesion: 0.25
Nodes (7): buf, env, FAL_KEY, input, refBuf, refFile, refPath

### Community 116 - "Community 116"
Cohesion: 0.25
Nodes (5): ModulePage, Lesson, ModuleData, ModulePage(), MODULES

### Community 117 - "Community 117"
Cohesion: 0.29
Nodes (7): ValidatorRule, parseValidatorRule(), VALIDATOR_OP_SET, VALIDATOR_OPS, ValidatorClause, ValidatorOp, validatorRuleIsWellFormed()

### Community 118 - "Community 118"
Cohesion: 0.29
Nodes (6): pending, registerWhen(), RpcReply, rt, runProgram(), whenHandlers

### Community 119 - "Community 119"
Cohesion: 0.25
Nodes (5): onlyTask, panelH, panelW, params, Task

### Community 120 - "Community 120"
Cohesion: 0.29
Nodes (8): Agentic content factory, Concept graph is first-class data, Evidence-event shape (amendment P7), Evidence loop (teach to attempt to evidence to mastery to next), Evidence over activity, Post-cycle horizon H1-H5, Mastery is a model, not a checkbox, ClassLab North Star

### Community 121 - "Community 121"
Cohesion: 0.29
Nodes (8): Atomic Server-Side merge_profile(student_id, incoming), ADR-003: Learner Identity (durable profile now, learners table on a trigger), Deferred learners Table (person vs membership), Versioned Profile Envelope (students.profile jsonb), XP Ledger-Derived Merge (conservation-correct, amendment A4), 012 Pattern (code-first, tolerant, SQL-after, contract-later), Platform Foundations Plan (v3, consolidated), Six-Expert Adversarial Review + Judge's Ruling

### Community 122 - "Community 122"
Cohesion: 0.29
Nodes (8): Density zoom Breaks Blockly Hit-Targets (FE-7), Video Poll Double-Charge (API-2), No React Error Boundary (FE-1), ClassLab Platform State & Criticality (Deep Audit), Pyodide CDN Single Point of Failure (FE/OPS), Security Fundamentals Sound (verified correct, no action), Per-Instance Spend Caps + Rate Limits (API-3), Video Gen Money Leak (API-1)

### Community 123 - "Community 123"
Cohesion: 0.48
Nodes (4): MILESTONE_COL, TrackBody, TrackEvent, router

### Community 124 - "Community 124"
Cohesion: 0.29
Nodes (6): env, FAL_KEY, input, refBuf, refFile, refPath

### Community 125 - "Community 125"
Cohesion: 0.29
Nodes (6): buf, dir, env, F, FAL_KEY, input

### Community 126 - "Community 126"
Cohesion: 0.29
Nodes (3): ErrorBoundary, Props, State

### Community 127 - "Community 127"
Cohesion: 0.38
Nodes (7): check-api-esm-imports.mjs (R2 ESM import guard), API crash - ESM import missing .js (SEV-1), R6 adopt moduleResolution NodeNext, R7 branch protection deferred (private-fork), release-verification skill (R4), Static-green is not shipped-working, verify-release.mjs (R1 release-readiness eval)

### Community 128 - "Community 128"
Cohesion: 0.43
Nodes (7): Conditionals forcing (sense to decide to act), Creaky boards sensor + hop, Freeze mechanic (MazeStage wait), Headless forcing verification, Keep-going bounded loop (tiny_keep_going), L5 Redesign - Tiny's Midnight Rescue (Conditionals), Forcing-by-construction

### Community 129 - "Community 129"
Cohesion: 0.29
Nodes (7): Classroom as Optional Unlock Container + Teacher Assignment, Demo->Paid Conversion Keeping the Same Learner Id, ADR-004: Learner-Centric Identity, Entitlements & Mapping, Learner as the Durable Entity, R7: Two-Identities Bug (one student hard-wired to one class), Demo vs Paid Curriculum Split, Decision D1: Entitlement Table + courses[] on invites

### Community 130 - "Community 130"
Cohesion: 0.29
Nodes (7): Course (subject) — teacher entitlement scope, Curriculum (grade-band program, demo|paid) — student mapping, Entitlement != Enablement (visible-but-locked), Lesson (one playable project, id==filename), Module (ordered group of lessons), Teacher Entitlement = Whole Course (all grade bands), Tombstone Rule (ids freeze, never delete)

### Community 131 - "Community 131"
Cohesion: 0.33
Nodes (7): Agent OS Install + Prod Hardening Plan, CLASSLAB_BYPASS_USER_ID Backdoor Check (A1), Eval Harness with Valid/Invalid Fixtures, Kid-Surface Monetization Bright Lines (COPPA 2.0 / CA SB 243), Paint-Rocket Buffer-then-Flush Architecture, Slug Stability Governance (ADR-002 backfill), Truth Contract (view before claim; run before describe; confidence block)

### Community 132 - "Community 132"
Cohesion: 0.29
Nodes (4): BASE, failed, preIsHtml, results

### Community 133 - "Community 133"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, preview, typecheck

### Community 134 - "Community 134"
Cohesion: 0.47
Nodes (5): callFal(), main(), OUTPUTS, STRIP, trimAndTransparentize()

### Community 135 - "Community 135"
Cohesion: 0.47
Nodes (5): callFal(), main(), OUTPUTS, STRIPS, trimAndTransparentize()

### Community 136 - "Community 136"
Cohesion: 0.60
Nodes (5): downloadTo(), fetchResultByRequestId(), generateStrip(), main(), OUTPUTS

### Community 137 - "Community 137"
Cohesion: 0.47
Nodes (6): ADR-001 Paid Classrooms, Backend-managed classroom rosters, Demo vs Classroom parallel model (no mixing), Expand-only additive backward-compatible migration, One-way permanent lesson unlock, Per-lesson progress history (PK change)

### Community 138 - "Community 138"
Cohesion: 0.33
Nodes (6): The Wing Board (parent-facing progress signal), Wings vs Badges (honoring the spiral), The Course Map (student screen), Cohort data model (courses, course_projects, class_sessions, student_unlocks, subscriptions), Scheduled-live-cohort unlock rule, Power Chips (visible earned-skills shelf)

### Community 139 - "Community 139"
Cohesion: 0.33
Nodes (6): P0 Release Rails Phase Checklist, A7 Platform Envelope Measurement, P5.0 Staging Live (class-lab-staging), Anon-Key Public Table Read Leak (2026-08-07), RLS Fix (migration 017_rls_close_public_leaks.sql), public.people PII Leak Risk (DAT-2)

### Community 140 - "Community 140"
Cohesion: 0.47
Nodes (6): Bulk Invite Mint Endpoint (POST /api/auth/invite-batch), Kept generateLink (email-free minting) over inviteUserByEmail, PLAY_HELLO_PER_IP_PER_HOUR Student Scale Knob, Resend Email Delivery Pipeline (inviteEmail.ts), Supabase Built-in Mailer ~2/hour Wall, Teacher Invites at Scale (5-10k) — Diagnosis + Runbook

### Community 141 - "Community 141"
Cohesion: 0.40
Nodes (6): Awesomeness Spine (read-streak ladder + active antagonist), blockSnippet Quiz Figure (code interpretation), Event-Block Unification (single whistle hat), Guided Variable Discovery (create->name->set->observe), Pick-Your-Player Personalization Picker, World Cup Shootout v2 — Feedback-Driven Revamp Plan

### Community 142 - "Community 142"
Cohesion: 0.40
Nodes (3): env, FAL_KEY, HEROES

### Community 143 - "Community 143"
Cohesion: 0.40
Nodes (4): name, private, type, version

### Community 144 - "Community 144"
Cohesion: 0.50
Nodes (4): COLS, cutStrip(), main(), STRIPS

### Community 145 - "Community 145"
Cohesion: 0.50
Nodes (4): callFal(), main(), OUTPUTS, STRIPS

### Community 146 - "Community 146"
Cohesion: 0.60
Nodes (4): ASSETS, callFal(), main(), trimAndTransparentize()

### Community 147 - "Community 147"
Cohesion: 0.60
Nodes (4): callFal(), downloadTo(), main(), STRIPS

### Community 148 - "Community 148"
Cohesion: 0.60
Nodes (4): CONCEPT_BRIEF, get(), main(), post()

### Community 150 - "Community 150"
Cohesion: 0.40
Nodes (3): API, offenders, ROOT

### Community 151 - "Community 151"
Cohesion: 0.40
Nodes (3): DIR, ids, ROOT

### Community 153 - "Community 153"
Cohesion: 0.50
Nodes (3): env, FAL_KEY, JOBS

### Community 154 - "Community 154"
Cohesion: 0.67
Nodes (3): main(), OUTPUTS, trimAndTransparentize()

### Community 155 - "Community 155"
Cohesion: 0.67
Nodes (3): main(), OUTPUTS, trimAndTransparentize()

### Community 156 - "Community 156"
Cohesion: 0.67
Nodes (4): cellMid(), DodgeTreeScene(), gridWalkKf(), LoopClimbScene()

### Community 157 - "Community 157"
Cohesion: 0.50
Nodes (4): LoopSquashScene(), RoboRecapScene(), TapDemoScene(), GREEN()

### Community 158 - "Community 158"
Cohesion: 0.67
Nodes (3): ChapterCompleteSplash(), CrewMember, playChapterJingle()

### Community 159 - "Community 159"
Cohesion: 0.50
Nodes (3): css, fs, header

### Community 161 - "Community 161"
Cohesion: 0.67
Nodes (3): Gotcha: no bundled emoji font, Client SPA app shell (index.html), Self-hosted fonts (no CDN)

### Community 162 - "Community 162"
Cohesion: 0.67
Nodes (3): Fraction Pizzeria slide preview harness, Pizza scene bugfix preview harness, SlicingScene preview harness

### Community 169 - "Community 169"
Cohesion: 0.67
Nodes (3): The Challenge Bank (the Stretch lane), Three explorer paths (Helper / Trail / Pathfinder), Honest engine reality: no adaptive pacing (differentiation is teacher-led)

### Community 170 - "Community 170"
Cohesion: 0.67
Nodes (3): Lesson 1 'First Steps Out' · Rug Meadow (planning spec), Lesson 1 'First Steps Out' — ALL STEPS (authoring-ready detail), Lesson 1 — the 45-minute TEACHING arc

## Knowledge Gaps
- **863 isolated node(s):** `Modality`, `ImageModel`, `IMAGE_MODEL_LABEL`, `IMAGE_MODEL_COST_CENTS`, `VideoModel` (+858 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **50 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useStore` connect `AI / AppLab UI` to `Concept Cards UI`, `Portfolio & Settings`, `Lesson Diagrams`, `Shared UI Primitives`, `ConceptBeats Engine`, `Auth / Play Pages`, `Pizza Stage`, `AppLab Panel`, `Community 28`, `Community 30`, `Community 34`, `Community 35`, `Community 37`, `Community 40`, `Community 43`, `Community 45`, `Community 55`, `Community 62`, `Community 63`, `Community 66`, `Community 71`, `Community 83`, `Community 104`, `Community 116`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Why does `isStudentSession()` connect `Auth / Play Pages` to `Community 34`, `Portfolio & Settings`, `AI / AppLab UI`, `ConceptBeats Engine`, `Community 104`, `Community 71`, `Community 44`, `Community 45`, `AppLab Panel`, `Community 116`, `Community 28`, `Community 30`, `Community 63`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Why does `OptImage()` connect `Community 49` to `Community 65`, `Onboarding & Slides`, `Community 35`, `Community 66`, `ConceptBeats Engine`, `Pizza Stage`, `Community 44`, `Community 28`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **What connects `Modality`, `ImageModel`, `IMAGE_MODEL_LABEL` to the rest of the system?**
  _863 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Tiny/PiB Scenes` be split into smaller, more focused modules?**
  _Cohesion score 0.0136986301369863 - nodes in this community are weakly interconnected._
- **Should `Concept Cards UI` be split into smaller, more focused modules?**
  _Cohesion score 0.05045045045045045 - nodes in this community are weakly interconnected._
- **Should `Onboarding & Slides` be split into smaller, more focused modules?**
  _Cohesion score 0.06277665995975855 - nodes in this community are weakly interconnected._