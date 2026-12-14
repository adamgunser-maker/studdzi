import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { evaluateWorkingsSubmission } from "@/modules/tutor/progressive-hint-engine";

const workingsSchema = z.object({
  questionId: z.string().min(1).max(120),
  subject: z.enum(["mathematics", "english"]),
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

  return NextResponse.json(result);
}
