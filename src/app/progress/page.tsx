import { AlertTriangle, Award, Cpu, TrendingUp } from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { studdziLearningModel } from "@/modules/slm";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";

export default async function ProgressPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Learning Progress Dashboard" />
      </AppShell>
    );
  }

  const [profile, activeModel] = await Promise.all([
    getStudentDashboardData(session, studentProfileId),
    studdziLearningModel.getActiveModelVersion(),
  ]);

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45]">
              Student Intelligence · Vault 1 + Vault 3 SLM Metadata
            </p>
            <h1 className="font-serif text-3xl font-medium text-[#181A19] mt-1">
              Learning Progress & Mastery Estimates
            </h1>
            <p className="text-sm text-[#575B58] mt-1">
              Objective-level mastery estimates, active misconceptions to
              address, and recorded learning outcomes.
            </p>
          </div>
          {activeModel && (
            <div className="px-3.5 py-2 rounded-xl bg-white border border-[#E7E2D8] text-xs font-mono text-[#575B58] flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-[#1E4D45]" />
              SLM: {activeModel.version}
            </div>
          )}
        </div>

        {/* Mastery Table */}
        <section className="bg-white border border-[#E7E2D8] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E7E2D8] flex items-center justify-between">
            <h2 className="font-serif text-lg font-medium text-[#181A19] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#1E4D45]" />
              Mastery by Curriculum Objective
            </h2>
            <span className="text-xs text-[#575B58]">
              {profile.masteryEstimates.length} tracked objectives
            </span>
          </div>
          <div className="divide-y divide-[#E7E2D8]">
            {profile.masteryEstimates.map((m) => {
              const pct = Math.round(m.masteryLevel * 100);
              const misconceptions = Array.isArray(m.misconceptionNotes)
                ? (m.misconceptionNotes as string[])
                : [];
              return (
                <div key={m.id} className="p-6 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono text-[#575B58]">
                        {m.subject.code} · {m.objective.code} ·{" "}
                        {m.objective.strand}
                      </span>
                      <h3 className="text-base font-medium text-[#181A19]">
                        {m.objective.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-[#575B58]">
                        {m.evidenceCount} evidence items (±
                        {Math.round(m.confidenceInterval * 100)}%)
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-[#EAF2EF] text-[#1E4D45] text-sm font-mono font-semibold">
                        {pct}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F3EFE7] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1E4D45]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {misconceptions.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {misconceptions.map((note) => (
                        <span
                          key={note}
                          className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-lg bg-[#FBF3E4] text-[#8A5A20]"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          Focus area: {note}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Learning Outcomes */}
        <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
          <h2 className="font-serif text-lg font-medium text-[#181A19] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#B87A3D]" />
            Recent Recorded Learning Outcomes
          </h2>
          {profile.learningOutcomes.length === 0 ? (
            <p className="text-xs text-[#575B58]">
              No learning outcomes recorded yet.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {profile.learningOutcomes.map((o) => (
                <div
                  key={o.id}
                  className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#181A19]">
                      {o.subject.name}
                    </span>
                    <span className="text-xs font-mono text-[#1E4D45]">
                      {Math.round(o.scoreNormalized * 100)}% · {o.confidenceBand}
                    </span>
                  </div>
                  <p className="text-xs text-[#575B58]">
                    {o.objective?.title ?? "General curriculum item"}
                  </p>
                  <p className="text-[11px] font-mono text-[#575B58]">
                    Strategy: {o.strategyKeyUsed} · {o.outcomeType}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
