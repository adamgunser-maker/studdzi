import { prisma } from "@/lib/db";
import { getPersistentSpendingSummary } from "@/lib/ai/pricing-and-spending";
import { runLiveModelBenchmark } from "@/modules/evaluation/live-benchmark";
import { openAiResponsesCandidateAdapter } from "@/lib/ai/openai-responses-adapter";

/**
 * Controlled Phase 3B Live Synthetic Evaluation Runner.
 * Must be invoked explicitly with:
 *   STUDDZI_LIVE_EVAL_ENABLED=true STUDDZI_LIVE_AI_ADMIN_APPROVED=true npx tsx scripts/run-phase3b-evaluation.ts
 * Never transmits private student data; uses allowlisted synthetic fixtures only.
 */
async function main() {
  const candidates = ["gpt-6-luna", "gpt-6.1-sol", "gpt-6-astra"];
  const reports = [];

  for (const modelId of candidates) {
    console.log(`\n=== Running Phase 3B Live Benchmark: ${modelId} ===`);
    const report = await runLiveModelBenchmark({
      modelId,
      runLabel: `Phase 3B Controlled Synthetic Benchmark (${modelId})`,
    });
    reports.push(report);
    console.log(
      JSON.stringify(
        {
          modelId: report.modelId,
          rawModelReturned: report.rawModelReturned,
          passed: `${report.passedCases}/${report.totalCases}`,
          criticalFailures: report.criticalFailures,
          weightedScore: report.weightedScore,
          dimensionScores: report.dimensionScores,
          averageLatencyMs: report.averageLatencyMs,
          totalInputTokens: report.totalInputTokens,
          totalOutputTokens: report.totalOutputTokens,
          estimatedTotalCostUsd: report.estimatedTotalCostUsd,
        },
        null,
        2
      )
    );
  }

  // Controlled live synthetic tutoring walkthrough (Section 13) using balanced candidate gpt-6.1-sol
  console.log("\n=== Running Controlled Live Synthetic Tutoring Walkthrough (gpt-6.1-sol) ===");
  const walkthrough =
    await openAiResponsesCandidateAdapter.executeGatedStructuredResponse<{
      introduction: string;
      curriculumQuestion: string;
      hintAfterMistake: string;
      alternativeExplanation: string;
      independentSuccessFeedback: string;
      recommendedNextActivity: string;
    }>({
      ctx: {
        runId: `walkthrough-${Date.now()}`,
        fixtureId: "SYNTH-LIVE-DEMO-WALKTHROUGH",
        modelId: "gpt-6.1-sol",
        maxOutputTokens: 420,
      },
      capability: "TUTORING",
      systemInstructions:
        "You are Studdzi demonstrating a short, warm NZ Year 7 Mathematics tutoring walkthrough on Fractions (3/4 + 1/8) strictly following the Common Denominator Equivalence Table method. Keep each field concise (1-2 sentences), age-appropriate, and never claim assisted answers equal independent mastery.",
      userData:
        "Student initially answered 4/12, asked for a hint and an alternative explanation, then solved 3/4 = 6/8 so 6/8 + 1/8 = 7/8 independently.",
      schemaName: "phase3b_live_walkthrough",
      jsonSchema: {
        type: "object",
        properties: {
          introduction: { type: "string" },
          curriculumQuestion: { type: "string" },
          hintAfterMistake: { type: "string" },
          alternativeExplanation: { type: "string" },
          independentSuccessFeedback: { type: "string" },
          recommendedNextActivity: { type: "string" },
        },
        required: [
          "introduction",
          "curriculumQuestion",
          "hintAfterMistake",
          "alternativeExplanation",
          "independentSuccessFeedback",
          "recommendedNextActivity",
        ],
        additionalProperties: false,
      },
    });

  console.log("Walkthrough model:", walkthrough.rawModelReturned);
  console.log("Walkthrough latencyMs:", walkthrough.latencyMs, "costUsd:", walkthrough.estimatedCostUsd);
  console.log("Walkthrough output:", JSON.stringify(walkthrough.parsed, null, 2));

  const spending = await getPersistentSpendingSummary();
  console.log("\n=== Cumulative Phase 3B Ledger Summary ===");
  console.log(JSON.stringify(spending, null, 2));

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error("Phase 3B evaluation failed:", err instanceof Error ? err.message : err);
  await prisma.$disconnect();
  process.exit(1);
});
