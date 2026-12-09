import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";

export default async function SubjectsIndexPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Subjects" />
      </AppShell>
    );
  }

  const profile = await getStudentDashboardData(session, studentProfileId);

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45]">
            Classroom Intelligence · Vault 1
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#181A19] mt-1">
            Subjects & Curriculum Frameworks
          </h1>
          <p className="text-sm text-[#575B58] mt-1">
            Select a subject to inspect approved curriculum objectives, teacher
            instructions, mastery estimates, and private resources.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {profile.subjects.map((subject) => {
            const masteryAvg =
              subject.masteryEstimates.length > 0
                ? Math.round(
                    (subject.masteryEstimates.reduce(
                      (s, m) => s + m.masteryLevel,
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
                className="bg-white border border-[#E7E2D8] rounded-2xl p-6 hover:border-[#1E4D45]/40 transition-colors flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[#575B58]">
                      {subject.code}
                    </span>
                    <BookOpen className="w-4 h-4 text-[#1E4D45]" />
                  </div>
                  <h2 className="font-serif text-xl font-medium text-[#181A19] group-hover:text-[#1E4D45]">
                    {subject.name}
                  </h2>
                  <p className="text-xs text-[#575B58]">
                    {subject.curriculumFramework} · Target: {subject.targetLevel}
                  </p>
                </div>

                <div className="space-y-2 pt-3 border-t border-[#E7E2D8]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#575B58]">
                      {subject.objectives.length} objectives
                    </span>
                    <span className="font-mono font-semibold text-[#1E4D45]">
                      {masteryAvg}% mastery
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-medium text-[#1E4D45]">
                    Open Subject Dashboard
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
