import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { getLongitudinalStudentProfile } from "@/modules/student-intelligence/longitudinal-profile";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { FounderPhotoSlot } from "@/components/brand/FounderPhotoSlot";

function formatEvidenceStatus(
  masteryLevel: number,
  evidenceCount: number,
  confidenceInterval: number
): string {
  if (evidenceCount === 0) return "Getting started";
  if (confidenceInterval >= 0.28 && masteryLevel >= 0.5) return "Ready to review";
  if (masteryLevel >= 0.85 && evidenceCount >= 3) return "Retained over time";
  if (masteryLevel >= 0.72) return "Understood independently";
  if (masteryLevel >= 0.45) return "Understood with hints";
  return "Practising";
}

export default async function DashboardPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Student Home" />
      </AppShell>
    );
  }

  const [profile, longitudinal] = await Promise.all([
    getStudentDashboardData(session, studentProfileId),
    getLongitudinalStudentProfile(session, studentProfileId),
  ]);

  const firstName = profile.account.displayName.split(" ")[0];
  const nextObjective = longitudinal.recommendedNextObjective;

  const supportingCopy = nextObjective
    ? `Ready for a little Maths and English? Up next: ${nextObjective.title}.`
    : "Ready for a little Maths and English?";

  const mathsSubject = profile.subjects.find((s) =>
    s.name.toLowerCase().includes("math")
  );
  const englishSubject = profile.subjects.find((s) =>
    s.name.toLowerCase().includes("english")
  );

  const mathsHeadline =
    nextObjective && nextObjective.subjectName.toLowerCase().includes("math")
      ? nextObjective.title
      : "Making fractions click.";

  const englishHeadline =
    nextObjective && nextObjective.subjectName.toLowerCase().includes("english")
      ? nextObjective.title
      : "Between the lines.";

  const progressHighlights = profile.masteryEstimates.slice(0, 3);

  return (
    <AppShell session={session} headerBg="#079CF5">
      {/* 1. ELECTRIC BLUE PERSONALISED GREETING POSTER */}
      <section className="w-full bg-[#079CF5] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-6 pb-12 sm:pt-10 sm:pb-16">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]">
                YOUR STUDY SPACE
              </p>
              <h1 className="font-editorial text-[3.5rem] sm:text-[5rem] lg:text-[6rem] text-[#111111] leading-[0.93] tracking-[-0.02em]">
                Hello, {firstName}.
                <br />
                <span className="italic">What&apos;s next?</span>
              </h1>
              <p className="text-base sm:text-xl text-[#111111]/90 leading-snug max-w-xl">
                {supportingCopy}
              </p>

              {/* Primary Voice Action + Clear Text Alternative */}
              <div className="flex flex-wrap items-center gap-6 pt-2">
                <Link
                  href="/study"
                  className="inline-flex items-center gap-3 px-7 py-4 bg-[#111111] text-[#F8F5ED] text-sm sm:text-base font-semibold hover:opacity-85 transition-opacity min-h-[52px]"
                >
                  Talk to my tutor
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/study?mode=type"
                  className="text-sm sm:text-base font-semibold text-[#111111] hover:opacity-75 transition-opacity underline underline-offset-4"
                >
                  Type instead
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 hidden sm:block">
              <FounderPhotoSlot
                slotId="student-hero"
                className="aspect-[3/2]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. TWO ADJACENT FULL-BLEED SUBJECT SECTIONS (Lemon Yellow Maths | Bubblegum Pink English) */}
      <section className="w-full grid lg:grid-cols-2">
        {/* 01 / MATHS — Lemon Yellow (#FBE34D) */}
        <Link
          href="/study?subject=mathematics"
          className="group bg-[#FBE34D] text-[#111111] px-5 sm:px-8 lg:px-12 py-12 sm:py-14 grid grid-cols-12 gap-6 items-center"
        >
          <div className="col-span-7 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]">
              01 / MATHS
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-[0.96] tracking-[-0.015em] text-[#111111]">
              {mathsHeadline}
            </h2>
            <p className="text-sm text-[#111111]/85">
              {mathsSubject
                ? `10 min · ${mathsSubject.objectives.length} topics`
                : "10 min · Practice"}
            </p>
            <span className="inline-flex items-center gap-2 font-semibold text-sm sm:text-base pt-2 group-hover:translate-x-1 transition-transform">
              Continue
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
          <div className="col-span-5">
            <FounderPhotoSlot
              slotId="student-maths"
              className="aspect-[4/3]"
            />
          </div>
        </Link>

        {/* 02 / ENGLISH — Bubblegum Pink (#F5B9D3) */}
        <Link
          href="/study?subject=english"
          className="group bg-[#F5B9D3] text-[#111111] px-5 sm:px-8 lg:px-12 py-12 sm:py-14 grid grid-cols-12 gap-6 items-center"
        >
          <div className="col-span-7 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]">
              02 / ENGLISH
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-[0.96] tracking-[-0.015em] text-[#111111]">
              {englishHeadline}
            </h2>
            <p className="text-sm text-[#111111]/85">
              {englishSubject
                ? `15 min · ${englishSubject.objectives.length} topics`
                : "15 min · Reading"}
            </p>
            <span className="inline-flex items-center gap-2 font-semibold text-sm sm:text-base pt-2 group-hover:translate-x-1 transition-transform">
              Continue
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
          <div className="col-span-5">
            <FounderPhotoSlot
              slotId="student-english"
              className="aspect-[4/3]"
            />
          </div>
        </Link>
      </section>

      {/* 3. WARM OFF-WHITE (#F8F5ED) UPLOAD & EVIDENCE-BACKED PROGRESS */}
      <section className="w-full bg-[#F8F5ED] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-12 sm:py-14 space-y-10">
          {/* Something from school? */}
          <div className="space-y-2 pb-10 border-b border-[#111111]/30">
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#111111]">
              Something from school?
            </h2>
            <p className="text-sm sm:text-base text-[#111111]/80">
              Photograph or upload your schoolwork.
            </p>
            <div className="pt-2">
              <Link
                href="/resources"
                className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-[#111111] hover:opacity-75 transition-opacity"
              >
                <Plus className="w-4 h-4" />
                Upload schoolwork
              </Link>
            </div>
          </div>

          {/* Look how far you've come. */}
          <div className="space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#111111]">
                Look how far you&apos;ve come.
              </h2>
              <Link
                href="/progress"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111111] underline underline-offset-4 hover:opacity-75"
              >
                See full progress
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {progressHighlights.length === 0 ? (
              <p className="text-sm text-[#4A4A46]">
                Complete your first practice session to start building your
                learning record.
              </p>
            ) : (
              <div className="grid sm:grid-cols-3 gap-6">
                {progressHighlights.map((m) => (
                  <div key={m.id} className="space-y-1">
                    <p className="font-semibold text-base text-[#111111]">
                      {m.objective.title}
                    </p>
                    <p className="text-sm text-[#4A4A46]">
                      {formatEvidenceStatus(
                        m.masteryLevel,
                        m.evidenceCount,
                        m.confidenceInterval
                      )}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Upcoming Assessments (only shown when real Vault 1 assessments exist) */}
            {profile.assessments.length > 0 && (
              <div className="pt-6 border-t border-[#111111]/15 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]/75">
                    Coming up
                  </h3>
                  <Link
                    href="/assessments"
                    className="text-xs font-semibold text-[#111111] underline underline-offset-4"
                  >
                    All assessments
                  </Link>
                </div>
                <ul className="grid sm:grid-cols-3 gap-4">
                  {profile.assessments.slice(0, 3).map((a) => (
                    <li key={a.id} className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#111111]">
                        {a.title}
                      </p>
                      <p className="text-xs text-[#4A4A46]">
                        Due{" "}
                        {new Date(a.dueDate).toLocaleDateString("en-NZ", {
                          day: "numeric",
                          month: "short",
                        })}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
