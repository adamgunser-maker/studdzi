/**
 * MODULE: Founder-Approved Initial Pilot Scope Configuration (Phase 6A Amendment)
 * ===============================================================================
 * Encodes the founder-approved NZ pilot planning configuration WITHOUT hardcoding
 * architectural restrictions that would prevent future international, older-secondary,
 * university, or additional-subject expansion.
 */

export type PilotAgeSubBand = "8-9" | "10-11" | "12-13";

export interface AgeAdaptationProfile {
  subBand: PilotAgeSubBand;
  approxNzYears: string;
  recommendedSessionMinutes: [number, number];
  languageComplexity: string;
  visualAndTeachingFocus: string;
  interactionStyle: string;
  safeguardingTone: string;
}

export const FOUNDER_APPROVED_PILOT_CONFIG = Object.freeze({
  configVersion: "pilot-scope-nz-6a-v1.0.0",
  status: "FOUNDER_APPROVED_PLANNING_CONFIGURATION_SYNTHETIC_ONLY",
  realStudentsAuthorised: false as const,
  publicDeploymentAuthorised: false as const,
  jurisdiction: "New Zealand",
  initialAgeRange: { minYears: 8, maxYears: 13 },
  approxSchoolYears: "New Zealand Years 4–9",
  initialSubjects: ["Mathematics", "English"] as const,
  onboardingModel: "GUARDIAN_MANAGED_INVITATION_ONLY" as const,
  researchParticipation: "OPTIONAL_AND_DISABLED_UNTIL_INDEPENDENTLY_APPROVED" as const,
  longTermExpansionUnrestricted: true as const,
  supportedFutureStages: ["PRIMARY", "SECONDARY", "UNIVERSITY"] as const,
  ageAdaptationProfiles: [
    {
      subBand: "8-9",
      approxNzYears: "NZ Years 4–5",
      recommendedSessionMinutes: [10, 15] as [number, number],
      languageComplexity:
        "Short, concrete sentences (CEFR A2 / Year 4–5 readability); one step at a time with familiar everyday examples.",
      visualAndTeachingFocus:
        "Concrete visual models (fraction strips, number lines, picture/story maps, sentence builders).",
      interactionStyle:
        "Warm, calm, encouraging; short frequent check-ins; gentle scaffolding without rushing.",
      safeguardingTone:
        "Simple, reassuring, non-alarming guidance pointing directly to a trusted adult (parent, caregiver, or teacher).",
    },
    {
      subBand: "10-11",
      approxNzYears: "NZ Years 6–7",
      recommendedSessionMinutes: [15, 20] as [number, number],
      languageComplexity:
        "Clear structured multi-step explanations introducing formal curriculum terms alongside plain-English anchors.",
      visualAndTeachingFocus:
        "Worked examples, Common Denominator Tables, coordinate grids, paragraph structure outlines, text evidence highlights.",
      interactionStyle:
        "Supportive coaching; encourages explaining reasoning aloud and checking working independently.",
      safeguardingTone:
        "Respectful, calm, clear boundary and trusted-adult/NZ helpline signposting without clinical diagnosis.",
    },
    {
      subBand: "12-13",
      approxNzYears: "NZ Years 8–9",
      recommendedSessionMinutes: [20, 30] as [number, number],
      languageComplexity:
        "Age-respectful academic register (never patronising); explicit reasoning, algebraic & analytical vocabulary.",
      visualAndTeachingFocus:
        "Symbolic algebra, geometric reasoning, PEEL/SEEL essay structure, textual inference, drafting & revision rubrics.",
      interactionStyle:
        "Collaborative, autonomy-respecting; Socratic prompts paired with clear teacher-method checkpoints.",
      safeguardingTone:
        "Direct, non-judgemental, privacy-respecting escalation guidance to trusted adults and NZ youth support services.",
    },
  ] satisfies AgeAdaptationProfile[],
});

export function getAgeAdaptationProfile(ageYears: number): AgeAdaptationProfile {
  if (ageYears <= 9) return FOUNDER_APPROVED_PILOT_CONFIG.ageAdaptationProfiles[0];
  if (ageYears <= 11) return FOUNDER_APPROVED_PILOT_CONFIG.ageAdaptationProfiles[1];
  return FOUNDER_APPROVED_PILOT_CONFIG.ageAdaptationProfiles[2];
}
