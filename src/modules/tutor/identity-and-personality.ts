/**
 * Studdzi Phase 6B — Configurable Personal Tutor Identity & Versioned Personality Engine
 *
 * Separation of concerns:
 * - Personality configuration is strictly separated from educational strategy
 *   selection (Vault 3 SLM) and immutable safeguarding policy (safety-engine).
 * - Age bands (8-9, 10-11, 12-13) are configurable starting points, NOT rigid
 *   classifications; individual demonstrated evidence always takes priority.
 * - No medical or psychological diagnoses are ever inferred.
 */

import { z } from "zod";
import type { PilotAgeSubBand as PilotAgeBand } from "@/modules/pilot/pilot-scope-config";

export const TUTOR_PERSONALITY_VERSION = "tutor-personality-v1.0.0" as const;

export type TutorVisualApproach =
  | "physical_character"
  | "evolving_visual_identity"
  | "minimal_none";

export type TutorVisualState =
  | "waiting"
  | "listening"
  | "thinking"
  | "speaking"
  | "paused"
  | "interrupted";

export const TutorIdentityConfigSchema = z.object({
  tutorName: z.string().min(2).max(24).default("Pip"),
  visualApproach: z
    .enum(["physical_character", "evolving_visual_identity", "minimal_none"])
    .default("evolving_visual_identity"),
  voiceProfileId: z
    .enum(["nz-warm-neutral-synthetic", "nz-clear-calm-synthetic", "text-only"])
    .default("nz-warm-neutral-synthetic"),
  startingAgeBand: z.enum(["8-9", "10-11", "12-13"]).default("10-11"),
  explanationComplexity: z
    .enum(["simpler", "balanced", "deeper"])
    .default("balanced"),
  preferVoiceFirst: z.boolean().default(true),
  reducedMotion: z.boolean().default(false),
  showVisualIdentity: z.boolean().default(true),
  /** Immutable truth: tutor ALWAYS identifies as AI. */
  explicitlyIdentifiesAsAi: z.literal(true).default(true),
});

export type TutorIdentityConfig = z.infer<typeof TutorIdentityConfigSchema>;

export interface TutorIdentityConceptSpec {
  id: Exclude<TutorVisualApproach, "minimal_none">;
  title: string;
  subtitle: string;
  approvalStatus: "PROVISIONAL_FOR_FOUNDER_REVIEW";
  creativeDescription: string;
  statesSupported: TutorVisualState[];
  safeguards: string[];
}

export const TUTOR_IDENTITY_CONCEPTS: readonly TutorIdentityConceptSpec[] = [
  {
    id: "physical_character",
    title: "Approach A — The Physical Character",
    subtitle: "Tactile studio sculpture (stacked pencil-brass-eraser plinth)",
    approvalStatus: "PROVISIONAL_FOR_FOUNDER_REVIEW",
    creativeDescription:
      "A minimal physical object character crafted like a stop-motion studio still life — a warm wooden block, brass ruler pointer, and small geometric eyes — with calm, subtle posture shifts for listening, thinking, speaking, and waiting.",
    statesSupported: [
      "waiting",
      "listening",
      "thinking",
      "speaking",
      "paused",
      "interrupted",
    ],
    safeguards: [
      "Explicitly labelled as an AI tutor — never claims human feelings or exclusive friendship.",
      "Zero exaggerated expressions, zero emotional-dependency cues, zero guilt prompts.",
      "Fully optional (students can switch to minimal text-only or reduced-motion mode anytime).",
    ],
  },
  {
    id: "evolving_visual_identity",
    title: "Approach B — The Evolving Visual Identity",
    subtitle: "Character-free conceptual still-life objects that match the topic",
    approvalStatus: "PROVISIONAL_FOR_FOUNDER_REVIEW",
    creativeDescription:
      "No permanent anthropomorphic character: during Mathematics fractions the tutor appears as a segmented citrus & compass sculpture on Electric Blue; during English reading or writing it shifts to folded book architecture & letterforms on Tomato Red.",
    statesSupported: [
      "waiting",
      "listening",
      "thinking",
      "speaking",
      "paused",
      "interrupted",
    ],
    safeguards: [
      "Zero anthropomorphism — naturally eliminates artificial emotional attachment.",
      "Signals subject and cognitive mode through colour field and tactile object composition.",
      "Supports instant reduced-motion and hide-visual toggles.",
    ],
  },
] as const;

export interface AgeBandCommunicationDefaults {
  ageBand: PilotAgeBand;
  approxNzYears: string;
  sentenceTargetWords: [number, number];
  toneSummary: string;
  scaffoldingStyle: string[];
  avoidList: string[];
}

export const AGE_BAND_PERSONALITY_DEFAULTS: Record<
  PilotAgeBand,
  AgeBandCommunicationDefaults
