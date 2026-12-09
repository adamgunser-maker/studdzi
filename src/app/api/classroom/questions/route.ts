import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/responses";
import { resolveUnresolvedQuestion } from "@/modules/classroom-intelligence/service";

const ResolveQuestionSchema = z.object({
  studentProfileId: z.string().min(1),
  questionId: z.string().min(1),
  resolutionText: z.string().trim().min(3).max(500),
  createMethodName: z.string().trim().max(140).optional(),
  topicName: z.string().trim().max(120).optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }
    const body = await request.json();
    const parsed = ResolveQuestionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid clarification payload." },
        { status: 400 }
      );
    }
    const updated = await resolveUnresolvedQuestion(session, parsed.data);
    return NextResponse.json({ question: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
