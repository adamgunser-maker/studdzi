import Link from "next/link";
import { ArrowRight, FileUp, MessageSquareText, Mic } from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { getLongitudinalStudentProfile } from "@/modules/student-intelligence/longitudinal-profile";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { FounderPhotoSlot } from "@/components/brand/FounderPhotoSlot";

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

  // Evidence-driven personalised line in calm, plain human language (zero developer jargon)
  const supportingCopy = nextObjective
    ? `A little Maths. A little English. Today's suggestion: ${nextObjective.title}.`
    : "A little Maths. A little English. A lot of figuring things out.";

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

  const independentCount = profile.masteryEstimates.filter(
    (m) => m.masteryLevel >= 0.72
  ).length;
  const practisingCount = profile.masteryEstimates.filter(
    (m) => m.masteryLevel < 0.72
  ).length;

  return (
    <AppShell session={session} headerBg="#079CF5">
      {/* 1. ELECTRIC BLUE PERSONALISED GREETING POSTER */}
      <section className="w-full bg-[#079CF5] text-[#171717]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-8 pb-14 sm:pt-12 sm:pb-20 space-y-8">
          <div className="space-y-4 max-w-4xl">
            <h1 className="font-editorial text-[3.25rem] sm:text-[5rem] lg:text-[6.25rem] text-[#171717] leading-[0.94] tracking-[-0.025em]">
              Hello, {firstName}.
              <br />
              <span className="italic">What&apos;s next?</span>
            </h1>
            <p className="text-lg sm:text-2xl text-[#171717]/90 leading-snug max-w-2xl">
              {supportingCopy}
            </p>
          </div>

          {/* Prominent Voice Interaction + Clear Text Alternative + Schoolwork Upload */}
          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <Link
              href="/study"
              className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#171717] text-[#F5F1E8] text-sm sm:text-base font-graphic font-bold hover:opacity-85 transition-opacity min-h-[52px]"
            >
              <Mic className="w-4 h-4" />
              Talk with your AI tutor
            </Link>
            <Link
              href="/study"
              className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#FFFDF8] text-[#171717] text-sm sm:text-base font-graphic font-bold hover:bg-[#FBE34D] transition-colors min-h-[52px]"
            >
              <MessageSquareText className="w-4 h-4" />
              Type instead
            </Link>
            <Link
              href="/resources"
              className="inline-flex items-center gap-2 px-5 py-4 text-sm sm:text-base font-graphic font-semibold text-[#171717] underline underline-offset-8 decoration-2 hover:opacity-75 transition-opacity min-h-[52px]"
            >
              <FileUp className="w-4 h-4" />
              Upload schoolwork
            </Link>
          </div>
        </div>
      </section>

      {/* 2. TWO LARGE ADJACENT SUBJECT SECTIONS (Lemon Yellow Maths | Bubblegum Pink English) */}
      <section className="w-full grid lg:grid-cols-2">
        {/* Mathematics — Lemon Yellow (#FBE34D) */}
        <Link
          href="/study?subject=mathematics"
          className="group bg-[#FBE34D] text-[#171717] px-6 sm:px-10 lg:px-14 py-14 sm:py-16 flex flex-col justify-between gap-8 transition-opacity"
        >
          <div className="space-y-3">
            <p className="text-xs font-graphic font-bold uppercase tracking-widest text-[#171717]/70">
              Mathematics
            </p>
            <h2 className="font-graphic font-extrabold text-4xl sm:text-5xl lg:text-[3.5rem] leading-[0.96] tracking-[-0.035em]">
              {mathsHeadline}
            </h2>
            <p className="text-base text-[#171717]/80 max-w-md">
              {mathsSubject
                ? `${mathsSubject.objectives.length} topics from your classwork ready to explore.`
                : "Interactive fraction bars, number lines, division, and algebra."}
            </p>
          </div>

          <FounderPhotoSlot
            slotId="student-maths"
            className="aspect-[16/10]"
          />

          <span className="inline-flex items-center gap-2 font-graphic font-bold text-sm sm:text-base group-hover:translate-x-1 transition-transform">
            Open Maths
            <ArrowRight className="w-4 h-4" />
          </span>
        </Link>

        {/* English — Bubblegum Pink (#F5B9D3) */}
        <Link
          href="/study?subject=english"
          className="group bg-[#F5B9D3] text-[#171717] px-6 sm:px-10 lg:px-14 py-14 sm:py-16 flex flex-col justify-between gap-8 transition-opacity"
        >
          <div className="space-y-3">
            <p className="text-xs font-graphic font-bold uppercase tracking-widest text-[#171717]/70">
              English
            </p>
            <h2 className="font-editorial text-5xl sm:text-6xl lg:text-[4rem] leading-[0.95] tracking-[-0.02em]">
              {englishHeadline}
            </h2>
            <p className="text-base text-[#171717]/80 max-w-md">
              {englishSubject
                ? `${englishSubject.objectives.length} reading and writing topics ready to explore.`
                : "Reading clues, strong paragraphs, and constructive feedback."}
            </p>
          </div>

          <FounderPhotoSlot
            slotId="student-english"
            className="aspect-[16/10]"
          />

          <span className="inline-flex items-center gap-2 font-graphic font-bold text-sm sm:text-base group-hover:translate-x-1 transition-transform">
            Open English
            <ArrowRight className="w-4 h-4" />
          </span>
        </Link>
      </section>

      {/* 3. RESTRAINED INDIVIDUAL PROGRESS & UPCOMING ASSESSMENTS (Calm Neutral Surface) */}
      <section className="w-full bg-[#F5F1E8] text-[#171717]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-16 grid md:grid-cols-12 gap-10">
          <div className="md:col-span-6 space-y-4">
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#171717]">
              How things are going
            </h2>
            <p className="text-sm sm:text-base text-[#4A4A46] leading-relaxed">
              {independentCount > 0
                ? `You've shown independent understanding on ${independentCount} topic${independentCount === 1 ? "" : "s"}, with ${practisingCount} more currently in practice.`
                : "Short, calm sessions help ideas stick — take a break whenever you need one."}
            </p>
            <div className="flex flex-wrap gap-6 pt-1">
              <Link
                href="/progress"
                className="inline-flex items-center gap-1.5 text-sm font-graphic font-bold text-[#171717] underline underline-offset-4"
              >
                See full progress
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/subjects"
                className="inline-flex items-center gap-1.5 text-sm font-graphic font-semibold text-[#4A4A46] hover:text-[#171717]"
              >
                All subjects ({profile.subjects.length})
              </Link>
            </div>
          </div>

          <div className="md:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#171717]">
                Coming up
              </h2>
              <Link
                href="/assessments"
                className="text-sm font-graphic font-semibold text-[#4A4A46] hover:text-[#171717]"
              >
                View all
              </Link>
            </div>
            {profile.assessments.length === 0 ? (
              <p className="text-sm text-[#4A4A46]">
                No upcoming assessments added yet. Upload a class sheet to add
                dates automatically.
              </p>
            ) : (
              <ul className="space-y-3">
                {profile.assessments.slice(0, 3).map((a) => (
                  <li
                    key={a.id}
                    className="flex items-baseline justify-between gap-4 border-b border-[#171717]/15 pb-2.5"
                  >
                    <span className="font-graphic font-semibold text-sm sm:text-base text-[#171717]">
                      {a.title}
                    </span>
                    <span className="text-xs text-[#4A4A46] shrink-0">
                      {new Date(a.dueDate).toLocaleDateString("en-NZ", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