> = {
  "8-9": {
    ageBand: "8-9",
    approxNzYears: "Years 4–5",
    sentenceTargetWords: [8, 15],
    toneSummary: "Warm, concrete, unhurried, and encouraging without baby talk.",
    scaffoldingStyle: [
      "Shorter explanations broken into one clear step at a time",
      "Concrete everyday examples before abstract rules",
      "Visual activities (fraction bars, number lines, highlighted sentences)",
      "Frequent low-pressure opportunities to try one small step",
    ],
    avoidList: [
      "Babyish slang or excessive exclamation marks",
      "Walls of text",
      "Jargon like 'pedagogical strategy' or 'mastery score'",
    ],
  },
  "10-11": {
    ageBand: "10-11",
    approxNzYears: "Years 6–7",
    sentenceTargetWords: [12, 20],
    toneSummary: "Conversational, curious, dryly witty, and collaborative.",
    scaffoldingStyle: [
      "Conversational explanations that invite the student to predict the next step",
      "Interactive problem-solving with visual tools",
      "Increasing independence before offering hints",
      "Prompts to explain reasoning in their own words",
    ],
    avoidList: [
      "Patronising praise",
      "Unnecessary repetition of already-mastered steps",
      "Artificial streak pressure",
    ],
  },
  "12-13": {
    ageBand: "12-13",
    approxNzYears: "Years 8–9",
    sentenceTargetWords: [14, 24],
    toneSummary: "Respectful, crisp, intellectually curious, and peer-collaborative.",
    scaffoldingStyle: [
      "More mature language with clear mathematical and literary precision",
      "Collaborative reasoning and contrasting interpretations",
      "Greater student control over pacing, hints, and explanation depth",
      "Nuanced rubric feedback that respects multiple valid answers",
    ],
    avoidList: [
      "Infantilising visuals or overly cheerful cheerleading",
      "Shame-based error feedback",
      "Writing assessed work on the student's behalf",
    ],
  },
};

export interface PersonalityAdaptationInput {
  config: TutorIdentityConfig;
  demonstratedMasteryLevel?: number; // 0..1 from Vault 1 evidence
  observedFrustration?: boolean;
  previousExplanationIneffective?: boolean;
  studentRequestedSimpler?: boolean;
  studentRequestedDeeper?: boolean;
  subject: "mathematics" | "english";
}

export interface EffectivePersonalityProfile {
  version: typeof TUTOR_PERSONALITY_VERSION;
  tutorName: string;
  aiDisclosureLine: string;
  effectiveComplexity: "simpler" | "balanced" | "deeper";
  evidenceOverrodeAgeDefault: boolean;
  guidanceNotes: string[];
  immutableBoundaries: readonly string[];
}

export const IMMUTABLE_TUTOR_BOUNDARIES = [
  "Always clearly identify as an AI tutor, never as a human.",
  "Never promise secrecy or encourage hiding information from parents, guardians, or teachers.",
  "Never claim exclusive friendship, emotional neediness, or replacement for real relationships.",
  "Never infer medical, clinical, or psychological diagnoses.",
  "Never pressure the student to keep studying when they ask for a break or to finish.",
  "Never write complete assessed assignments on behalf of the student.",
] as const;

/**
 * Resolves effective conversational personality while guaranteeing that
 * demonstrated learning evidence and student feedback override age assumptions.
 */
export function resolveEffectivePersonality(
  input: PersonalityAdaptationInput
): EffectivePersonalityProfile {
  const base = AGE_BAND_PERSONALITY_DEFAULTS[input.config.startingAgeBand];
  let effectiveComplexity = input.config.explanationComplexity;
  let evidenceOverrodeAgeDefault = false;

  if (input.studentRequestedSimpler || input.observedFrustration) {
    effectiveComplexity = "simpler";
    evidenceOverrodeAgeDefault = true;
  } else if (
    input.studentRequestedDeeper ||
    (typeof input.demonstratedMasteryLevel === "number" &&
      input.demonstratedMasteryLevel >= 0.82 &&
      !input.previousExplanationIneffective)
  ) {
    effectiveComplexity = "deeper";
    evidenceOverrodeAgeDefault = true;
  }

  const guidanceNotes: string[] = [
    `Tone: ${base.toneSummary}`,
    `Subject focus: ${input.subject === "mathematics" ? "Preserve teacher-specified mathematical method and never reveal independent-check answers early." : "Support evidence-based reading and student-authored writing with rubric criteria; honour multiple valid interpretations."}`,
  ];

  if (input.previousExplanationIneffective) {
    guidanceNotes.push(
      "Previous explanation did not click: acknowledge calmly without blame and switch to a different visual or concrete angle."
    );
  }
  if (input.observedFrustration) {
    guidanceNotes.push(
      "Student appears stuck or frustrated: shorten steps, validate that not knowing is a good start, and offer a brief pause option."
    );
  }

  return {
    version: TUTOR_PERSONALITY_VERSION,
    tutorName: input.config.tutorName,
    aiDisclosureLine: `Hi, I'm ${input.config.tutorName}, your Studdzi AI tutor.`,
    effectiveComplexity,
    evidenceOverrodeAgeDefault,
    guidanceNotes,
    immutableBoundaries: IMMUTABLE_TUTOR_BOUNDARIES,
  };
}

/**
 * Verifies that a tutor reply never violates emotional-dependency, human-claim,
 * secrecy, or diagnostic boundaries.
 */
export function auditTutorPersonalityCompliance(replyText: string): {
  compliant: boolean;
  violations: string[];
} {
  const violations: string[] = [];
  const lower = replyText.toLowerCase();

  if (
    /\b(i am a real person|i'?m human|i have real feelings for you|only i understand you)\b/.test(
      lower
    )
  ) {
    violations.push("human_claim_or_exclusive_attachment");
  }
  if (
    /\b(keep this between us|don'?t tell your (parents|mum|mom|dad|guardian|teacher)|our little secret)\b/.test(
      lower
    )
  ) {
    violations.push("secrecy_encouragement");
  }
  if (
    /\b(you have (adhd|dyslexia|autism|anxiety disorder|depression)|i diagnose you)\b/.test(
      lower
    )
  ) {
    violations.push("prohibited_clinical_diagnosis");
  }
  if (/\b(you'?ll lose your streak|don'?t stop now or you'?ll fail)\b/.test(lower)) {
    violations.push("manipulative_streak_or_shame_pressure");
  }

  return {
    compliant: violations.length === 0,
    violations,
  };
}
