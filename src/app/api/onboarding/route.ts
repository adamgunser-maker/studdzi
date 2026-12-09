import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { OnboardingSchema } from "@/lib/validation/schemas";
import { saveSyntheticOnboarding } from "@/modules/student-intelligence";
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
    const parsed = OnboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid onboarding submission.",
          issues: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
        },
        { status: 400 }
      );
    }

    const updated = await saveSyntheticOnboarding(session, parsed.data);
    return NextResponse.json({ profile: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
