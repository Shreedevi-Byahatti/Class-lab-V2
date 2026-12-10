import { DOODLE_REFERENCE_DIAGRAMS } from "@/lib/blockly/stages/DoodleReference";
import { DOODLE_COLLECTION_DIAGRAMS } from "./DoodleCollectionTeaching";
import { DOODLE_PICTURE_DIAGRAMS } from "./DoodlePictureRegistry";
// THE coded-diagram registry, shared by BOTH teaching formats.
//
// This merge used to live inside ConceptBeats — the paged-beats player — which
// meant a coded figure could only be shown on a slide. The learning page (the
// elder-kid scrollable doc, schema.ts:1640) had no way to render one, so any
// G6-8 step that wanted a picture had to become a beat. That is the whole
// mechanism behind the mixed-format modules: the format followed the figure,
// not the lesson. Both renderers now import from here, so a lesson picks its
// format because of what it TEACHES, never because of where the pictures live.
//
// Merged at one site on purpose: a per-module registry that forgets to register
// is invisible (the key just renders nothing), so there is exactly one list.
import type { ComponentType } from "react";
import { LESSON_DIAGRAMS } from "@/components/concepts/LessonDiagrams";
import { PROBABILITY_DIAGRAMS } from "@/components/concepts/ProbabilityDiagrams";
import { LINEAR_DIAGRAMS } from "@/components/concepts/LinearDiagrams";
import { BLIP_DIAGRAMS } from "@/components/concepts/BlipDiagrams";
import { HATCH_DIAGRAMS } from "@/components/concepts/HatchDiagrams";
import { DOODLE_DIAGRAMS } from "@/components/concepts/DoodleDiagrams";
import { DOODLE_STORY_DIAGRAMS } from "@/components/concepts/DoodleStoryDiagrams";
import { TTM_DIAGRAMS } from "@/components/concepts/TtmDiagrams";
import { AGENT_DIAGRAMS } from "@/components/concepts/AgentDiagrams";
import { PRODUCT_DIAGRAMS } from "@/components/concepts/ProductDiagrams";
import { DOODLE_RECORD_DIAGRAMS } from "@/components/concepts/DoodleRecordDiagrams";
import { DOODLE_M8L2_DIAGRAMS } from "@/components/concepts/DoodleM8L2Diagrams";
import { DOODLE_M8L3_BETTER_DIAGRAMS } from "@/components/concepts/DoodleM8L3Better";
import { DOODLE_M8L4_BETTER_DIAGRAMS } from "@/components/concepts/DoodleM8L4Better";
import { DOODLE_M8L5_BETTER_DIAGRAMS } from "@/components/concepts/DoodleM8L5Better";
import { DOODLE_M8L4_DIAGRAMS } from "@/components/concepts/DoodleM8L4Diagrams";
// Lesson 1's better picture layer (2026-11-12): the same slides, real drawings on paper, no tile borders
import { DOODLE_M8L1_BETTER_DIAGRAMS } from "@/components/concepts/DoodleM8L1Better";
import { DOODLE_M8L2_BETTER_DIAGRAMS } from "@/components/concepts/DoodleM8L2Better";
// Lesson 1's annotated scenes (2026-11-15): the lesson's art with crayon arrows pointing at the idea
import { DOODLE_M8L1_SCENE_DIAGRAMS } from "@/components/concepts/DoodleM8L1Scenes";
// AI02 N01 "Meet the guessing machine" (Curriculum V2): its own keys, built from Lesson 1's parts
import { AI02_N01_DIAGRAMS } from "@/components/concepts/Ai02N01Diagrams";
import { AI02_N02_DIAGRAMS } from "@/components/concepts/Ai02N02Diagrams";
import { AI02_N03_DIAGRAMS } from "@/components/concepts/Ai02N03Diagrams";

export const ALL_DIAGRAMS: Record<string, ComponentType<{ projectId?: string; title?:string; body?:string }>> = {
  ...LESSON_DIAGRAMS,
  ...PROBABILITY_DIAGRAMS,
  ...LINEAR_DIAGRAMS,
  ...BLIP_DIAGRAMS,
  ...HATCH_DIAGRAMS,
  ...DOODLE_DIAGRAMS,
  ...DOODLE_PICTURE_DIAGRAMS,
  ...DOODLE_COLLECTION_DIAGRAMS,
  ...DOODLE_REFERENCE_DIAGRAMS,
  ...DOODLE_STORY_DIAGRAMS,
  ...TTM_DIAGRAMS,
  ...AGENT_DIAGRAMS,
  ...PRODUCT_DIAGRAMS,
  ...DOODLE_RECORD_DIAGRAMS,
  ...DOODLE_M8L2_DIAGRAMS,
  ...DOODLE_M8L3_BETTER_DIAGRAMS,
  ...DOODLE_M8L4_DIAGRAMS,
  ...DOODLE_M8L4_BETTER_DIAGRAMS,
  ...DOODLE_M8L5_BETTER_DIAGRAMS,
  ...DOODLE_M8L1_BETTER_DIAGRAMS,
  ...DOODLE_M8L2_BETTER_DIAGRAMS,
  ...DOODLE_M8L1_SCENE_DIAGRAMS,
  ...AI02_N01_DIAGRAMS,
  ...AI02_N02_DIAGRAMS,
  ...AI02_N03_DIAGRAMS,
};

/** Every registered key, for gates that check a lesson's figure references
 *  resolve. A `[[figure:typo]]` renders as nothing — silent on screen — so the
 *  build is where it has to be caught. */
export const DIAGRAM_KEYS: string[] = Object.keys(ALL_DIAGRAMS);
