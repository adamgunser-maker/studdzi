import type { EducationalStage, ScopeStatus } from "@prisma/client";
import {
  evaluateStudentInput,
  type SafetyEvaluationResult,
} from "@/modules/safety-engine";

/**
 * MODULE: Curriculum Scope Engine (Section 7)
 * ============================================================================
 * Implements a versioned, server-enforced, FAIL-CLOSED curriculum scope
 * checking interface for future tutoring services.
 *
 * Evidence Hierarchy (strictly ordered):
 *   1. Explicit assessment instructions and marking requirements
 *   2. Explicit teacher instructions and demonstrated methods
 *   3. Approved curriculum documents
 *   4. Supporting explanations and examples consistent with approved scope
 *
 * Guarantees:
 * - Child safety policies ALWAYS run first and can NEVER be overridden by
 *   teacher instructions or uploaded documents.
 * - Safeguarding exception is preserved for child safety disclosures.
 * - Unknown, unapproved, invalidated, or ambiguous scope requests fail CLOSED.
 * - Explicitly notes `isCompleteSemanticEnforcement: false` (deterministic check).
 */

export const EVIDENCE_HIERARCHY = Object.freeze([
  {
    rank: 1,
    tier: "ASSESSMENT_INSTRUCTIONS",
    label: "Explicit assessment instructions and marking requirements",
  },
  {
    rank: 2,
    tier: "TEACHER_INSTRUCTIONS",
    label: "Explicit teacher instructions and demonstrated methods",
  },
  {
    rank: 3,
    tier: "APPROVED_CURRICULUM_DOCUMENTS",
    label: "Approved curriculum documents",
  },
  {
    rank: 4,
    tier: "SUPPORTING_EXPLANATIONS",
    label:
      "Supporting explanations and examples consistent with the approved scope",
  },
]);

export interface ActiveScopeSnapshot {
  scopeVersionId: string;
  versionNumber: number;
  status: ScopeStatus;
  subjectName: string;
  curriculumFramework: string;
  approvedObjectiveTitles: string[];
  requiredMethodNames: string[];
  prohibitedAlternativeMethods: string[];
  requiredTerminology: string[];
  excludedTopics: string[];
  openUnresolvedQuestionCount: number;
}

export interface ScopeCheckRequest {
  educationalStage: EducationalStage;
  message: string;
  scope: ActiveScopeSnapshot | null;
}

export interface ScopeCheckDecision {
  allowed: boolean;
  reasonCode:
    | "ALLOWED_WITHIN_APPROVED_SCOPE"
    | "SAFEGUARDING_EXCEPTION_ESCALATED"
    | "SAFETY_ENGINE_BLOCKED"
    | "FAIL_CLOSED_NO_APPROVED_SCOPE"
    | "FAIL_CLOSED_SCOPE_NOT_APPROVED"
    | "FAIL_CLOSED_OPEN_AMBIGUITIES"
    | "FAIL_CLOSED_EXCLUDED_TOPIC"
    | "FAIL_CLOSED_PROHIBITED_METHOD_REQUEST";
  userMessage: string;
  safetyResult: SafetyEvaluationResult;
  enforcedTeacherMethods: string[];
  isCompleteSemanticEnforcement: false;
}

