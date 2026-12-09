import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  FileUp,
  MessageSquareText,
  ShieldCheck,
  Target,
} from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { getLongitudinalStudentProfile } from "@/modules/student-intelligence/longitudinal-profile";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";

export default async function DashboardPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Student Dashboard" />
      </AppShell>
    );
  }

  const [profile, longitudinal] = await Promise.all([
    getStudentDashboardData(session, studentProfileId),
    getLongitudinalStudentProfile(session, studentProfileId),
  ]);
  const avgMastery =
    profile.masteryEstimates.length > 0
      ? Math.round(
          (profile.masteryEstimates.reduce((acc, m) => acc + m.masteryLevel, 0) /
            profile.masteryEstimates.length) *
            100
        )
      : 0;

  const goals = Array.isArray(profile.learningGoals)
    ? (profile.learningGoals as string[])
    : [];

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45]">
              {profile.educationalStage} · {profile.curriculumFramework} ·{" "}
              {profile.country}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#181A19] mt-1">
              Welcome back,{" "}
              {profile.account.displayName.split(" ")[0]}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/study"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35] transition-colors"
            >
              <MessageSquareText className="w-4 h-4" />
              Open Study Session
            </Link>
            <Link
              href="/resources"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E7E2D8] text-[#181A19] text-sm font-medium hover:bg-[#F3EFE7] transition-colors"
            >
              <FileUp className="w-4 h-4" />
              Upload Resource
            </Link>
          </div>
        </div>

        {/* Adaptive Next Study Relay (jargon-free student guidance) */}
        {longitudinal.recommendedNextObjective && (
          <div className="bg-[#EAF2EF] border border-[#C7DDD4] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1E4D45]">
                Recommended Next Short Study Relay
              </p>
              <h2 className="font-serif text-2xl text-[#181A19]">
                {longitudinal.recommendedNextObjective.title} (
                {longitudinal.recommendedNextObjective.subjectName})
              </h2>
              <p className="text-sm text-[#3A4742]">
                {longitudinal.recommendedNextObjective.plainEnglishRecommendation}
              </p>
              <p className="text-xs text-[#4F5D57]">
                {longitudinal.improvedObjectives.length > 0
                  ? `Improved independently on ${longitudinal.improvedObjectives.length} topic(s) · ${longitudinal.completedRelaysCount} completed study relay(s).`
                  : "Short, focused practice helps build lasting understanding—you can stop whenever you feel done."}
              </p>
            </div>
            <Link
              href="/study"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35] whitespace-nowrap self-start md:self-center"
            >
              Start Short Relay
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5">
            <p className="text-xs text-[#575B58]">Active Subjects</p>
            <p className="font-serif text-3xl font-medium text-[#181A19] mt-1">
              {profile.subjects.length}
            </p>
            <p className="text-[11px] font-mono text-[#1E4D45] mt-1">
              Curriculum-scoped
            </p>
          </div>
          <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5">
            <p className="text-xs text-[#575B58]">Average Mastery</p>
            <p className="font-serif text-3xl font-medium text-[#181A19] mt-1">
              {avgMastery}%
            </p>
            <p className="text-[11px] font-mono text-[#575B58] mt-1">
              Across {profile.masteryEstimates.length} objectives
            </p>
          </div>
          <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5">
            <p className="text-xs text-[#575B58]">Upcoming Assessments</p>
            <p className="font-serif text-3xl font-medium text-[#181A19] mt-1">
              {profile.assessments.length}
            </p>
            <p className="text-[11px] font-mono text-[#B87A3D] mt-1">
              Tracked in Vault 1
            </p>
          </div>
          <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5">
            <p className="text-xs text-[#575B58]">Research Opt-In</p>
            <p className="font-serif text-3xl font-medium text-[#181A19] mt-1">
              {profile.researchEligibility?.researchOptIn ? "On" : "Off"}
            </p>
            <p className="text-[11px] font-mono text-[#1E4D45] mt-1">
              Default disabled
            </p>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Subjects */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-medium text-[#181A19] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#1E4D45]" />
                Your Subjects
              </h2>
              <Link
                href="/subjects"
                className="text-xs font-medium text-[#1E4D45] hover:underline"
              >
                View all
              </Link>
            </div>

            <div className="space-y-3">
              {profile.subjects.map((subject) => {
                const subMastery =
                  subject.masteryEstimates.length > 0
                    ? Math.round(
                        (subject.masteryEstimates.reduce(
                          (a, b) => a + b.masteryLevel,
                          0
                        ) /
                          subject.masteryEstimates.length) *
                          100
                      )
                    : 0;
                return (
                  <Link
                    key={subject.id}
                    href={`/subjects/${subject.id}`}
                    className="block bg-white border border-[#E7E2D8] rounded-2xl p-5 hover:border-[#1E4D45]/40 transition-colors group"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-[11px] font-mono text-[#575B58]">
                          {subject.code} · {subject.targetLevel}
                        </span>
                        <h3 className="font-serif text-lg font-medium text-[#181A19] group-hover:text-[#1E4D45] mt-0.5">
                          {subject.name}
                        </h3>
                        <p className="text-xs text-[#575B58] mt-1">
                          {subject.objectives.length} curriculum objectives ·{" "}
                          {subject._count.resources} private resources
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-lg font-serif font-semibold text-[#1E4D45]">
                          {subMastery}%
                        </span>
                        <p className="text-[11px] text-[#575B58]">Mastery</p>
                      </div>
                    </div>
                    <div className="mt-3 h-1.5 w-full rounded-full bg-[#F3EFE7] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#1E4D45]"
                        style={{ width: `${subMastery}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right Column: Assessments + Goals + Safety */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-medium text-[#181A19] flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-[#B87A3D]" />
                  Upcoming Assessments
                </h2>
                <Link
                  href="/assessments"
                  className="text-xs font-medium text-[#1E4D45] hover:underline"
                >
                  Overview
                </Link>
              </div>
              {profile.assessments.length === 0 ? (
                <p className="text-xs text-[#575B58]">
                  No upcoming assessments scheduled yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {profile.assessments.slice(0, 3).map((a) => (
                    <div
                      key={a.id}
                      className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-[#181A19]">
                          {a.title}
                        </span>
                        <span className="text-xs font-mono text-[#1E4D45]">
                          {Math.round(a.readinessScore * 100)}% ready
                        </span>
                      </div>
                      <p className="text-xs text-[#575B58] mt-1">
                        {a.subject.name} · Due{" "}
                        {new Date(a.dueDate).toLocaleDateString("en-GB", {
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

            <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5 space-y-3">
              <h2 className="font-serif text-lg font-medium text-[#181A19] flex items-center gap-2">
                <Target className="w-4 h-4 text-[#1E4D45]" />
                Current Learning Goals
              </h2>
              <ul className="space-y-2">
                {goals.map((goal) => (
                  <li
                    key={goal}
                    className="text-xs text-[#575B58] flex items-start gap-2"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-[#1E4D45] shrink-0 mt-0.5" />
                    <span>{goal}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-[#EAF2EF] border border-[#1E4D45]/20 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1E4D45]">
                <ShieldCheck className="w-4 h-4" />
                Active Safeguards
              </div>
              <p className="text-xs text-[#2B4742] leading-relaxed">
                Curriculum boundaries and server-side account isolation are
                active. Your private records in Vault 1 are never visible to
                other students or used for general AI training.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
