import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  FileUp,
  Mic,
  MessageSquareText,
  Play,
  ShieldCheck,
} from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { getLongitudinalStudentProfile } from "@/modules/student-intelligence/longitudinal-profile";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import {
  ConceptualStillLife,
  TutorIdentityVisual,
} from "@/components/brand/ConceptualArtworks";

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

  // Factual continuity line grounded strictly in approved Vault 1 evidence (never invented)
  const continuityLine =
    longitudinal.improvedObjectives.length > 0 && nextObjective
      ? `You've shown independent progress on ${longitudinal.improvedObjectives.length} topic(s) so far. Ready to spend a little time on ${nextObjective.title} in ${nextObjective.subjectName} today?`
      : nextObjective
      ? `I've lined up a short, calm session on ${nextObjective.title} (${nextObjective.subjectName}) based on your classwork. Sound good?`
      : "Pick Mathematics or English below, or upload a photo of today's class sheet to get started.";

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
        {/* Editorial Greeting & Recognisable Tutor Presence */}
        <section className="grid lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 border-2 border-[#171717] bg-[#FFFDF8] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-mono uppercase tracking-wider text-[#4A4A46]">
                {profile.educationalStage} · {profile.curriculumFramework} ·{" "}
                {profile.country}
              </p>
              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl text-[#171717] leading-[1.02]">
                Welcome back, {firstName}
              </h1>
              <p className="text-base sm:text-lg text-[#171717]/85 leading-relaxed max-w-2xl">
                &ldquo;{continuityLine}&rdquo;
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/study"
                className="inline-flex items-center gap-2 px-5 py-3 border-2 border-[#171717] bg-[#FBE34D] text-[#171717] text-sm font-graphic font-bold hover:bg-[#079CF5] transition-colors min-h-[48px]"
              >
                <Mic className="w-4 h-4" />
                Talk with Tutor (Simulated Voice)
              </Link>
              <Link
                href="/study"
                className="inline-flex items-center gap-2 px-5 py-3 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-sm font-graphic font-bold hover:bg-[#FF382C] transition-colors min-h-[48px]"
              >
                <MessageSquareText className="w-4 h-4" />
                Type Instead
              </Link>
              <Link
                href="/resources"
                className="inline-flex items-center gap-2 px-5 py-3 border-2 border-[#171717] bg-[#FFFDF8] text-[#171717] text-sm font-graphic font-semibold hover:bg-[#F5F1E8] transition-colors min-h-[48px]"
              >
                <FileUp className="w-4 h-4" />
                Upload Schoolwork
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-4">
            <TutorIdentityVisual
              approach="evolving_visual_identity"
              state="waiting"
              subject="mathematics"
              tutorName="Pip"
            />
            <div className="flex-1 border-2 border-[#171717] bg-[#C4D98B] p-5 flex flex-col justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono uppercase font-bold text-[#171717]">
                  Today&apos;s Adaptive Plan
                </p>
                <h2 className="font-editorial text-2xl text-[#171717] mt-1">
                  {nextObjective
                    ? nextObjective.title
                    : "Choose a Maths or English step"}
                </h2>
                <p className="text-xs text-[#171717]/85 mt-1 leading-relaxed">
                  {nextObjective
                    ? nextObjective.plainEnglishRecommendation
                    : "Short, focused practice — stop or take a break whenever you like."}
                </p>
              </div>
              <Link
                href="/study"
                className="inline-flex items-center justify-between px-4 py-2.5 border-2 border-[#171717] bg-[#FFFDF8] text-xs font-graphic font-bold hover:bg-[#171717] hover:text-[#F5F1E8] transition-colors"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5" />
                  Resume or Start Short Relay
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Equal Flagship Workspaces: Mathematics & English */}
        <section className="grid md:grid-cols-2 gap-6">
          <Link
            href="/study?subject=mathematics"
            className="group border-2 border-[#171717] bg-[#079CF5] text-[#171717] p-6 flex flex-col justify-between gap-4 hover:translate-y-[-2px] transition-transform"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-mono uppercase font-bold px-2 py-0.5 bg-[#171717] text-[#F5F1E8]">
                  Mathematics Workspace
                </span>
                <h2 className="font-editorial text-3xl sm:text-4xl mt-2">
                  Fractions, Division &amp; Algebra
                </h2>
                <p className="text-xs sm:text-sm mt-1">
                  Interactive visual tools + working canvas following your
                  teacher&apos;s exact method.
                </p>
              </div>
              <ArrowRight className="w-6 h-6 shrink-0 group-hover:translate-x-1 transition-transform" />
            </div>
            <ConceptualStillLife
              concept="fraction-citrus"
              className="aspect-[16/9] w-full"
              showPlaceholderBadge={false}
            />
          </Link>

          <Link
            href="/study?subject=english"
            className="group border-2 border-[#171717] bg-[#FF382C] text-[#F5F1E8] p-6 flex flex-col justify-between gap-4 hover:translate-y-[-2px] transition-transform"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-mono uppercase font-bold px-2 py-0.5 bg-[#171717] text-[#F5F1E8]">
                  English Workspace
                </span>
                <h2 className="font-editorial text-3xl sm:text-4xl mt-2">
                  Reading Evidence &amp; Writing Studio
                </h2>
                <p className="text-xs sm:text-sm mt-1 text-[#F5F1E8]/95">
                  Highlight text clues, draft paragraphs in your own words, and
                  get constructive rubric feedback.
                </p>
              </div>
              <ArrowRight className="w-6 h-6 shrink-0 group-hover:translate-x-1 transition-transform" />
            </div>
            <ConceptualStillLife
              concept="folded-book"
              className="aspect-[16/9] w-full"
              showPlaceholderBadge={false}
            />
          </Link>
        </section>

        {/* Your Subjects + Upcoming Assessments + Clear Progress Summary */}
        <section className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 border-2 border-[#171717] bg-[#FFFDF8] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#DDD6C7] pb-3">
              <h2 className="font-editorial text-2xl text-[#171717]">
                Your Enrolled Subjects
              </h2>
              <Link
                href="/subjects"
                className="text-xs font-graphic font-bold underline"
              >
                All subjects
              </Link>
            </div>
            <div className="divide-y divide-[#DDD6C7]">
              {profile.subjects.map((subject) => (
                <Link
                  key={subject.id}
                  href={`/subjects/${subject.id}`}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-[#F5F1E8] px-2 -mx-2 transition-colors"
                >
                  <div>
                    <span className="text-[11px] font-mono text-[#4A4A46]">
                      {subject.code} · {subject.targetLevel}
                    </span>
                    <h3 className="font-graphic font-bold text-base text-[#171717]">
                      {subject.name}
                    </h3>
                  </div>
                  <span className="text-xs font-mono px-2.5 py-1 border border-[#171717] bg-[#F5F1E8]">
                    {subject.objectives.length} topics
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="border-2 border-[#171717] bg-[#FFFDF8] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl text-[#171717] flex items-center gap-2">
                  <CalendarCheck className="w-5 h-5" />
                  Upcoming Assessments
                </h2>
                <Link
                  href="/assessments"
                  className="text-xs font-graphic font-bold underline"
                >
                  Plan
                </Link>
              </div>
              {profile.assessments.length === 0 ? (
                <p className="text-xs text-[#4A4A46]">
                  No upcoming assessments added yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {profile.assessments.slice(0, 3).map((a) => (
                    <div
                      key={a.id}
                      className="p-3 border border-[#171717] bg-[#F5F1E8]"
                    >
                      <p className="text-sm font-graphic font-bold text-[#171717]">
                        {a.title}
                      </p>
                      <p className="text-xs text-[#4A4A46] mt-0.5">
                        {a.subject.name} · Due{" "}
                        {new Date(a.dueDate).toLocaleDateString("en-NZ", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-2 border-[#171717] bg-[#F5B9D3] p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-graphic font-bold text-[#171717]">
                <ShieldCheck className="w-4 h-4" />
                Calm, Private Learning Space
              </div>
              <p className="text-xs text-[#171717]/90 leading-relaxed">
                No leaderboards, no streak pressure, and your work stays private
                in Vault 1. Check your{" "}
                <Link href="/progress" className="underline font-bold">
                  learning progress
                </Link>{" "}
                anytime.
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
