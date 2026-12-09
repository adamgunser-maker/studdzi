import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/responses";
import { approveCurriculumScopeVersion } from "@/modules/classroom-intelligence/service";

const ApproveScopeSchema = z.object({
  studentProfileId: z.string().min(1),
  subjectId: z.string().min(1),
  assessmentId: z.string().optional().nullable(),
  excludedMaterial: z.array(z.string().trim().min(2).max(120)).max(20).optional(),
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
    const parsed = ApproveScopeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid scope approval payload." },
        { status: 400 }
      );
    }
    const scope = await approveCurriculumScopeVersion(session, parsed.data);
    return NextResponse.json({ scope }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
