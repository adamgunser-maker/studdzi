import Link from "next/link";
import { Role } from "@prisma/client";
import {
  CheckCircle2,
  Download,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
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
          <div className="bg-[#FFFDF8] border-2 border-[#171717] p-8 space-y-4">
            <div className="w-12 h-12 bg-[#FBE34D] border-2 border-[#171717] text-[#171717] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-editorial text-3xl text-[#171717]">
              Guardian or Administrator Role Required
            </h1>
            <p className="text-sm text-[#4A4A46] leading-relaxed">
              Server-side role enforcement prevented this{" "}
              <span className="font-mono">{session.role}</span> session from
              accessing the Guardian Dashboard. Sign in as Claire Mercer
              (Synthetic Guardian) to inspect linked students.
            </p>
            <Link
              href="/auth"
              className="inline-flex items-center px-5 py-2.5 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-sm font-graphic font-bold hover:bg-[#079CF5] hover:text-[#171717]"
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
        <div className="border-b-2 border-[#171717] pb-6 space-y-2">
          <p className="text-xs font-mono uppercase tracking-wider text-[#4A4A46]">
            Guardian Oversight · Vault 1 Server-Enforced Links
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#171717]">
            Guardian Dashboard
          </h1>
          <p className="text-sm text-[#4A4A46] max-w-3xl leading-relaxed">
            Calm, summary-level learning visibility for linked students only.
            Summaries distinguish independent understanding from assisted
            practice and provisional estimates — Studdzi does not make clinical
            or educational diagnoses, nor claim verified educational
            effectiveness.
          </p>
        </div>

        {/* Safeguarding & Student Privacy Boundary Notice */}
        <div className="border-2 border-[#171717] bg-[#FBE34D] p-5 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#171717]" />
          <div className="text-xs text-[#171717] space-y-1 leading-relaxed">
            <p className="font-graphic font-bold uppercase tracking-wider">
              Student Privacy &amp; Safeguarding Disclosure Boundary
            </p>
            <p>
              To preserve healthy learning trust and child safety, raw
              day-to-day tutoring transcripts are not dumped here. Sensitive
              safeguarding disclosures are routed under specialist safeguarding
              governance and are <strong>never</strong> automatically forwarded
              to a guardian who could be implicated in a disclosure.
            </p>
          </div>
        </div>

        {/* Parent-Facing Educational Management Hub (moved out of student navigation) */}
        <section className="border-2 border-[#171717] bg-[#FFFDF8] p-6 space-y-3">
          <div className="space-y-1">
            <p className="text-xs font-mono uppercase tracking-wider text-[#4A4A46]">
              Parent Educational Management
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#171717]">
              Resources, study plans, assessments &amp; curriculum settings
            </h2>
            <p className="text-xs text-[#4A4A46] max-w-3xl">
              To keep the student experience focused on a calm tutoring conversation,
              detailed resource review, study plans, upcoming assessments, and
              teacher-specific curriculum settings live here for parents and guardians.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/resources"
              className="px-4 py-2.5 bg-[#171717] text-[#F5F1E8] text-xs font-bold hover:opacity-85"
            >
              Uploaded resources &amp; study plans
            </Link>
            <Link
              href="/assessments"
              className="px-4 py-2.5 border-2 border-[#171717] bg-[#FBE34D] text-[#171717] text-xs font-bold"
            >
              Upcoming assessments
            </Link>
            <Link
              href="/subjects"
              className="px-4 py-2.5 border-2 border-[#171717] bg-[#F8F5ED] text-[#171717] text-xs font-bold"
            >
              Curriculum &amp; teacher methods
            </Link>
            <Link
              href="/privacy"
              className="px-4 py-2.5 border-2 border-[#171717] bg-[#F8F5ED] text-[#171717] text-xs font-bold"
            >
              Privacy &amp; consent settings
            </Link>
          </div>
        </section>

        <div className="grid lg:grid-cols-2 gap-6">
          {links.map((link) => {
            const student = link.studentProfile;
            const allMastery = student.subjects.flatMap(
              (s) => s.masteryEstimates
            );
            const independentCount = allMastery.filter(
              (m) => m.masteryLevel >= 0.72
            ).length;
            const assistedCount = allMastery.filter(
              (m) => m.masteryLevel >= 0.45 && m.masteryLevel < 0.72
            ).length;
            const supportCount = allMastery.filter(
              (m) => m.masteryLevel < 0.45
            ).length;
            const researchOn = Boolean(
              student.researchEligibility?.researchOptIn
            );

            return (
              <div
                key={link.id}
                className="bg-[#FFFDF8] border-2 border-[#171717] p-6 space-y-5"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[#DDD6C7] pb-4">
                  <div>
                    <span className="text-[11px] font-mono text-[#4A4A46] flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {student.educationalStage} · {student.ageBand} ·{" "}
                      {link.status}
                    </span>
                    <h2 className="font-editorial text-3xl text-[#171717] mt-1">
                      {student.account.displayName}
                    </h2>
                    <p className="text-xs text-[#4A4A46]">
                      {student.curriculumFramework} · {student.country}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-mono px-2.5 py-1 border border-[#171717] ${
                      researchOn ? "bg-[#FBE34D]" : "bg-[#F5F1E8]"
                    }`}
                  >
                    Research: {researchOn ? "OPTED IN" : "OFF (DEFAULT)"}
                  </span>
                </div>

                {/* Independent vs Assisted vs Support Breakdown */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 border border-[#171717] bg-[#C4D98B]">
                    <p className="font-editorial text-3xl text-[#171717]">
                      {independentCount}
                    </p>
                    <p className="text-[11px] font-mono">Independent</p>
                  </div>
                  <div className="p-3 border border-[#171717] bg-[#FBE34D]">
                    <p className="font-editorial text-3xl text-[#171717]">
                      {assistedCount}
                    </p>
                    <p className="text-[11px] font-mono">Assisted</p>
                  </div>
                  <div className="p-3 border border-[#171717] bg-[#F5B9D3]">
                    <p className="font-editorial text-3xl text-[#171717]">
                      {supportCount}
                    </p>
                    <p className="text-[11px] font-mono">Needs Support</p>
                  </div>
                </div>

                {/* Active Subjects & Session Summary */}
                <div className="p-4 border border-[#171717] bg-[#F5F1E8] space-y-2">
                  <p className="text-xs font-graphic font-bold text-[#171717]">
                    Topics Studied ({student.subjects.length} subjects) &amp;
                    Retention Notes
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {student.subjects.map((s) => (
                      <span
                        key={s.id}
                        className="text-xs px-2.5 py-1 bg-[#FFFDF8] border border-[#171717] text-[#171717] font-medium"
                      >
                        {s.name}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-[#4A4A46] pt-1">
                    {student.studySessions.length} recent study session(s)
                    logged · Retention checks scheduled conservatively based on
                    practice recency.
                  </p>
                </div>

                {/* Permission & Consent Actions */}
                <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                  {link.canViewProgress && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E5F4FE] border border-[#171717]">
                      <CheckCircle2 className="w-3 h-3" /> Progress Oversight
                    </span>
                  )}
                  {link.canManageConsent && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E5F4FE] border border-[#171717]">
                      <ShieldCheck className="w-3 h-3" /> Consent &amp; Deletion
                      Control
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-3 pt-2 border-t border-[#DDD6C7]">
                  <Link
                    href={`/privacy?student=${student.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-xs font-graphic font-bold hover:bg-[#079CF5] hover:text-[#171717]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Consent, Data Export &amp; Deletion
                  </Link>
                  <Link
                    href="/dashboard"
                    className="px-4 py-2 border-2 border-[#171717] bg-[#FFFDF8] text-[#171717] text-xs font-graphic font-bold hover:bg-[#FBE34D]"
                  >
                    Inspect Student Home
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
