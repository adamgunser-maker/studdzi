import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import {
  recordStudentEngagement,
  requestProgressiveHint,
} from "@/modules/tutor/progressive-hint-engine";

const hintSchema = z.object({
  questionId: z.string().min(1).max(120),
  action: z.enum(["request_hint", "record_engagement"]).default("request_hint"),
  engagementModality: z
    .enum([
      "partial_workings",
      "verbal_explanation",
      "typed_attempt",
      "concept_identification",
      "diagram_interaction",
      "paper_photo",
    ])
    .optional(),
  engagementEvidence: z.string().max(2000).optional(),
  accessibilityScaffolding: z.boolean().optional(),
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
      { error: "Only an authorised student account can request tutor hints." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = hintSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid hint request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const {
    questionId,
    action,
    engagementModality,
    engagementEvidence,
    accessibilityScaffolding,
  } = parsed.data;

  if (action === "record_engagement" && engagementModality) {
    const state = recordStudentEngagement({
      studentProfileId: session.studentProfileId,
      questionId,
      modality: engagementModality,
      evidenceText: engagementEvidence,
    });
    return NextResponse.json({
      recorded: true,
      questionId,
      engagementCountSinceLastHint: state.engagementCountSinceLastHint,
      assistanceLevel: state.assistanceLevel,
    });
  }

  const hint = requestProgressiveHint({
    studentProfileId: session.studentProfileId,
    questionId,
    engagementModality,
    engagementEvidence,
    accessibilityScaffolding,
  });

  return NextResponse.json(hint);
}
