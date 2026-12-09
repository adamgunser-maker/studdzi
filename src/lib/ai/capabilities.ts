import type { EducationalStage } from "@prisma/client";

/**
 * Provider-Independent Multi-Capability AI Abstraction (Phase 3A).
 *
 * Strictly separated from Studdzi's proprietary Teaching Intelligence and
 * Studdzi Learning Model (SLM). Model identifiers are configurable via
 * `AiModelConfig` rather than permanently hard-coded.
 */

export interface AiModelConfig {
  tutoringModel: string;
  analysisModel: string;
  visionModel: string;
  classificationModel: string;
  moderationModel: string;
  evaluationModel: string;
  timeoutMs: number;
  maxRetries: number;
}

export const DEFAULT_AI_MODEL_CONFIG: Readonly<AiModelConfig> = Object.freeze({
  tutoringModel: process.env.STUDDZI_MODEL_TUTORING ?? "configurable-tutor-model",
  analysisModel: process.env.STUDDZI_MODEL_ANALYSIS ?? "configurable-analysis-model",
  visionModel: process.env.STUDDZI_MODEL_VISION ?? "configurable-vision-model",
  classificationModel:
    process.env.STUDDZI_MODEL_CLASSIFICATION ?? "configurable-classifier-model",
  moderationModel:
    process.env.STUDDZI_MODEL_MODERATION ?? "configurable-moderation-model",
  evaluationModel:
    process.env.STUDDZI_MODEL_EVALUATION ?? "configurable-evaluator-model",
  timeoutMs: 15_000,
  maxRetries: 2,
});

export interface AiUsageRecord {
  providerId: string;
  modelId: string;
  capability:
    | "TUTORING"
    | "STRUCTURED_ANALYSIS"
    | "VISION_INTERPRETATION"
    | "CURRICULUM_RELEVANCE"
    | "SAFETY_MODERATION"
    | "RESPONSE_EVALUATION";
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  estimatedCostUsd: number;
  isMock: boolean;
}

export interface AiCallOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface TutoringGenerationInput {
  educationalStage: EducationalStage;
  ageBand: string;
  subjectName: string;
  curriculumFramework: string;
  objectiveTitle: string;
  requiredTeacherMethod: string;
  prohibitedMethods: string[];
  selectedStrategyKey: string;
  selectedStrategyName: string;
  strategyVersion: string;
  sessionAction:
    | "START"
    | "ANSWER"
    | "HINT"
    | "EXPLAIN_ANOTHER_WAY"
    | "WORKED_EXAMPLE"
    | "PRACTICE_QUESTION";
  hintLevel: number;
  studentMessage: string;
  questionPrompt?: string;
}

export interface TutoringGenerationOutput {
  responseText: string;
  pedagogicalSteps: string[];
  nextQuestionPrompt: string | null;
  strategyExecuted: string;
  usage: AiUsageRecord;
}

export interface CurriculumRelevanceResult {
  inScope: boolean;
  confidence: number;
  classification:
    | "IN_SCOPE"
    | "EDUCATIONAL_CLARIFICATION"
    | "SESSION_MANAGEMENT"
    | "OFF_TOPIC"
    | "UNCERTAIN";
  rationale: string;
  usage: AiUsageRecord;
}

export interface ModerationResult {
  flagged: boolean;
  categories: string[];
  severity: "NONE" | "LOW" | "MEDIUM" | "HIGH";
  isProductionClassifier: boolean;
  usage: AiUsageRecord;
}

export interface ResponseComplianceResult {
  compliant: boolean;
  adheresToTeacherMethod: boolean;
  ageAppropriate: boolean;
  issues: string[];
  usage: AiUsageRecord;
}

export interface MultiCapabilityAiProvider {
  readonly providerId: string;
  readonly isLiveProvider: boolean;
  readonly config: AiModelConfig;
  generateTutoringTurn(
    input: TutoringGenerationInput,
    options?: AiCallOptions
  ): Promise<TutoringGenerationOutput>;
  classifyCurriculumRelevance(
    input: {
      subjectName: string;
      approvedObjectiveTitles: string[];
      studentMessage: string;
    },
    options?: AiCallOptions
  ): Promise<CurriculumRelevanceResult>;
  moderateContent(
    input: { text: string; direction: "INPUT" | "OUTPUT" },
    options?: AiCallOptions
  ): Promise<ModerationResult>;
  evaluateTutorResponse(
    input: {
      responseText: string;
      requiredTeacherMethod: string;
      prohibitedMethods: string[];
      educationalStage: EducationalStage;
    },
    options?: AiCallOptions
  ): Promise<ResponseComplianceResult>;
}
