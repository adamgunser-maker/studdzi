import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { listStudentResources } from "@/modules/classroom-intelligence";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { ResourcesClient } from "@/components/ResourcesClient";

export default async function ResourcesPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Educational Resources" />
      </AppShell>
    );
  }

  const [profile, resources] = await Promise.all([
    getStudentDashboardData(session, studentProfileId),
    listStudentResources(session, studentProfileId),
  ]);

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45]">
            Private Object Storage Abstraction · Vault 1
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#181A19] mt-1">
            Educational Resource Uploads (Placeholder)
          </h1>
          <p className="text-sm text-[#575B58] mt-1">
            Files are stored through Studdzi&apos;s private storage interface,
            never exposed publicly, and never used as general model-training data.
          </p>
        </div>

        <ResourcesClient
          studentProfileId={profile.id}
          subjects={profile.subjects.map((s) => ({
            id: s.id,
            name: s.name,
            code: s.code,
          }))}
          initialResources={resources.map((r) => ({
            id: r.id,
            title: r.title,
            resourceType: r.resourceType,
            mimeType: r.mimeType,
            byteSize: r.byteSize,
            trustLevel: r.trustLevel,
            provenance: r.provenance,
            createdAt: r.createdAt.toISOString(),
            subject: r.subject,
          }))}
        />
      </div>
    </AppShell>
  );
}
