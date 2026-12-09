import Link from "next/link";
import { Role } from "@prisma/client";
import { CheckCircle2, Lock, ShieldCheck, Users } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { getGuardianDashboardData } from "@/modules/guardian";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";

export default async function GuardianPage() {
  const session = await getServerSession();

  if (!session) {
    return (
      <AppShell session={null}>
        <UnauthenticatedGate screenName="Guardian Dashboard" />
      </AppShell>
    );
  }

  if (session.role !== Role.GUARDIAN && session.role !== Role.ADMIN) {
    return (
      <AppShell session={session}>
        <div className="max-w-xl mx-auto px-4 py-20 text-center">
          <div className="bg-white border border-[#E7E2D8] rounded-2xl p-8 space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#FBF3E4] text-[#8A5A20] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-2xl font-medium text-[#181A19]">
              Guardian or Administrator Role Required
            </h1>
            <p className="text-sm text-[#575B58] leading-relaxed">
              Server-side role enforcement prevented this{" "}
              <span className="font-mono">{session.role}</span> session from
              accessing the Guardian Dashboard. Sign in as Claire Mercer
              (Synthetic Guardian) to inspect linked students.
            </p>
            <Link
              href="/auth"
              className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35]"
            >
              Switch Synthetic Persona
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const links = await getGuardianDashboardData(session);

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45]">
            Guardian Oversight · Vault 1 Server-Enforced Links
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#181A19] mt-1">
            Guardian Dashboard
          </h1>
          <p className="text-sm text-[#575B58] mt-1">
            View only students with a verified, active guardian relationship.
            Progress reflects observed practice attempts and provisional
            estimates only—Studdzi does not diagnose learning differences, rate
            intelligence, or claim clinical educational effectiveness.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {links.map((link) => {
            const student = link.studentProfile;
            const allMastery = student.subjects.flatMap(
              (s) => s.masteryEstimates
            );
            const avgMastery =
              allMastery.length > 0
                ? Math.round(
                    (allMastery.reduce((a, b) => a + b.masteryLevel, 0) /
                      allMastery.length) *
                      100
                  )
                : 0;
            const researchOn = Boolean(
              student.researchEligibility?.researchOptIn
            );

            return (
              <div
                key={link.id}
                className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-mono text-[#1E4D45] flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {student.educationalStage} · {student.ageBand} ·{" "}
                      {link.status}
                    </span>
                    <h2 className="font-serif text-2xl font-medium text-[#181A19] mt-1">
                      {student.account.displayName}
                    </h2>
                    <p className="text-xs text-[#575B58]">
                      {student.curriculumFramework} · {student.country}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-serif text-2xl font-semibold text-[#1E4D45]">
                      {avgMastery}%
                    </span>
                    <p className="text-[11px] text-[#575B58]">Avg Mastery</p>
                  </div>
                </div>

                {/* Permission Badges */}
                <div className="flex flex-wrap gap-2">
                  {link.canViewProgress && (
                    <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-[#EAF2EF] text-[#1E4D45]">
                      <CheckCircle2 className="w-3 h-3" />
                      View Progress
                    </span>
                  )}
                  {link.canManageConsent && (
                    <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-[#EAF2EF] text-[#1E4D45]">
                      <ShieldCheck className="w-3 h-3" />
                      Manage Consent
                    </span>
                  )}
                  <span
                    className={`text-[11px] font-mono px-2.5 py-1 rounded-lg ${
                      researchOn
                        ? "bg-[#FBF3E4] text-[#8A5A20]"
                        : "bg-[#FAF8F4] text-[#575B58] border border-[#E7E2D8]"
                    }`}
                  >
                    Research Opt-In: {researchOn ? "GRANTED" : "OFF (DEFAULT)"}
                  </span>
                </div>

                {/* Recent Safety & Study Summary */}
                <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] space-y-2">
                  <p className="text-xs font-semibold text-[#181A19]">
                    Active Subjects ({student.subjects.length}) & Recent Sessions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {student.subjects.map((s) => (
                      <span
                        key={s.id}
                        className="text-xs px-2.5 py-1 rounded-md bg-white border border-[#E7E2D8] text-[#575B58]"
                      >
                        {s.name}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#575B58] pt-1">
                    {student.studySessions.length} recent study sessions logged ·{" "}
                    {student.studySessions.filter((s) => s.safetyFlagsCount > 0)
                      .length}{" "}
                    safety flags
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 pt-2 border-t border-[#E7E2D8]">
                  <Link
                    href={`/privacy?student=${student.id}`}
                    className="px-4 py-2 rounded-xl bg-[#1E4D45] text-white text-xs font-medium hover:bg-[#163B35] transition-colors"
                  >
                    Manage Consent & Privacy
                  </Link>
                  <Link
                    href="/dashboard"
                    className="px-4 py-2 rounded-xl bg-white border border-[#E7E2D8] text-[#181A19] text-xs font-medium hover:bg-[#F3EFE7] transition-colors"
                  >
                    Inspect Student View
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
