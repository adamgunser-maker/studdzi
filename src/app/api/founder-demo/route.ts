import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { getServerSession } from "@/lib/auth/session";
import { SIX_FICTIONAL_STUDENT_JOURNEYS } from "@/modules/pilot/six-student-journeys";
import { HOMEPAGE_EXPLORATIONS, STUDDZI_PALETTE } from "@/lib/design/tokens";
import { TUTOR_IDENTITY_CONCEPTS } from "@/modules/tutor/identity-and-personality";
import { EXPERIMENTAL_PEDAGOGY_RESEARCH_REGISTER } from "@/modules/collective-intelligence/experimental-pedagogy-register";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required for Founder Demonstration Workspace." },
      { status: 401 }
    );
  }
  if (session.role !== Role.ADMIN) {
    return NextResponse.json(
      {
        error:
          "Forbidden: Founder Demonstration Workspace is restricted to ADMIN accounts.",
      },
      { status: 403 }
    );
  }

  return NextResponse.json({
    mode: "PRIVATE_FOUNDER_DEMONSTRATION",
    liveAiEnabled: false,
    liveVoiceEnabled: false,
    productionResearchIngestionEnabled: false,
    realStudentAccountsEnabled: false,
    journeys: SIX_FICTIONAL_STUDENT_JOURNEYS,
    homepageExplorations: HOMEPAGE_EXPLORATIONS,
    tutorIdentityConcepts: TUTOR_IDENTITY_CONCEPTS,
    palette: STUDDZI_PALETTE,
    experimentalPedagogyRegister: EXPERIMENTAL_PEDAGOGY_RESEARCH_REGISTER,
  });
}
