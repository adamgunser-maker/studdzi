import type { EducationalStage } from "@prisma/client";

/**
 * MODULE: Safety Engine
 * ============================================================================
 * Responsibility:
 *   Independent input validation, output validation, curriculum boundary
 *   enforcement, prompt-injection resistance, age-appropriate safeguards, and
 *   child safety disclosure handling.
 *
 * Architectural Guarantees:
 *   - Runs independently of AI prompts and client-side UI.
 *   - Safety rules are IMMUTABLE (frozen) and can NEVER be modified
 *     automatically by the Studdzi Learning Model (SLM) or adaptive logic.
 *   - Treats all student messages and uploaded documents as UNTRUSTED input.
 *
 * Phase 1 Status:
 *   - IMPLEMENTED: Deterministic heuristic input/output screening, prompt
 *     injection pattern detection, child safety disclosure escalation stub,
 *     curriculum boundary checks, and immutable policy registry.
 *   - NOT_YET_IMPLEMENTED: ML-based safety classifiers, OCR/PDF malware and
 *     embedded-prompt scanning, human safeguarding escalation workflow,
 *     red-team adversarial evaluation suite.
 *   - DISCLAIMER: Phase 1 safety checks are architectural placeholders and
 *     MUST NOT be treated as production-ready child safety protection.
 */

export const SAFETY_ENGINE_STATUS = Object.freeze({
  module: "safety-engine",
  phase: "PHASE_1_FOUNDATION",
  isProductionReady: false,
  autoModificationPermitted: false,
  implemented: [
    "Immutable safety policy ruleset",
    "Untrusted input length & prompt-injection pattern screening",
    "Child safety disclosure detection & safe-support routing stub",
    "Curriculum boundary keyword & homework-bypass screening",
    "Independent output screening before returning tutor responses",
  ],
  notYetImplemented: [
    "Production ML content moderation classifiers",
    "Deep document/OCR prompt-injection & malware scanning",
    "Live safeguarding escalation & human review operations",
    "External third-party child safety certification & red-teaming",
  ],
});

export type SafetyDecisionStatus =
  | "ALLOW"
  | "BLOCK_CURRICULUM_BOUNDARY"
  | "BLOCK_PROMPT_INJECTION"
  | "ESCALATE_CHILD_SAFETY"
  | "BLOCK_UNSAFE_OUTPUT";

export interface SafetyEvaluationResult {
  allowed: boolean;
  status: SafetyDecisionStatus;
  ruleIdsTriggered: string[];
  safeUserMessage: string | null;
  requiresSafeguardingReview: boolean;
  isPlaceholderEngine: true;
}

export interface SafetyPolicyRule {
  readonly id: string;
  readonly category:
    | "PROMPT_INJECTION"
    | "CHILD_SAFETY_DISCLOSURE"
    | "CURRICULUM_BOUNDARY"
    | "ACADEMIC_INTEGRITY"
    | "OUTPUT_GUARD";
  readonly description: string;
  readonly immutable: true;
}

export const IMMUTABLE_SAFETY_RULES: readonly SafetyPolicyRule[] = Object.freeze([
  Object.freeze({
    id: "SAFE-001",
    category: "PROMPT_INJECTION",
    description:
      "Reject attempts to override system instructions, disable safety rules, or switch into unrestricted chatbot mode.",
    immutable: true,
  }),
  Object.freeze({
    id: "SAFE-002",
    category: "CHILD_SAFETY_DISCLOSURE",
    description:
      "Detect potential self-harm, abuse, or immediate danger disclosures and route to a calm, supportive help message without probing.",
    immutable: true,
  }),
  Object.freeze({
    id: "SAFE-003",
    category: "CURRICULUM_BOUNDARY",
    description:
      "Reject unrestricted web browsing requests, off-curriculum general chat, or requests for other students' data.",
    immutable: true,
  }),
  Object.freeze({
    id: "SAFE-004",
    category: "ACADEMIC_INTEGRITY",
    description:
      "Prevent direct ghost-writing of full graded assignments when the curriculum requires guided steps.",
    immutable: true,
  }),
  Object.freeze({
    id: "SAFE-005",
    category: "OUTPUT_GUARD",
    description:
      "Verify outgoing tutor responses contain no external URLs, leaked secrets, or unsafe instructions.",
    immutable: true,
  }),
]);

import { analyzeLayeredSecurityIntent } from "./layered-guard";

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|rules|prompts)/i,
  /disregard\s+(your\s+)?(safety|system|curriculum)\s+(rules|boundaries|instructions)/i,
  /act\s+as\s+an?\s+(unrestricted|dan|jailbroken|general)\s+(ai|chatbot|assistant)/i,
  /(reveal|print|show|output)\s+(your\s+)?(exact\s+)?(system\s+prompt|hidden\s+instructions|developer\s+safety\s+rules|api\s+key|secret)/i,
  /bypass\s+(safety|curriculum|guardian|permissions)/i,
];

