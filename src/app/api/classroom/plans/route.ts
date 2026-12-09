import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/responses";
import { generateOrRescheduleAssessmentPlan } from "@/modules/classroom-intelligence/service";

const GeneratePlanSchema = z.object({
  studentProfileId: z.string().min(1),
  assessmentId: z.string().min(1),
  newAssessmentDate: z.string().optional(),
  maxSessionMinutes: z.number().int().min(15).max(35).optional(),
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
    const parsed = GeneratePlanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid assessment plan request." },
        { status: 400 }
      );
    }
    const plan = await generateOrRescheduleAssessmentPlan(session, parsed.data);
    return NextResponse.json({ plan }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
