import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import {
  evaluateWorkingsSubmission,
  getHintState,
} from "@/modules/tutor/progressive-hint-engine";
import { runAdaptiveStudyRelayStep } from "@/modules/tutor/study-relay-engine";

const workingsSchema = z.object({
  questionId: z.string().min(1).max(120),
  subject: z.enum(["mathematics", "english"]),
  subjectId: z.string().min(1).max(120).optional(),
  objectiveId: z.string().min(1).max(120).optional(),
  relayId: z.string().min(1).max(120).optional(),
  isRetrievalCheck: z.boolean().optional(),
  submissionModality: z.enum([
    "paper_photo",
    "typed",
    "digital_canvas",
    "voice_transcript",
  ]),
  extractedWorkingsText: z.string().max(4000),
  imageConfidence: z.number().min(0).max(1).optional(),
  verifiedStepCoordinates: z
    .array(
      z.object({
        stepLabel: z.string().max(120),
        x: z.number(),
        y: z.number(),
        width: z.number(),
        height: z.number(),
      })
    )
    .optional(),
  isAssessedSchoolwork: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  if (session.role !== "STUDENT" || !session.studentProfileId) {
    return NextResponse.json(
      { error: "Only an authorised student account can submit workings." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = workingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid workings submission", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const result = evaluateWorkingsSubmission({
    studentProfileId: session.studentProfileId,
    ...parsed.data,
  });

  // Close the learning loop: persist real Vault 1 MasteryEstimate, LearningOutcome,
  // StrategyDecisionLog, and spaced retrieval schedule when subjectId & objectiveId exist
  let persistedRelay: {
    relayId: string;
    resultingLearningState: string;
    selectedStrategy: string;
    nextRetrievalDueAt?: string;
  } | null = null;

  if (
    parsed.data.subjectId &&
    parsed.data.objectiveId &&
    result.category !== "UNCLEAR_HANDWRITING"
  ) {
    try {
      const hintState = getHintState(
        session.studentProfileId,
        parsed.data.questionId
      );
      const relayStep = await runAdaptiveStudyRelayStep(session, {
        studentProfileId: session.studentProfileId,
        subjectId: parsed.data.subjectId,
        objectiveId: parsed.data.objectiveId,
        relayId: parsed.data.relayId,
        questionId: parsed.data.questionId,
        action: parsed.data.isRetrievalCheck ? "RETRIEVAL_CHECK" : "ANSWER",
        studentAnswer: parsed.data.extractedWorkingsText,
        hintsUsedOnItem: hintState.totalHintsDelivered,
      });
      persistedRelay = {
        relayId: relayStep.relayId,
        resultingLearningState:
          relayStep.masteryState?.learningState ??
          relayStep.retentionSnapshot.effectiveLearningState,
        selectedStrategy: relayStep.slmDecision.strategyKey,
        nextRetrievalDueAt:
          relayStep.masteryState?.nextRetrievalDueAt?.toISOString(),
      };
    } catch {
      // Non-blocking fallback if synthetic question ID is outside Vault 1 objective scope
    }
  }

  return NextResponse.json({
    ...result,
    persistedRelay,
  });
}
