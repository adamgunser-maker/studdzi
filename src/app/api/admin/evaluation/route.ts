import { NextResponse } from "next/server";
import { z } from "zod";
import { withVault3IpRole } from "@/lib/vaults/db-roles";
import { getServerSession } from "@/lib/auth/session";
import { assertRole } from "@/lib/auth/authorization";
import { AuthorizationError } from "@/lib/auth/types";
import { getProviderActivationState } from "@/lib/ai/provider-gate";
import {
  getPersistentSpendingSummary,
  setEmergencyKillSwitch,
  SPENDING_LIMITS,
} from "@/lib/ai/pricing-and-spending";
import { getCandidateModelsMetadata } from "@/modules/evaluation/live-benchmark";

const killSwitchSchema = z.object({
  emergencyKillSwitch: z.boolean(),
  reason: z.string().max(240).optional(),
});

export async function GET() {
  try {
    const session = await getServerSession();
    assertRole(session, ["ADMIN"]);

    const [spending, runs] = await Promise.all([
      getPersistentSpendingSummary(),
      withVault3IpRole((tx) =>
        tx.aiEvaluationRun.findMany({
          orderBy: { createdAt: "desc" },
          take: 15,
        })
      ),
    ]);

    return NextResponse.json({
      syntheticDevelopmentLabel:
        "SYNTHETIC DEVELOPMENT EVALUATION ONLY — NOT REAL STUDENT DATA",
      providerState: getProviderActivationState(),
      spendingLimits: SPENDING_LIMITS,
      spending,
      candidateModels: getCandidateModelsMetadata(),
      runs,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to load evaluation dashboard data." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    assertRole(session, ["ADMIN"]);

    const body = await request.json();
    const parsed = killSwitchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid kill-switch payload." },
        { status: 400 }
      );
    }

    const updated = await setEmergencyKillSwitch({
      disabled: parsed.data.emergencyKillSwitch,
      reason: parsed.data.reason,
      actorAccountId: session.accountId,
    });

    return NextResponse.json({
      emergencyKillSwitch: updated.emergencyKillSwitch,
      disabledReason: updated.disabledReason,
      updatedAt: updated.updatedAt,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to update emergency live AI kill switch." },
      { status: 500 }
    );
  }
}
