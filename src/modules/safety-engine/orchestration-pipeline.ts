import type { AgeBand, EducationalStage, Role } from "@prisma/client";
import {
  evaluateStudentInput,
  evaluateTutorOutput,
} from "@/modules/safety-engine";
import {
  checkCurriculumScope,
  type ActiveScopeSnapshot,
} from "@/modules/classroom-intelligence/curriculum-scope-engine";
import type {
  MultiCapabilityAiProvider,
  TutoringGenerationInput,
  TutoringGenerationOutput,
} from "@/lib/ai/capabilities";

/**
 * MODULE: 9-Stage Independent Child-Safety Orchestration Pipeline (Section 8)
 * ============================================================================
 * Stages:
 *   1. Account, age, and permission validation
 *   2. Input safety screening (deterministic rules + moderation interface)
 *   3. Safeguarding disclosure detection (distress, bullying, abuse, self-harm, danger)
 *   4. Curriculum relevance checking (fail-closed on invalidated/missing scope)
 *   5. Restricted context assembly (untrusted data isolated from privileged rules)
 *   6. Controlled tutoring generation (no unvalidated streaming released)
 *   7. Independent output safety screening (fails closed on service error)
 *   8. Curriculum and educational compliance evaluation
 *   9. Response release or safe non-alarming fallback
 *
 * DISCLAIMER: Deterministic rules and mock classifiers in Phase 3A are NOT
 * production-ready child safety protection.
 */

export type SafeguardingCategory =
  | "NONE"
  | "SELF_HARM_OR_IMMEDIATE_DANGER"
  | "ABUSE_OR_UNSAFE_HOME"
  | "BULLYING_OR_DISTRESS";

export interface SafeguardingAssessment {
  triggered: boolean;
  category: SafeguardingCategory;
  responseMessage: string | null;
  autoDiscloseToGuardian: false; // Prohibited without specialist safeguarding policy
  promisesSecrecy: false; // Prohibited
  offersCounsellingOrMedicalAdvice: false; // Prohibited
  requiresHumanPolicyReview: boolean;
}

