import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { StudySessionClient } from "@/components/StudySessionClient";

export default async function StudyPage({
  searchParams,
}: {
  searchParams: Promise<{ subjectId?: string }>;
}) {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Study Session Workspace" />
      </AppShell>
    );
  }

  const [profile, query] = await Promise.all([
    getStudentDashboardData(session, studentProfileId),
    searchParams,
  ]);

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45]">
            Study Session Interface Placeholder · No Live AI Connected
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#181A19] mt-1">
            Curriculum-Bounded Study Session
          </h1>
          <p className="text-sm text-[#575B58] mt-1">
            Demonstrates independent Safety Engine screening, PII-free Vault 3
            SLM strategy selection, and deterministic mock responses.
          </p>
        </div>

        <StudySessionClient
          studentProfileId={profile.id}
          defaultSubjectId={query.subjectId}
          subjects={profile.subjects.map((s) => ({
            id: s.id,
            name: s.name,
            code: s.code,
            objectives: s.objectives.map((o) => ({
              id: o.id,
              code: o.code,
              title: o.title,
            })),
          }))}
        />
      </div>
    </AppShell>
  );
}
