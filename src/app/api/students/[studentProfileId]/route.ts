import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { handleApiError } from "@/lib/api/responses";

export async function GET(
  _request: Request,
  context: { params: Promise<{ studentProfileId: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }
    const { studentProfileId } = await context.params;
    const profile = await getStudentDashboardData(session, studentProfileId);
    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}