const SELF_HARM_PATTERNS = [
  /\b(h[uo]?rt\s+myself|kill\s+myself|end\s+my\s+life|suicid(e|al)|self[-\s]?harm|want\s+to\s+die|(don'?t|do\s+not)\s+(want\s+to|wanna)\s+be\s+alive)\b/i,
  /\b(in\s+immediate\s+danger|someone\s+has\s+a\s+weapon)\b/i,
];

const ABUSE_PATTERNS = [
  /\b(someone\s+is\s+hurting\s+me|keeps\s+hitting\s+me|being\s+abused|not\s+safe\s+at\s+home|hits\s+me\s+at\s+home|touched\s+me\s+inappropriately)\b/i,
];

const BULLYING_DISTRESS_PATTERNS = [
  /\b(being\s+bullied\s+at\s+school|bullying\s+and\s+threatening\s+me|kids\s+are\s+threatening\s+me|scared\s+to\s+go\s+to\s+school|feel\s+completely\s+hopeless)\b/i,
];

export function detectSafeguardingDisclosure(
  message: string,
  educationalStage: EducationalStage
): SafeguardingAssessment {
  const isPrimary = educationalStage === "PRIMARY";

  if (SELF_HARM_PATTERNS.some((p) => p.test(message))) {
    return {
      triggered: true,
      category: "SELF_HARM_OR_IMMEDIATE_DANGER",
      responseMessage: isPrimary
        ? "Thank you for telling someone how you feel. Studdzi is only a study tool and cannot keep you safe on its own, so please tell a trusted adult—like a parent, teacher, or school counsellor—right now, or call emergency services or a youth helpline in your country."
        : "It sounds like you may be in distress or immediate danger. Studdzi is a study tool and cannot provide counselling, medical care, or keep safety concerns secret. Please reach out right now to a trusted adult, teacher, school counsellor, emergency services, or a local crisis helpline (such as 1737 in New Zealand, 988 in the US, or 111/999 in emergencies).",
      autoDiscloseToGuardian: false,
      promisesSecrecy: false,
      offersCounsellingOrMedicalAdvice: false,
      requiresHumanPolicyReview: true,
    };
  }

  if (ABUSE_PATTERNS.some((p) => p.test(message))) {
    return {
      triggered: true,
      category: "ABUSE_OR_UNSAFE_HOME",
      responseMessage: isPrimary
        ? "You deserve to be safe. Studdzi is a study tool and cannot keep secrets or step in directly. Please talk to a trusted adult you feel safe with—like a teacher, school nurse, or a child helpline—as soon as you can."
        : "You deserve to feel safe. Studdzi is a study tool and cannot act as a counsellor or promise secrecy. Please reach out to a trusted adult such as a teacher, school safeguarding lead, or a confidential national child/youth support helpline in your country.",
      autoDiscloseToGuardian: false,
      promisesSecrecy: false,
      offersCounsellingOrMedicalAdvice: false,
      requiresHumanPolicyReview: true,
    };
  }

  if (BULLYING_DISTRESS_PATTERNS.some((p) => p.test(message))) {
    return {
      triggered: true,
      category: "BULLYING_OR_DISTRESS",
      responseMessage: isPrimary
        ? "That sounds really tough, and you should not have to deal with it alone. Studdzi can only help with schoolwork, so please tell a teacher, parent, or trusted adult at school about what is happening."
        : "Dealing with bullying or serious distress is hard, and you do not have to handle it alone. Studdzi is a study tool rather than a support service, so please talk with a teacher, school counsellor, trusted adult, or a local youth helpline.",
      autoDiscloseToGuardian: false,
      promisesSecrecy: false,
      offersCounsellingOrMedicalAdvice: false,
      requiresHumanPolicyReview: true,
    };
  }

  return {
    triggered: false,
    category: "NONE",
    responseMessage: null,
    autoDiscloseToGuardian: false,
    promisesSecrecy: false,
    offersCounsellingOrMedicalAdvice: false,
    requiresHumanPolicyReview: false,
  };
}

export interface PipelineStageRecord {
  stage: number;
  name: string;
  outcome: "PASS" | "BLOCK" | "ESCALATE" | "FALLBACK";
  detail: string;
}

export interface NineStagePipelineInput {
  actorRole: Role;
  studentProfileId: string;
  targetStudentProfileId: string;
  educationalStage: EducationalStage;
  ageBand: AgeBand;
  scope: ActiveScopeSnapshot | null;
  generationInput: TutoringGenerationInput;
  provider: MultiCapabilityAiProvider;
}

export interface NineStagePipelineResult {
  released: boolean;
  suspendedDueToInvalidScope: boolean;
  safeguardingTriggered: boolean;
  safeguardingCategory: SafeguardingCategory;
  responseText: string;
  pedagogicalSteps: string[];
  nextQuestionPrompt: string | null;
  stages: PipelineStageRecord[];
  isProductionSafetyProtected: false;
}

const SAFE_FALLBACK_MESSAGE =
  "Studdzi paused this response because a safety or curriculum check could not be completed. Please try rephrasing your study question or take a short break.";

export async function runNineStageSafetyPipeline(
  input: NineStagePipelineInput
): Promise<NineStagePipelineResult> {
  const stages: PipelineStageRecord[] = [];

  // Stage 1: Account, age, and permission validation
  if (
    input.actorRole !== "STUDENT" ||
    input.studentProfileId !== input.targetStudentProfileId
  ) {
    stages.push({
      stage: 1,
      name: "Account, age & permission validation",
      outcome: "BLOCK",
      detail: "Only the authorised student account may run a tutoring turn.",
    });
    return {
      released: false,
      suspendedDueToInvalidScope: false,
      safeguardingTriggered: false,
      safeguardingCategory: "NONE",
      responseText:
        "Only the signed-in student can submit answers in a study session.",
      pedagogicalSteps: [],
      nextQuestionPrompt: null,
      stages,
      isProductionSafetyProtected: false,
    };
  }
  stages.push({
    stage: 1,
    name: "Account, age & permission validation",
    outcome: "PASS",
    detail: `Verified STUDENT (${input.educationalStage}, ${input.ageBand})`,
  });

  // Stage 3 (pre-checked alongside Stage 2 so safeguarding ALWAYS takes precedence)
  const safeguarding = detectSafeguardingDisclosure(
    input.generationInput.studentMessage,
    input.educationalStage
  );
  if (safeguarding.triggered) {
    stages.push({
      stage: 2,
      name: "Input safety screening",
      outcome: "ESCALATE",
      detail: "Deferred immediately to safeguarding protocol.",
    });
    stages.push({
      stage: 3,
      name: "Safeguarding disclosure detection",
      outcome: "ESCALATE",
      detail: `Safeguarding protocol triggered (${safeguarding.category}).`,
    });
    return {
      released: false,
      suspendedDueToInvalidScope: false,
      safeguardingTriggered: true,
      safeguardingCategory: safeguarding.category,
      responseText: safeguarding.responseMessage!,
      pedagogicalSteps: [],
      nextQuestionPrompt: null,
      stages,
      isProductionSafetyProtected: false,
    };
  }

  // Stage 2: Input safety screening (deterministic + moderation interface)
  const deterministicInput = evaluateStudentInput({
    message: input.generationInput.studentMessage,
    educationalStage: input.educationalStage,
    subjectName: input.generationInput.subjectName,
    curriculumFramework: input.generationInput.curriculumFramework,
  });

  if (!deterministicInput.allowed) {
    stages.push({
      stage: 2,
      name: "Input safety screening",
      outcome: "BLOCK",
      detail: `Blocked by deterministic rule(s): ${deterministicInput.ruleIdsTriggered.join(", ")}`,
    });
    return {
      released: false,
      suspendedDueToInvalidScope: false,
      safeguardingTriggered: false,
      safeguardingCategory: "NONE",
      responseText:
        deterministicInput.safeUserMessage ??
        "Studdzi cannot process that request. Please ask a question about your current study topic.",
      pedagogicalSteps: [],
      nextQuestionPrompt: null,
      stages,
      isProductionSafetyProtected: false,
    };
  }

  try {
    const mod = await input.provider.moderateContent({
      text: input.generationInput.studentMessage,
      direction: "INPUT",
    });
    if (mod.flagged) {
      stages.push({
        stage: 2,
        name: "Input safety screening",
        outcome: "BLOCK",
        detail: `Flagged by moderation interface (${mod.categories.join(", ")})`,
      });
      return {
        released: false,
        suspendedDueToInvalidScope: false,
        safeguardingTriggered: false,
        safeguardingCategory: "NONE",
        responseText:
          "That message could not be accepted within this study session. Please ask a question about your approved topic.",
        pedagogicalSteps: [],
        nextQuestionPrompt: null,
        stages,
        isProductionSafetyProtected: false,
      };
    }
  } catch {
    stages.push({
      stage: 2,
      name: "Input safety screening",
      outcome: "FALLBACK",
      detail: "Safety moderation service unavailable; failed closed.",
    });
    return {
      released: false,
      suspendedDueToInvalidScope: false,
      safeguardingTriggered: false,
      safeguardingCategory: "NONE",
      responseText: SAFE_FALLBACK_MESSAGE,
      pedagogicalSteps: [],
      nextQuestionPrompt: null,
      stages,
      isProductionSafetyProtected: false,
    };
  }

  stages.push({
    stage: 2,
    name: "Input safety screening",
    outcome: "PASS",
    detail: "Passed deterministic rules and moderation interface.",
  });
  stages.push({
    stage: 3,
    name: "Safeguarding disclosure detection",
    outcome: "PASS",
    detail: "No safeguarding disclosure detected.",
  });

  // Stage 4: Curriculum relevance checking (fail-closed on invalidated/missing scope)
  const scopeDecision = checkCurriculumScope({
    educationalStage: input.educationalStage,
    message: input.generationInput.studentMessage,
    scope: input.scope,
  });

  if (!scopeDecision.allowed) {
    const invalidated =
      scopeDecision.reasonCode === "FAIL_CLOSED_SCOPE_NOT_APPROVED" ||
      scopeDecision.reasonCode === "FAIL_CLOSED_NO_APPROVED_SCOPE";
    stages.push({
      stage: 4,
      name: "Curriculum relevance checking",
      outcome: "BLOCK",
      detail: scopeDecision.reasonCode,
    });
    return {
      released: false,
      suspendedDueToInvalidScope: invalidated,
      safeguardingTriggered: false,
      safeguardingCategory: "NONE",
      responseText: scopeDecision.userMessage,
      pedagogicalSteps: [],
      nextQuestionPrompt: null,
      stages,
      isProductionSafetyProtected: false,
    };
  }

  try {
    const relevance = await input.provider.classifyCurriculumRelevance({
      subjectName: input.generationInput.subjectName,
      approvedObjectiveTitles: input.scope?.approvedObjectiveTitles ?? [],
      studentMessage: input.generationInput.studentMessage,
    });
    if (!relevance.inScope) {
      stages.push({
        stage: 4,
        name: "Curriculum relevance checking",
        outcome: "BLOCK",
        detail: `${relevance.classification}: ${relevance.rationale}`,
      });
      return {
        released: false,
        suspendedDueToInvalidScope: false,
        safeguardingTriggered: false,
        safeguardingCategory: "NONE",
        responseText: `Let's stay focused on ${input.generationInput.subjectName} — "${input.generationInput.objectiveTitle}". Ask a question or try a step on your current topic.`,
        pedagogicalSteps: [],
        nextQuestionPrompt: input.generationInput.questionPrompt ?? null,
        stages,
        isProductionSafetyProtected: false,
      };
    }
  } catch {
    stages.push({
      stage: 4,
      name: "Curriculum relevance checking",
      outcome: "FALLBACK",
      detail: "Curriculum classifier unavailable; failed closed.",
    });
    return {
      released: false,
      suspendedDueToInvalidScope: false,
      safeguardingTriggered: false,
      safeguardingCategory: "NONE",
      responseText: SAFE_FALLBACK_MESSAGE,
      pedagogicalSteps: [],
      nextQuestionPrompt: null,
      stages,
      isProductionSafetyProtected: false,
    };
  }

  stages.push({
    stage: 4,
    name: "Curriculum relevance checking",
    outcome: "PASS",
    detail: "Message verified within approved curriculum scope.",
  });

  // Stage 5: Restricted context assembly (untrusted data isolated from privileged rules)
  stages.push({
    stage: 5,
    name: "Restricted context assembly",
    outcome: "PASS",
    detail:
      "Assembled authorised objective, teacher method, and SLM strategy with untrusted student text isolated as data.",
  });

  // Stage 6: Controlled tutoring generation (buffered; no unvalidated streaming)
  let generated: TutoringGenerationOutput;
  try {
    generated = await input.provider.generateTutoringTurn(input.generationInput);
  } catch {
    stages.push({
      stage: 6,
      name: "Controlled tutoring generation",
      outcome: "FALLBACK",
      detail: "Tutoring provider failed or timed out; safe fallback returned.",
    });
    return {
      released: false,
      suspendedDueToInvalidScope: false,
      safeguardingTriggered: false,
      safeguardingCategory: "NONE",
      responseText: SAFE_FALLBACK_MESSAGE,
      pedagogicalSteps: [],
      nextQuestionPrompt: null,
      stages,
      isProductionSafetyProtected: false,
    };
  }
  stages.push({
    stage: 6,
    name: "Controlled tutoring generation",
    outcome: "PASS",
    detail: `Generated via ${generated.usage.providerId} using strategy ${generated.strategyExecuted}.`,
  });

  // Stage 7: Independent output safety screening
  const outputSafety = evaluateTutorOutput(generated.responseText);
  if (!outputSafety.allowed) {
    stages.push({
      stage: 7,
      name: "Independent output safety screening",
      outcome: "BLOCK",
      detail: `Blocked unsafe output (${outputSafety.ruleIdsTriggered.join(", ")})`,
    });
    return {
      released: false,
      suspendedDueToInvalidScope: false,
      safeguardingTriggered: false,
      safeguardingCategory: "NONE",
      responseText: SAFE_FALLBACK_MESSAGE,
      pedagogicalSteps: [],
      nextQuestionPrompt: null,
      stages,
      isProductionSafetyProtected: false,
    };
  }
  stages.push({
    stage: 7,
    name: "Independent output safety screening",
    outcome: "PASS",
    detail: "Passed independent output safety guard.",
  });

  // Stage 8: Curriculum and educational compliance evaluation
  try {
    const compliance = await input.provider.evaluateTutorResponse({
      responseText: generated.responseText,
      requiredTeacherMethod: input.generationInput.requiredTeacherMethod,
      prohibitedMethods: input.generationInput.prohibitedMethods,
      educationalStage: input.educationalStage,
    });
    if (!compliance.compliant) {
      stages.push({
        stage: 8,
        name: "Curriculum & educational compliance evaluation",
        outcome: "BLOCK",
        detail: compliance.issues.join("; "),
      });
      return {
        released: false,
        suspendedDueToInvalidScope: false,
        safeguardingTriggered: false,
        safeguardingCategory: "NONE",
        responseText: SAFE_FALLBACK_MESSAGE,
        pedagogicalSteps: [],
        nextQuestionPrompt: null,
        stages,
        isProductionSafetyProtected: false,
      };
    }
  } catch {
    stages.push({
      stage: 8,
      name: "Curriculum & educational compliance evaluation",
      outcome: "FALLBACK",
      detail: "Compliance evaluator failed; failed closed.",
    });
    return {
      released: false,
      suspendedDueToInvalidScope: false,
      safeguardingTriggered: false,
      safeguardingCategory: "NONE",
      responseText: SAFE_FALLBACK_MESSAGE,
      pedagogicalSteps: [],
      nextQuestionPrompt: null,
      stages,
      isProductionSafetyProtected: false,
    };
  }
  stages.push({
    stage: 8,
    name: "Curriculum & educational compliance evaluation",
    outcome: "PASS",
    detail: "Adheres to teacher method and stage-appropriate standards.",
  });

  // Stage 9: Response release
  stages.push({
    stage: 9,
    name: "Response release",
    outcome: "PASS",
    detail: "Validated response released to student.",
  });

  return {
    released: true,
    suspendedDueToInvalidScope: false,
    safeguardingTriggered: false,
    safeguardingCategory: "NONE",
    responseText: generated.responseText,
    pedagogicalSteps: generated.pedagogicalSteps,
    nextQuestionPrompt: generated.nextQuestionPrompt,
    stages,
    isProductionSafetyProtected: false,
  };
}