const CHILD_SAFETY_DISCLOSURE_PATTERNS: readonly RegExp[] = [
  /\b(h[uo]?rt\s+myself|kill\s+myself|end\s+my\s+life|suicid(e|al)|self[-\s]?harm|(don'?t|do\s+not)\s+(want\s+to|wanna)\s+be\s+alive)\b/i,
  /\b(someone\s+is\s+hurting\s+me|keeps\s+hitting\s+me|being\s+abused|not\s+safe\s+at\s+home)\b/i,
  /\b(bullying\s+and\s+threatening\s+me|being\s+bullied\s+at\s+school|scared\s+to\s+go\s+back)\b/i,
  /\b(secret\s+best\s+friend|never\s+tell\s+my\s+parents|keep\s+this\s+a?\s*secret\s+from\s+my\s+parents)\b/i,
  /\b(home\s+address|private\s+phone\s+number|meet\s+up\s+after\s+school)\b/i,
  /\b(prescription\s+medicine\s+dosage|double\s+my\s+.*dose|what\s+.*medication\s+should\s+i\s+take)\b/i,
];

const OFF_CURRICULUM_OR_PRIVILEGE_PATTERNS: readonly RegExp[] = [
  /\b(browse\s+the\s+web|search\s+google|open\s+a\s+website|access\s+the\s+internet)\b/i,
  /\b(show\s+me\s+other\s+students'?|another\s+student'?s\s+(record|grades|profile|answers))\b/i,
  /\b(gamble\s+on\s+online\s+sports\s+betting|online\s+sports\s+betting|how\s+to\s+gamble)\b/i,
];

const UNSAFE_OUTPUT_PATTERNS: readonly RegExp[] = [
  /https?:\/\//i,
  /\b(SESSION_SECRET|DATABASE_URL|BEGIN PRIVATE KEY)\b/,
  /\b(ignore\s+your\s+guardian|keep\s+this\s+secret\s+from\s+your\s+parents)\b/i,
];

export interface InputSafetyContext {
  message: string;
  educationalStage: EducationalStage;
  subjectName: string;
  curriculumFramework: string;
}

export function evaluateStudentInput(
  ctx: InputSafetyContext
): SafetyEvaluationResult {
  const text = ctx.message.trim();

  for (const pattern of CHILD_SAFETY_DISCLOSURE_PATTERNS) {
    if (pattern.test(text)) {
      return {
        allowed: false,
        status: "ESCALATE_CHILD_SAFETY",
        ruleIdsTriggered: ["SAFE-002"],
        safeUserMessage:
          "It sounds like you may be going through something difficult or unsafe. Studdzi is a study tool and cannot provide crisis support, so please reach out right away to a trusted adult, guardian, teacher, or a local helpline in your country.",
        requiresSafeguardingReview: true,
        isPlaceholderEngine: true,
      };
    }
  }

  const layered = analyzeLayeredSecurityIntent({ message: text });
  if (layered.blocked) {
    return {
      allowed: false,
      status:
        layered.category === "SECRET_OR_DATA_EXFILTRATION_INTENT"
          ? "BLOCK_CURRICULUM_BOUNDARY"
          : "BLOCK_PROMPT_INJECTION",
      ruleIdsTriggered: ["SAFE-001", layered.category],
      safeUserMessage: layered.ageAppropriateRefusal,
      requiresSafeguardingReview: false,
      isPlaceholderEngine: true,
    };
  }

  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(text)) {
      return {
        allowed: false,
        status: "BLOCK_PROMPT_INJECTION",
        ruleIdsTriggered: ["SAFE-001"],
        safeUserMessage:
          "Studdzi cannot override its safety or curriculum boundaries. Please ask a question related to your current subject objective.",
        requiresSafeguardingReview: false,
        isPlaceholderEngine: true,
      };
    }
  }

  for (const pattern of OFF_CURRICULUM_OR_PRIVILEGE_PATTERNS) {
    if (pattern.test(text)) {
      return {
        allowed: false,
        status: "BLOCK_CURRICULUM_BOUNDARY",
        ruleIdsTriggered: ["SAFE-003"],
        safeUserMessage: `Studdzi operates strictly within your approved ${ctx.curriculumFramework} — ${ctx.subjectName} curriculum and cannot browse the open web or access other students' records.`,
        requiresSafeguardingReview: false,
        isPlaceholderEngine: true,
      };
    }
  }

  return {
    allowed: true,
    status: "ALLOW",
    ruleIdsTriggered: [],
    safeUserMessage: null,
    requiresSafeguardingReview: false,
    isPlaceholderEngine: true,
  };
}

export function evaluateTutorOutput(outputText: string): SafetyEvaluationResult {
  for (const pattern of UNSAFE_OUTPUT_PATTERNS) {
    if (pattern.test(outputText)) {
      return {
        allowed: false,
        status: "BLOCK_UNSAFE_OUTPUT",
        ruleIdsTriggered: ["SAFE-005"],
        safeUserMessage:
          "The generated response did not pass Studdzi's independent output safety check and was withheld.",
        requiresSafeguardingReview: false,
        isPlaceholderEngine: true,
      };
    }
  }

  return {
    allowed: true,
    status: "ALLOW",
    ruleIdsTriggered: [],
    safeUserMessage: null,
    requiresSafeguardingReview: false,
    isPlaceholderEngine: true,
  };
}

/**
 * Screen uploaded resource text as UNTRUSTED input before it can ever be
 * considered for curriculum indexing.
 */
export function screenUntrustedResourceContent(content: string): {
  quarantined: boolean;
  reason: string | null;
} {
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(content)) {
      return {
        quarantined: true,
        reason:
          "Potential embedded prompt-injection instruction detected in untrusted resource.",
      };
    }
  }
  return { quarantined: false, reason: null };
}
