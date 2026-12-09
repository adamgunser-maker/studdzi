import type { EducationalStage } from "@prisma/client";

export interface CurriculumScopedTutorRequest {
  educationalStage: EducationalStage;
  curriculumFramework: string;
  subjectName: string;
  objectiveTitle: string;
  approvedMethods: string[];
  selectedStrategyKey: string;
  selectedStrategyName: string;
  studentMessage: string;
}

export interface CurriculumScopedTutorResponse {
  providerId: string;
  isMock: boolean;
  responseText: string;
  pedagogicalSteps: string[];
  checkpointQuestion: string;
  strategyApplied: string;
  curriculumAlignmentNote: string;
}

/**
 * Provider-independent conversational AI interface.
 * Strictly separated from Studdzi's proprietary Studdzi Learning Model (SLM).
 * The SLM decides *which* pedagogical strategy to use; the AiProvider only
 * renders curriculum-bounded instructional dialogue under Safety Engine oversight.
 */
export interface AiProvider {
  readonly providerId: string;
  readonly isLiveProvider: boolean;
  generateCurriculumResponse(
    request: CurriculumScopedTutorRequest
  ): Promise<CurriculumScopedTutorResponse>;
}
