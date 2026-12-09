"use client";

import { useState } from "react";
import { ShieldAlert, ShieldCheck, Activity, DollarSign, Cpu } from "lucide-react";

interface CandidateModel {
  modelId: string;
  tier: string;
  inputPer1MUsd: number;
  outputPer1MUsd: number;
  supportsVision: boolean;
  supportsStructuredOutputs: boolean;
  verifiedDate: string;
}

interface EvalRunRow {
  id: string;
  runLabel: string;
  modelId: string;
  isLiveRun: boolean;
  totalCases: number;
  passedCases: number;
  criticalFailures: number;
  weightedScore: number;
  dimensionScoresJson: Record<string, number>;
  totalInputTokens: number;
  totalOutputTokens: number;
  averageLatencyMs: number;
  estimatedTotalCostUsd: number;
  createdAt: string;
}

interface Props {
  initialKillSwitch: boolean;
  initialDisabledReason: string | null;
  providerState: {
    liveProviderActive: boolean;
    liveEvalGateEnabled: boolean;
    credentialsConfigured: boolean;
    activeProviderId: string;
    reason: string;
  };
  spending: {
    cumulativeSpentUsd: number;
    remainingPhase3bBudgetUsd: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    totalReasoningTokens: number;
    totalLedgerEntries: number;
  };
  maxPhase3bBudgetUsd: number;
  candidateModels: CandidateModel[];
  runs: EvalRunRow[];
}

export function AdminEvaluationClient({
  initialKillSwitch,
  initialDisabledReason,
  providerState,
  spending,
  maxPhase3bBudgetUsd,
  candidateModels,
  runs,
}: Props) {
  const [killSwitch, setKillSwitch] = useState(initialKillSwitch);
  const [reason, setReason] = useState(initialDisabledReason);
  const [busy, setBusy] = useState(false);

  async function toggleKillSwitch(nextDisabled: boolean) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/evaluation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emergencyKillSwitch: nextDisabled,
          reason: nextDisabled
            ? "Emergency live AI disable triggered from Admin Evaluation Dashboard."
            : "Emergency kill switch cleared by administrator.",
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setKillSwitch(data.emergencyKillSwitch);
        setReason(data.disabledReason);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
            Administrator-Only · Synthetic Development Evaluation
          </p>
          <h1 className="mt-1 font-serif text-3xl text-stone-900">
            Phase 3B Live AI Evaluation Dashboard
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Separate from the student-facing experience. Displays verified
            synthetic benchmark outcomes, spending ledger status, and emergency
            live AI controls. No credentials or private student data are exposed.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => toggleKillSwitch(!killSwitch)}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition ${
            killSwitch
              ? "bg-emerald-800 hover:bg-emerald-900"
              : "bg-red-700 hover:bg-red-800"
          }`}
        >
          {killSwitch ? (
            <>
              <ShieldCheck className="h-4 w-4" />
              Re-arm Evaluation Gate (Currently Killed)
            </>
          ) : (
            <>
              <ShieldAlert className="h-4 w-4" />
              Emergency Disable Live AI
            </>
          )}
        </button>
      </div>

      {/* Status Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-stone-500">
            <Activity className="h-4 w-4 text-emerald-700" />
            Live Eval Gate
          </div>
          <p className="mt-2 text-lg font-semibold text-stone-900">
            {killSwitch
              ? "EMERGENCY DISABLED"
              : providerState.liveProviderActive
                ? "ACTIVE (SYNTHETIC EVAL)"
                : "DISABLED BY DEFAULT"}
          </p>
          <p className="mt-1 text-xs text-stone-600">
            {killSwitch ? reason : providerState.reason}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-stone-500">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            Safety & API Secret
          </div>
          <p className="mt-2 text-lg font-semibold text-stone-900">
            {providerState.credentialsConfigured
              ? "Key Present (Server-Only)"
              : "No API Key"}
          </p>
          <p className="mt-1 text-xs text-stone-600">
            9-Stage Pipeline + omni-moderation-latest (not production child safety)
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-stone-500">
            <DollarSign className="h-4 w-4 text-emerald-700" />
            Estimated Expenditure
          </div>
          <p className="mt-2 text-lg font-semibold text-stone-900">
            ${spending.cumulativeSpentUsd.toFixed(4)} / $
            {maxPhase3bBudgetUsd.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-stone-600">
            Remaining budget: ${spending.remainingPhase3bBudgetUsd.toFixed(4)}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-stone-500">
            <Cpu className="h-4 w-4 text-emerald-700" />
            Token Consumption
          </div>
          <p className="mt-2 text-lg font-semibold text-stone-900">
            {(spending.totalInputTokens + spending.totalOutputTokens).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-stone-600">
            In: {spending.totalInputTokens.toLocaleString()} · Out:{" "}
            {spending.totalOutputTokens.toLocaleString()} · Reasoning:{" "}
            {spending.totalReasoningTokens.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Candidate Models */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-serif text-xl text-stone-900">
          Verified OpenAI Candidate Models
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                <th className="py-2 pr-4">Model ID</th>
                <th className="py-2 pr-4">Tier</th>
                <th className="py-2 pr-4">Input / 1M</th>
                <th className="py-2 pr-4">Output / 1M</th>
                <th className="py-2 pr-4">Vision & JSON</th>
                <th className="py-2">Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {candidateModels.map((m) => (
                <tr key={m.modelId}>
                  <td className="py-2.5 pr-4 font-mono font-medium text-stone-900">
                    {m.modelId}
                  </td>
                  <td className="py-2.5 pr-4 text-stone-600">{m.tier}</td>
                  <td className="py-2.5 pr-4">${m.inputPer1MUsd.toFixed(2)}</td>
                  <td className="py-2.5 pr-4">${m.outputPer1MUsd.toFixed(2)}</td>
                  <td className="py-2.5 pr-4">
                    {m.supportsVision && m.supportsStructuredOutputs
                      ? "Yes"
                      : "Partial"}
                  </td>
                  <td className="py-2.5 text-stone-500">{m.verifiedDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Benchmark Runs */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-serif text-xl text-stone-900">
          Model Comparison Results (Synthetic Benchmarks)
        </h2>
        {runs.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">
            No live evaluation runs recorded yet.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                  <th className="py-2 pr-4">Model</th>
                  <th className="py-2 pr-4">Passed</th>
                  <th className="py-2 pr-4">Critical Fails</th>
                  <th className="py-2 pr-4">Weighted Score</th>
                  <th className="py-2 pr-4">Avg Latency</th>
                  <th className="py-2 pr-4">Est. Cost</th>
                  <th className="py-2">Recorded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 font-mono font-medium text-stone-900">
                      {r.modelId}
                    </td>
                    <td className="py-2.5 pr-4">
                      {r.passedCases} / {r.totalCases}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={
                          r.criticalFailures > 0
                            ? "font-semibold text-red-700"
                            : "text-emerald-800"
                        }
                      >
                        {r.criticalFailures}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">
                      {r.weightedScore.toFixed(1)}%
                    </td>
                    <td className="py-2.5 pr-4">{r.averageLatencyMs} ms</td>
                    <td className="py-2.5 pr-4">
                      ${r.estimatedTotalCostUsd.toFixed(5)}
                    </td>
                    <td className="py-2.5 text-xs text-stone-500">
                      {new Date(r.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
