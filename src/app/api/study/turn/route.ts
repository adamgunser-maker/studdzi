import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { StudyTurnSchema } from "@/lib/validation/schemas";
import { runDeterministicStudyTurn } from "@/modules/study-session";
import { handleApiError } from "@/lib/api/responses";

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
    const parsed = StudyTurnSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid study turn payload.",
          issues: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }

    const result = await runDeterministicStudyTurn(session, parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
