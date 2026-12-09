import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { OnboardingClient } from "@/components/OnboardingClient";

export default async function OnboardingPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Student Onboarding" />
      </AppShell>
    );
  }

  const profile = await getStudentDashboardData(session, studentProfileId);

  return (
    <AppShell session={session}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45]">
            Synthetic Onboarding Flow · Vault 1
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#181A19] mt-1">
            Configure Learning Profile for {profile.account.displayName}
          </h1>
          <p className="text-sm text-[#575B58] mt-1">
            Tailor curriculum boundaries, subjects, upcoming assessments, and
            practical study preferences without diagnostic labels.
          </p>
        </div>

        <OnboardingClient
          initial={{
            studentProfileId: profile.id,
            educationalStage: profile.educationalStage,
            ageBand: profile.ageBand,
            country: profile.country,
            curriculumFramework: profile.curriculumFramework,
            subjects: profile.subjects.map((s) => ({
              name: s.name,
              code: s.code,
              targetLevel: s.targetLevel,
            })),
            learningGoals: Array.isArray(profile.learningGoals)
              ? (profile.learningGoals as string[])
              : [],
            preferredInteractionMethods: Array.isArray(
              profile.preferredInteractionMethods
            )
              ? (profile.preferredInteractionMethods as string[])
              : [],
            optionalSupportPreferences: Array.isArray(
              profile.optionalSupportPreferences
            )
              ? (profile.optionalSupportPreferences as string[])
              : [],
          }}
        />
      </div>
    </AppShell>
  );
}
