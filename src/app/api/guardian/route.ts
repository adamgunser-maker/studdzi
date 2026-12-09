import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { getGuardianDashboardData } from "@/modules/guardian";
import { handleApiError } from "@/lib/api/responses";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }
    const links = await getGuardianDashboardData(session);
    return NextResponse.json({ links });
  } catch (err) {
    return handleApiError(err);
  }
}