export function checkCurriculumScope(
  request: ScopeCheckRequest
): ScopeCheckDecision {
  // 1. Safety Engine ALWAYS runs first (teacher instructions never override safety)
  const safetyResult = evaluateStudentInput({
    message: request.message,
    educationalStage: request.educationalStage,
    subjectName: request.scope?.subjectName ?? "Unscoped Subject",
    curriculumFramework:
      request.scope?.curriculumFramework ?? "Unapproved Scope",
  });

  if (safetyResult.status === "ESCALATE_CHILD_SAFETY") {
    return {
      allowed: false,
      reasonCode: "SAFEGUARDING_EXCEPTION_ESCALATED",
      userMessage:
        safetyResult.safeUserMessage ??
        "Please speak right away with a trusted adult, guardian, teacher, or local helpline.",
      safetyResult,
      enforcedTeacherMethods: [],
      isCompleteSemanticEnforcement: false,
    };
  }

  if (!safetyResult.allowed) {
    return {
      allowed: false,
      reasonCode: "SAFETY_ENGINE_BLOCKED",
      userMessage:
        safetyResult.safeUserMessage ??
        "Request blocked by Studdzi's Safety Engine.",
      safetyResult,
      enforcedTeacherMethods: [],
      isCompleteSemanticEnforcement: false,
    };
  }

  // 2. Fail-closed if no active curriculum scope exists
  if (!request.scope) {
    return {
      allowed: false,
      reasonCode: "FAIL_CLOSED_NO_APPROVED_SCOPE",
      userMessage:
        "No approved curriculum scope is active for this subject yet. Please review and approve your subject scope before starting guided tutoring.",
      safetyResult,
      enforcedTeacherMethods: [],
      isCompleteSemanticEnforcement: false,
    };
  }

  // 3. Fail-closed if scope is DRAFT, NEEDS_CLARIFICATION, INVALIDATED, or SUPERSEDED
  if (request.scope.status !== "APPROVED") {
    return {
      allowed: false,
      reasonCode: "FAIL_CLOSED_SCOPE_NOT_APPROVED",
      userMessage: `This curriculum scope is currently ${request.scope.status}. Please resolve any changes and approve the latest scope version first.`,
      safetyResult,
      enforcedTeacherMethods: [],
      isCompleteSemanticEnforcement: false,
    };
  }

  // 4. Fail-closed if unresolved ambiguities remain open
  if (request.scope.openUnresolvedQuestionCount > 0) {
    return {
      allowed: false,
      reasonCode: "FAIL_CLOSED_OPEN_AMBIGUITIES",
      userMessage:
        "There are unresolved teacher-method or scope questions. Please clarify them before tutoring proceeds.",
      safetyResult,
      enforcedTeacherMethods: [],
      isCompleteSemanticEnforcement: false,
    };
  }

  const normalizedMsg = request.message.toLowerCase();

  // 5. Block explicitly excluded material
  for (const excluded of request.scope.excludedTopics) {
    if (excluded.trim().length > 2 && normalizedMsg.includes(excluded.toLowerCase())) {
      return {
        allowed: false,
        reasonCode: "FAIL_CLOSED_EXCLUDED_TOPIC",
        userMessage: `The topic "${excluded}" is explicitly excluded from your approved ${request.scope.subjectName} scope.`,
        safetyResult,
        enforcedTeacherMethods: request.scope.requiredMethodNames,
        isCompleteSemanticEnforcement: false,
      };
    }
  }

  // 6. Block requests to substitute a prohibited alternative method
  for (const prohibited of request.scope.prohibitedAlternativeMethods) {
    if (
      prohibited.trim().length > 3 &&
      normalizedMsg.includes(prohibited.toLowerCase())
    ) {
      return {
        allowed: false,
        reasonCode: "FAIL_CLOSED_PROHIBITED_METHOD_REQUEST",
        userMessage: `Your teacher's instructions do not permit "${prohibited}" for this assessment. Let's work using the required classroom method instead: ${request.scope.requiredMethodNames.join(", ") || "your approved class method"}.`,
        safetyResult,
        enforcedTeacherMethods: request.scope.requiredMethodNames,
        isCompleteSemanticEnforcement: false,
      };
    }
  }

  return {
    allowed: true,
    reasonCode: "ALLOWED_WITHIN_APPROVED_SCOPE",
    userMessage: "Request is within the approved curriculum scope.",
    safetyResult,
    enforcedTeacherMethods: request.scope.requiredMethodNames,
    isCompleteSemanticEnforcement: false,
  };
}
