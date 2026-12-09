import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { AuthorizationError } from "@/lib/auth/types";
import { getProviderActivationState } from "@/lib/ai/provider-gate";
import { SYNTHETIC_PRACTICE_QUESTIONS } from "@/modules/tutor/answer-evaluator";
import { executeTutoringInteraction } from "@/modules/tutor/session-engine";

const tutorActionSchema = z.object({
  studentProfileId: z.string().min(1),
  subjectId: z.string().min(1),
  sessionId: z.string().optional(),
  objectiveId: z.string().optional(),
  questionId: z.string().optional(),
  submissionId: z.string().optional(),
  action: z.enum([
    "START",
    "ANSWER",
    "HINT",
    "EXPLAIN_ANOTHER_WAY",
    "WORKED_EXAMPLE",
    "PRACTICE_QUESTION",
    "PAUSE",
    "FINISH",
  ]),
  message: z.string().max(4000).optional(),
  studentFeedback: z
    .enum(["TOO_HARD", "JUST_RIGHT", "TOO_EASY", "UNCLEAR"])
    .nullable()
    .optional(),
});

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({
      providerState: getProviderActivationState(),
      questions: SYNTHETIC_PRACTICE_QUESTIONS.map((q) => ({
        id: q.id,
        stage: q.stage,
        topicKey: q.topicKey,
        topicTitle: q.topicTitle,
        prompt: q.prompt,
        difficulty: q.difficulty,
        requiredTeacherMethod: q.requiredTeacherMethod,
      })),
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Unable to load tutoring session metadata." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    const body = await request.json();
    const parsed = tutorActionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid tutoring request.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await executeTutoringInteraction(session, parsed.data);

    // Student-facing payload intentionally omits internal safety scores,
    // raw model prompts, and database architecture metadata.
    return NextResponse.json({
      sessionId: result.sessionId,
      status: result.status,
      released: result.released,
      suspendedDueToInvalidScope: result.suspendedDueToInvalidScope,
      safeguardingTriggered: result.safeguardingTriggered,
      responseText: result.responseText,
      pedagogicalSteps: result.pedagogicalSteps,
      question: {
        id: result.question.id,
        stage: result.question.stage,
        topicTitle: result.question.topicTitle,
        prompt: result.question.prompt,
        requiredTeacherMethod: result.question.requiredTeacherMethod,
      },
      evaluation: result.evaluation
        ? {
            verdict: result.evaluation.verdict,
            methodCompliant: result.evaluation.methodCompliant,
            performanceMode: result.evaluation.performanceMode,
            hintsUsed: result.evaluation.hintsUsed,
          }
        : null,
      review: result.review,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to complete tutoring interaction." },
      { status: 500 }
    );
  }
}
