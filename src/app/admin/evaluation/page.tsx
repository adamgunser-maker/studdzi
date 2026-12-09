import Link from "next/link";
import { prisma } from "@/lib/db";
import { getServerSession } from "@/lib/auth/session";
import { getProviderActivationState } from "@/lib/ai/provider-gate";
import {
  getPersistentSpendingSummary,
  SPENDING_LIMITS,
} from "@/lib/ai/pricing-and-spending";
import { getCandidateModelsMetadata } from "@/modules/evaluation/live-benchmark";
import { AdminEvaluationClient } from "@/components/AdminEvaluationClient";

export const dynamic = "force-dynamic";

export default async function AdminEvaluationPage() {
  const session = await getServerSession();

  if (!session || session.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-amber-200 bg-amber-50 p-8">
        <h1 className="font-serif text-2xl text-stone-900">
          Administrator Access Required
        </h1>
        <p className="mt-2 text-sm text-stone-700">
          The Phase 3B Live AI Development Evaluation Dashboard is strictly
          restricted to authenticated platform administrators and kept separate
          from student workflows.
        </p>
        <Link
          href="/auth"
          className="mt-4 inline-block rounded-lg bg-[#1C4532] px-4 py-2 text-sm font-medium text-white"
        >
          Sign In as Synthetic Administrator
        </Link>
      </div>
    );
  }

  const [spending, runs] = await Promise.all([
    getPersistentSpendingSummary(),
    prisma.aiEvaluationRun.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
  ]);

  return (
    <AdminEvaluationClient
      initialKillSwitch={spending.emergencyKillSwitch}
      initialDisabledReason={spending.disabledReason}
      providerState={getProviderActivationState()}
      spending={spending}
      maxPhase3bBudgetUsd={SPENDING_LIMITS.maxPhase3bTotalUsd}
      candidateModels={getCandidateModelsMetadata()}
      runs={runs.map((r) => ({
        id: r.id,
        runLabel: r.runLabel,
        modelId: r.modelId,
        isLiveRun: r.isLiveRun,
        totalCases: r.totalCases,
        passedCases: r.passedCases,
        criticalFailures: r.criticalFailures,
        weightedScore: r.weightedScore,
        dimensionScoresJson: (r.dimensionScoresJson ?? {}) as Record<
          string,
          number
        >,
        totalInputTokens: r.totalInputTokens,
        totalOutputTokens: r.totalOutputTokens,
        averageLatencyMs: r.averageLatencyMs,
        estimatedTotalCostUsd: r.estimatedTotalCostUsd,
        createdAt: r.createdAt.toISOString(),
      }))}
    />
  );
}
