import { NextResponse } from "next/server";
import { CORE_PRODUCT_MODULES } from "@/modules";

export async function GET() {
  return NextResponse.json({
    service: "studdzi",
    phase: "PHASE_1_TECHNICAL_FOUNDATION",
    status: "ok",
    syntheticDataOnly: true,
    liveAiConnected: false,
    collectiveResearchEnabled: false,
    realRegistrationEnabled: false,
    modulesCount: CORE_PRODUCT_MODULES.length,
  });
}
