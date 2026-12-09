import Link from "next/link";
import { CalendarCheck, CheckCircle2, Clock, MessageSquareText } from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";

export default async function AssessmentsPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Assessment Preparation Overview" />
      </AppShell>
    );
  }

  const profile = await getStudentDashboardData(session, studentProfileId);

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#B87A3D]">
              Assessment Preparation Overview · Vault 1
            </p>
            <h1 className="font-serif text-3xl font-medium text-[#181A19] mt-1">
              Upcoming Assessments & Readiness
            </h1>
            <p className="text-sm text-[#575B58] mt-1">
              Structured preparation anchored to teacher criteria and approved
              curriculum methods — never assignment ghost-writing.
            </p>
          </div>
          <Link
            href="/onboarding"
            className="text-xs font-medium text-[#1E4D45] hover:underline"
          >
            Add synthetic assessment via onboarding
          </Link>
        </div>

        {profile.assessments.length === 0 ? (
          <div className="bg-white border border-[#E7E2D8] rounded-2xl p-10 text-center text-sm text-[#575B58]">
            No assessments scheduled yet for this synthetic student profile.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {profile.assessments.map((a) => {
              const pct = Math.round(a.readinessScore * 100);
              return (
                <div
                  key={a.id}
                  className="bg-white border border-[#E7E2D8] rounded-2xl p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono px-2.5 py-0.5 rounded bg-[#FAF8F4] border border-[#E7E2D8] text-[#575B58]">
                        {a.assessmentType} · {a.weightingPercent}%
                      </span>
                      <span className="text-[11px] font-mono text-[#1E4D45] flex items-center gap-1">
                        {a.status === "COMPLETED" ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {a.status}
                      </span>
                    </div>

                    <div>
                      <p className="text-xs text-[#575B58]">{a.subject.name}</p>
                      <h2 className="font-serif text-xl font-medium text-[#181A19] mt-0.5">
                        {a.title}
                      </h2>
                    </div>

                    <p className="text-xs text-[#575B58] flex items-center gap-1.5">
                      <CalendarCheck className="w-3.5 h-3.5 text-[#B87A3D]" />
                      Due{" "}
                      {new Date(a.dueDate).toLocaleDateString("en-GB", {
                        weekday: "short",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>

                    {a.notes && (
                      <p className="text-xs text-[#575B58] bg-[#FAF8F4] p-3 rounded-xl border border-[#E7E2D8] leading-relaxed">
                        {a.notes}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#E7E2D8]">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[#575B58]">
                          Synthetic readiness estimate
                        </span>
                        <span className="font-mono font-semibold text-[#1E4D45]">
                          {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F3EFE7] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#1E4D45]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      href={`/study?subjectId=${a.subject.id}`}
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#EAF2EF] text-[#1E4D45] text-xs font-semibold hover:bg-[#1E4D45] hover:text-white transition-colors"
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      Practice for This Assessment
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
