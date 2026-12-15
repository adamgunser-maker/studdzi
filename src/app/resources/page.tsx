import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { EditorialUploadClient } from "@/components/workspaces/EditorialUploadClient";
import { ClassroomWorkspaceClient } from "@/components/ClassroomWorkspaceClient";

export default async function ResourcesPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Schoolwork Upload" />
      </AppShell>
    );
  }

  const profile = await getStudentDashboardData(session, studentProfileId);

  return (
    <AppShell session={session} headerBg="#079CF5">
      {/* TURQUOISE (#40C9C6) UPLOAD BANNER */}
      <section className="w-full bg-[#40C9C6] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-6 sm:py-8 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
          <h1 className="font-editorial text-[3.5rem] sm:text-[4.75rem] lg:text-[5.5rem] leading-[0.9] tracking-[-0.02em] text-[#111111]">
            Upload.
          </h1>
          <div className="hidden sm:block w-px h-14 bg-[#111111]/40" aria-hidden="true" />
          <p className="text-base sm:text-xl font-medium text-[#111111] max-w-lg leading-snug">
            Add your schoolwork so we can help you learn, practise and get ready.
          </p>
        </div>
      </section>

      {/* Two Differentiated Upload Workflows + Multi-Page Review */}
      <EditorialUploadClient />

      {/* Preserved Quarantine-First Curriculum Extraction & Study Plan Engine */}
      <section className="w-full bg-[#F8F5ED] border-t border-[#111111]/15">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#111111]">
              Saved materials, extraction review &amp; study plan
            </h2>
            <span className="text-xs text-[#4A4A46] flex flex-wrap items-center gap-3">
              <span>Development quarantine active · Production malware scanning pending</span>
              <a
                href="/api/founder-demo/sample-booklet?subject=maths"
                className="underline font-semibold text-[#111111]"
              >
                Sample Maths booklet (.txt)
              </a>
              <a
                href="/api/founder-demo/sample-booklet?subject=english"
                className="underline font-semibold text-[#111111]"
              >
                Sample English booklet (.txt)
              </a>
            </span>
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
      </section>
    </AppShell>
  );
}
