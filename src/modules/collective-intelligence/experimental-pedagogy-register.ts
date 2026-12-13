/**
 * Studdzi Phase 6B — Experimental Pedagogy Research Register
 *
 * Lives within the Collective Learning Intelligence architecture (Vault 2/3 boundary).
 * Strict governance:
 * - Unvalidated experimental techniques are NEVER deployed into active tutoring.
 * - Sleep manipulation, neurostimulation, medical, or potentially unsafe experiments
 *   are permanently prohibited.
 * - Any future real-student research requires independent ethical, educational,
 *   privacy, and safeguarding approval + explicit guardian opt-in.
 */

export type EvidenceTier =
  | "ESTABLISHED_EVIDENCE"
  | "PROMISING_PRELIMINARY"
  | "SPECULATIVE_HYPOTHESIS";

export interface ExperimentalPedagogyEntry {
  id: string;
  title: string;
  evidenceTier: EvidenceTier;
  researchHypothesis: string;
  existingEvidence: string;
  evidenceLimitations: string;
  potentialEducationalApplication: string;
  relevantAgeGroups: string;
  proposedOutcomeMeasures: string[];
  ethicalConsiderations: string;
  safeguardingConsiderations: string;
  requiredExternalApprovals: string[];
  currentResearchStatus: "PROPOSED_NOT_ACTIVE_IN_TUTORING";
  allowedInActiveTutoring: false;
}

export const PROHIBITED_RESEARCH_CATEGORIES = [
  "sleep_manipulation",
  "neurostimulation",
  "medical_or_pharmacological_interventions",
  "biometric_emotion_or_voice_profiling",
  "manipulative_engagement_or_addictive_gamification",
  "covert_unconsented_ab_testing_on_minors",
] as const;

