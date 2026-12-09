import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { ClassroomWorkspaceClient } from "@/components/ClassroomWorkspaceClient";

export default async function ResourcesPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Classroom Materials & Study Plan" />
      </AppShell>
    );
  }

  const profile = await getStudentDashboardData(session, studentProfileId);

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#181A19]">
            Classroom Materials & Study Plan
          </h1>
          <p className="text-sm text-[#575B58] mt-1">
            Add class sheets or revision booklets, confirm how your teacher
            wants work shown, and build a calm revision schedule.
          </p>
        </div>

        <ClassroomWorkspaceClient
          studentProfileId={profile.id}
          subjects={profile.subjects.map((s) => ({
            id: s.id,
            name: s.name,
            code: s.code,
          }))}
        />
      </div>
    </AppShell>
  );
}
