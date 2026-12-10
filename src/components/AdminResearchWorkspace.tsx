"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { StrategyComparisonResult } from "@/modules/collective-intelligence/research-engine";
import type { ShadowModeDecisionRecord } from "@/modules/collective-intelligence/shadow-mode";

interface Props {
  initialValid: {
    cohortRunId: string;
    plantedGroundTruth: string;
    analysis: StrategyComparisonResult;
    shadowRecommendation: ShadowModeDecisionRecord;
  };
  initialConfounded: {
    cohortRunId: string;
    plantedGroundTruth: string;
    analysis: StrategyComparisonResult;
  };
  protocolsCount: number;
}

export function AdminResearchWorkspace({
  initialValid,
  initialConfounded,
  protocolsCount,
}: Props) {
  const [cohortSize, setCohortSize] = useState<100 | 1000 | 10000>(1000);
  const [scenarioMode, setScenarioMode] = useState<
    | "GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT"
    | "CONFOUNDED_SELECTION_BIAS_SIMPSON"
    | "MIXED_MULTI_STAGE_POPULATION"
  >("GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT");
  const [running, setRunning] = useState(false);
  const [activeAnalysis, setActiveAnalysis] =
    useState<StrategyComparisonResult>(initialValid.analysis);
  const [activeGroundTruth, setActiveGroundTruth] = useState(
    initialValid.plantedGroundTruth
  );

  async function runCohort() {
    setRunning(true);
    try {
      const res = await fetch("/api/admin/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cohortSize, scenarioMode }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          plantedGroundTruth: string;
          analysis: StrategyComparisonResult;
        };
        setActiveAnalysis(data.analysis);
        setActiveGroundTruth(data.plantedGroundTruth);
      }
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Synthetic Environment Banner */}
      <div className="p-4 rounded-2xl bg-[#FBF3E4] border border-[#EAD4AE] flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#8A5A20] shrink-0 mt-0.5" />
        <div className="text-xs text-[#6A4517] space-y-1">
          <p className="font-semibold uppercase tracking-wider">
            SYNTHETIC RESEARCH ENVIRONMENT ONLY — ZERO REAL STUDENT DATA
          </p>
          <p>
            Production Vault 2 ingestion is hard-disabled. No individual Vault 1
            student records are exposed here. Synthetic findings can never be
            approved for production deployment.
          </p>
        </div>
      </div>

      {/* Synthetic Cohort Generator Controls */}
      <div className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="font-serif text-xl text-[#181A19] flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-[#1E4D45]" />
            Synthetic Population Cohort Generator ({protocolsCount} Registered
            Protocols)
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={cohortSize}
              onChange={(e) =>
                setCohortSize(Number(e.target.value) as 100 | 1000 | 10000)
              }
              className="px-3 py-2 rounded-xl border border-[#E7E2D8] text-xs bg-[#FAF8F4]"
            >
              <option value={100}>100 synthetic students</option>
              <option value={1000}>1,000 synthetic students</option>
              <option value={10000}>10,000 synthetic students</option>
            </select>
            <select
              value={scenarioMode}
              onChange={(e) => setScenarioMode(e.target.value as typeof scenarioMode)}
              className="px-3 py-2 rounded-xl border border-[#E7E2D8] text-xs bg-[#FAF8F4]"
            >
              <option value="GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT">
                Genuine Fractions Effect (Planted)
              </option>
              <option value="CONFOUNDED_SELECTION_BIAS_SIMPSON">
                Confounded Simpson&apos;s Paradox (Must Reject)
              </option>
              <option value="MIXED_MULTI_STAGE_POPULATION">
                Mixed Primary/Secondary/University Cohort
              </option>
            </select>
            <button
              type="button"
              onClick={runCohort}
              disabled={running}
              className="px-4 py-2 rounded-xl bg-[#1E4D45] text-white text-xs font-medium hover:bg-[#163B35] disabled:opacity-50"
            >
              {running ? "Running..." : "Run Synthetic Analysis"}
            </button>
          </div>
        </div>
        <p className="text-xs text-[#575B58]">{activeGroundTruth}</p>
      </div>

      {/* Strategy Comparison & Privacy Suppression Table */}
      <div className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-serif text-lg text-[#181A19]">
            Teaching-Strategy Outcomes (n = {activeAnalysis.totalSignalsAnalyzed}
            , min cohort = {activeAnalysis.minCohortSizeApplied})
          </h3>
          <span
            className={`text-xs font-mono px-3 py-1 rounded-lg ${
              activeAnalysis.recommendationBlocked
                ? "bg-[#FCECEC] text-[#991B1B]"
                : "bg-[#EAF2EF] text-[#1E4D45]"
            }`}
          >
            State: {activeAnalysis.recommendedFindingState}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E7E2D8] text-[#575B58]">
                <th className="py-2 pr-4">Strategy</th>
                <th className="py-2 pr-4">n</th>
                <th className="py-2 pr-4">Independent Mastery (95% CI)</th>
                <th className="py-2 pr-4">Delayed Retention</th>
                <th className="py-2 pr-4">Missing Ret.</th>
                <th className="py-2 pr-4">Privacy</th>
              </tr>
            </thead>
            <tbody>
              {activeAnalysis.strategies.map((s) => (
                <tr key={s.strategyKey} className="border-b border-[#F3EFE7]">
                  <td className="py-2.5 pr-4 font-mono text-[#181A19]">
                    {s.strategyKey}
                  </td>
                  <td className="py-2.5 pr-4">{s.sampleSize}</td>
                  <td className="py-2.5 pr-4">
                    {s.suppressedForPrivacy
                      ? "SUPPRESSED"
                      : `${Math.round((s.independentMasteryRate ?? 0) * 100)}% (${Math.round((s.independentMasteryCi95?.[0] ?? 0) * 100)}–${Math.round((s.independentMasteryCi95?.[1] ?? 0) * 100)}%)`}
                  </td>
                  <td className="py-2.5 pr-4">
                    {s.suppressedForPrivacy || s.delayedRetentionRate === null
                      ? "—"
                      : `${Math.round(s.delayedRetentionRate * 100)}%`}
                  </td>
                  <td className="py-2.5 pr-4">
                    {s.missingRetentionRate === null
                      ? "—"
                      : `${Math.round(s.missingRetentionRate * 100)}%`}
                  </td>
                  <td className="py-2.5 pr-4">
                    {s.suppressedForPrivacy ? (
                      <span className="inline-flex items-center gap-1 text-[#991B1B]">
                        <Lock className="w-3 h-3" /> Suppressed
                      </span>
                    ) : (
                      <span className="text-[#1E4D45]">OK</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {activeAnalysis.confoundingWarnings.length > 0 && (
          <div className="p-4 rounded-xl bg-[#FCECEC] border border-[#F5C2C2] space-y-1.5">
            <p className="text-xs font-semibold text-[#991B1B] flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              Confounding &amp; Bias Warnings (Recommendation Blocked)
            </p>
            {activeAnalysis.confoundingWarnings.map((w) => (
              <p key={w.code} className="text-xs text-[#7F1D1D]">
                <strong>{w.code}:</strong> {w.explanation}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Shadow-Mode & Contrasting Rejection Snapshot */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5 space-y-2">
          <p className="text-xs font-semibold text-[#1E4D45] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            Shadow-Mode Recommendation (Not Applied to Live Tutoring)
          </p>
          <p className="text-xs text-[#3A4742]">
            Active deterministic SLM:{" "}
            <span className="font-mono">
              {initialValid.shadowRecommendation.activeDeterministicStrategy}
            </span>{" "}
            · Shadow collective candidate:{" "}
            <span className="font-mono">
              {initialValid.shadowRecommendation.shadowCollectiveCandidate}
            </span>
          </p>
          <p className="text-xs text-[#575B58]">
            Applied to live tutoring: <strong>false</strong> (awaits
            replication, educator review, and non-synthetic validation).
          </p>
        </div>

        <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5 space-y-2">
          <p className="text-xs font-semibold text-[#1E4D45] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Contrasting Confounded Scenario Check
          </p>
          <p className="text-xs text-[#3A4742]">
            Status:{" "}
            <span className="font-mono">
              {initialConfounded.analysis.recommendedFindingState}
            </span>{" "}
            ({initialConfounded.analysis.confoundingWarnings.length} confounders
            flagged including Simpson&apos;s paradox &amp; baseline bias).
          </p>
        </div>
      </div>
    </div>
  );
}