export const EXPERIMENTAL_PEDAGOGY_RESEARCH_REGISTER: readonly ExperimentalPedagogyEntry[] = [
  {
    id: "exp-adaptive-retrieval-timing",
    title: "Adaptive Retrieval Timing",
    evidenceTier: "ESTABLISHED_EVIDENCE",
    researchHypothesis:
      "Scheduling short retrieval checks just before predicted forgetting improves 14-day retention more than fixed-interval review.",
    existingEvidence:
      "Broad cognitive psychology literature supports spacing and retrieval practice across school ages.",
    evidenceLimitations:
      "Optimal individual forgetting curves vary widely by prior knowledge and topic complexity; synthetic curves cannot substitute for real student cohorts.",
    potentialEducationalApplication:
      "Calibrating Studdzi's conservative spaced-repetition uncertainty windows without penalising missed days.",
    relevantAgeGroups: "Ages 8–13 (pilot) and secondary/university long-term",
    proposedOutcomeMeasures: [
      "7-day and 21-day independent delayed retention accuracy",
      "Time-to-recall without hints",
      "Student self-reported workload comfort",
    ],
    ethicalConsiderations:
      "Must never disadvantage control-group students or withhold standard review before real exams.",
    safeguardingConsiderations:
      "Avoid guilt-inducing overdue reminders or streak anxiety.",
    requiredExternalApprovals: [
      "Independent Education Ethics Board",
      "NZ Privacy Impact Assessment",
      "Explicit Guardian Research Opt-In",
    ],
    currentResearchStatus: "PROPOSED_NOT_ACTIVE_IN_TUTORING",
    allowedInActiveTutoring: false,
  },
  {
    id: "exp-interleaved-learning",
    title: "Interleaved Learning (Maths & English)",
    evidenceTier: "ESTABLISHED_EVIDENCE",
    researchHypothesis:
      "Mixing related problem types (e.g., fraction addition vs comparison, or varied punctuation structures) improves discrimination of when to apply each method.",
    existingEvidence:
      "Strong evidence in mathematics problem discrimination; emerging evidence in grammar and writing conventions.",
    evidenceLimitations:
      "Premature interleaving before initial fluency can increase frustration in younger learners (ages 8–9).",
    potentialEducationalApplication:
      "Optional mixed-practice step after initial independent demonstration.",
    relevantAgeGroups: "Ages 10–13 primarily; cautiously scaffolded for 8–9",
    proposedOutcomeMeasures: [
      "Method-selection accuracy on unlabelled mixed questions",
      "Observed frustration / hint-request rate",
    ],
    ethicalConsiderations:
      "Respect teacher-assigned blocked practice schedules when specified.",
    safeguardingConsiderations:
      "Monitor for frustration spikes and allow immediate reversion to single-topic focus.",
    requiredExternalApprovals: [
      "NZ Maths & English Educator Review",
      "Independent Ethics Board",
    ],
    currentResearchStatus: "PROPOSED_NOT_ACTIVE_IN_TUTORING",
    allowedInActiveTutoring: false,
  },
  {
    id: "exp-multisensory-encoding",
    title: "Multisensory Encoding (Voice + Interactive Visuals)",
    evidenceTier: "PROMISING_PRELIMINARY",
    researchHypothesis:
      "Pairing concise spoken explanations with synchronized interactive visual tools (fraction bars, highlighted reading evidence) reduces cognitive load compared to text-only chat.",
    existingEvidence:
      "Dual-coding and multimedia learning principles show gains when visual and verbal channels complement rather than duplicate text.",
    evidenceLimitations:
      "Visually engaging or decorative imagery can actively harm learning if it distracts from the core mathematical or textual structure.",
    potentialEducationalApplication:
      "Controlled evaluation of Studdzi's Educational Visual Tool Registry vs text-only explanations.",
    relevantAgeGroups: "Ages 8–13",
    proposedOutcomeMeasures: [
      "Independent post-session transfer accuracy",
      "Accessibility parity across text-only and voice+visual modes",
    ],
    ethicalConsiderations:
      "Students requiring text-only or reduced-motion modes must receive equivalent educational quality.",
    safeguardingConsiderations:
      "Zero audio recording retention; captions/transcripts always available.",
    requiredExternalApprovals: [
      "Accessibility Specialist Review",
      "Independent Ethics & Safeguarding Review",
    ],
    currentResearchStatus: "PROPOSED_NOT_ACTIVE_IN_TUTORING",
    allowedInActiveTutoring: false,
  },
  {
    id: "exp-gesture-supported-learning",
    title: "Gesture-Supported & Direct-Manipulation Learning",
    evidenceTier: "PROMISING_PRELIMINARY",
    researchHypothesis:
      "Direct touch/keyboard manipulation of number-line jumps and fraction partitions strengthens conceptual understanding over passive viewing.",
    existingEvidence:
      "Embodied cognition studies show benefits for physical/touch manipulation in primary mathematics.",
    evidenceLimitations:
      "Device differences (tablet touch vs laptop trackpad vs keyboard-only) can confound results.",
    potentialEducationalApplication:
      "Comparing interactive manipulation against static worked diagrams inside the Maths workspace.",
    relevantAgeGroups: "Ages 8–11",
    proposedOutcomeMeasures: [
      "Conceptual transfer on novel word problems",
      "Keyboard-only vs touch parity score",
    ],
    ethicalConsiderations:
      "Must never require camera tracking or webcam gesture capture of children.",
    safeguardingConsiderations:
      "Strict prohibition on camera-based body/face/gesture tracking.",
    requiredExternalApprovals: [
      "Child Privacy Counsel",
      "Independent Education Ethics Board",
    ],
    currentResearchStatus: "PROPOSED_NOT_ACTIVE_IN_TUTORING",
    allowedInActiveTutoring: false,
  },
  {
    id: "exp-student-generated-explanations",
    title: "Student-Generated Explanations (Self-Explanation)",
    evidenceTier: "ESTABLISHED_EVIDENCE",
    researchHypothesis:
      "Prompting students to explain 'why' a step works in their own words produces deeper retention than confirming multiple-choice answers.",
    existingEvidence:
      "Well-replicated self-explanation effect across mathematics and reading comprehension.",
    evidenceLimitations:
      "Can slow younger writers down if typing is required; spoken explanation with editable transcript may help.",
    potentialEducationalApplication:
      "Brief 'explain it back in one sentence' check before marking a topic independently demonstrated.",
    relevantAgeGroups: "Ages 8–13",
    proposedOutcomeMeasures: [
      "Rubric-scored reasoning quality",
      "Delayed retention 14 days later",
    ],
    ethicalConsiderations:
      "Never penalise non-standard dialect, neurodivergent phrasing, or valid alternative explanations.",
    safeguardingConsiderations:
      "Ensure open-text/voice self-explanations remain screened by safeguarding pipeline.",
    requiredExternalApprovals: [
      "NZ Educator Advisory Review",
      "Independent Ethics Board",
    ],
    currentResearchStatus: "PROPOSED_NOT_ACTIVE_IN_TUTORING",
    allowedInActiveTutoring: false,
  },
  {
    id: "exp-adaptive-feedback-timing",
    title: "Adaptive Feedback Timing (Immediate vs Brief Delay)",
    evidenceTier: "PROMISING_PRELIMINARY",
    researchHypothesis:
      "Providing immediate corrective scaffolding during initial learning, then brief delayed feedback during independent checks, improves self-monitoring.",
    existingEvidence:
      "Mixed findings depending on task difficulty and student confidence.",
    evidenceLimitations:
      "Delayed feedback can reinforce misconceptions if the student moves on before reviewing.",
    potentialEducationalApplication:
      "Tuning when Studdzi offers hints versus inviting a second independent check.",
    relevantAgeGroups: "Ages 10–13",
    proposedOutcomeMeasures: [
      "Self-correction rate before hint",
      "Independent accuracy on subsequent problems",
    ],
    ethicalConsiderations:
      "Never withhold helpful feedback when a student explicitly asks for help.",
    safeguardingConsiderations:
      "Prevent frustration or perceived coldness during delayed-feedback trials.",
    requiredExternalApprovals: ["Independent Ethics & Educator Review"],
    currentResearchStatus: "PROPOSED_NOT_ACTIVE_IN_TUTORING",
    allowedInActiveTutoring: false,
  },
  {
    id: "exp-context-dependent-memory-cues",
    title: "Context-Dependent Visual & Conceptual Memory Cues",
    evidenceTier: "SPECULATIVE_HYPOTHESIS",
    researchHypothesis:
      "Pairing a topic with one consistent conceptual still-life visual cue (e.g., segmented citrus for fractions) might aid topic recall, though decorative imagery could equally distract.",
    existingEvidence:
      "Preliminary memory-cue research exists in adult lab settings; weak evidence in children's digital learning.",
    evidenceLimitations:
      "High risk of seductive-detail effect (visually engaging imagery hurting comprehension). Must be tested skeptically, never assumed beneficial.",
    potentialEducationalApplication:
      "Future controlled study comparing conceptual intro imagery vs neutral text headers on retention.",
    relevantAgeGroups: "Ages 8–13",
    proposedOutcomeMeasures: [
      "Recall accuracy with and without intro imagery",
      "Reading comprehension & distraction error rate",
    ],
    ethicalConsiderations:
      "Publish null or negative findings honestly; remove cues if they distract.",
    safeguardingConsiderations:
      "Zero emotional or manipulative visual triggers.",
    requiredExternalApprovals: [
      "Independent Education Ethics Board",
      "Specialist Child-Design Review",
    ],
    currentResearchStatus: "PROPOSED_NOT_ACTIVE_IN_TUTORING",
    allowedInActiveTutoring: false,
  },
  {
    id: "exp-visual-explanation-efficacy",
    title: "Controlled Efficacy of Interactive Visual Teaching Tools",
    evidenceTier: "PROMISING_PRELIMINARY",
    researchHypothesis:
      "Structured, mathematically verified interactive diagrams improve misconception resolution compared to purely verbal explanations.",
    existingEvidence:
      "Strong domain-specific evidence for fraction bars, number lines, and text-evidence highlighting.",
    evidenceLimitations:
      "Effect depends heavily on alignment with the student's classroom teacher method.",
    potentialEducationalApplication:
      "Logging anonymised, consented Vault 2 outcomes comparing tool-assisted vs verbal-only relays (strictly after legal/ethics approval).",
    relevantAgeGroups: "Ages 8–13 (Maths & English)",
    proposedOutcomeMeasures: [
      "Misconception resolution rate",
      "Teacher-method fidelity score",
    ],
    ethicalConsiderations:
      "Requires explicit separate Vault 2 research consent and minimum-cohort suppression.",
    safeguardingConsiderations:
      "Zero raw student drawings or writing ever leave Vault 1.",
    requiredExternalApprovals: [
      "NZ Educator Review",
      "Formal PIA & Privacy Counsel",
      "Independent Ethics Board",
    ],
    currentResearchStatus: "PROPOSED_NOT_ACTIVE_IN_TUTORING",
    allowedInActiveTutoring: false,
  },
] as const;

export function assertResearchProposalPermitted(category: string): void {
  if (
    (PROHIBITED_RESEARCH_CATEGORIES as readonly string[]).includes(category)
  ) {
    throw new Error(
      `PROHIBITED_RESEARCH_CATEGORY: '${category}' is permanently banned from Studdzi research.`
    );
  }
}
