import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getPrivacySnapshotForStudent } from "@/modules/privacy-consent";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { PrivacySettingsClient } from "@/components/PrivacySettingsClient";

export default async function PrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string }>;
}) {
  const query = await searchParams;
  const { session, studentProfileId } = await resolveActiveStudentContext(
    query.student
  );

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Privacy & Consent Settings" />
      </AppShell>
    );
  }

  const { profile, auditEvents } = await getPrivacySnapshotForStudent(
    session,
    studentProfileId
  );

  return (
    <AppShell session={session}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45]">
            Privacy & Consent Engine · Vault 1 & Vault 2 Gate
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#181A19] mt-1">
            Privacy & Consent Settings — {profile.account.displayName}
          </h1>
          <p className="text-sm text-[#575B58] mt-1">
            Engineering governance controls for versioned consents, optional
            research participation, data export/deletion requests, and audit
            logging (pending formal legal review prior to production launch).
          </p>
        </div>

        <PrivacySettingsClient
          studentProfileId={profile.id}
          studentName={profile.account.displayName}
          actorRole={session.role}
          guardianApprovalRequired={profile.guardianApprovalRequired}
          retentionPolicyDays={profile.retentionPolicyDays}
          initialResearchOptIn={Boolean(
            profile.researchEligibility?.researchOptIn
          )}
          consentRecords={profile.consentRecords.map((c) => ({
            id: c.id,
            consentType: c.consentType,
            policyVersion: c.policyVersion,
            status: c.status,
            provenance: c.provenance,
            grantedAt: c.grantedAt.toISOString(),
            grantedByName: c.grantedByAccount.displayName,
          }))}
          governanceRequests={profile.governanceRequests.map((g) => ({
            id: g.id,
            requestType: g.requestType,
            status: g.status,
            requestedAt: g.requestedAt.toISOString(),
            notes: g.notes,
          }))}
          auditEvents={auditEvents.map((ev) => ({
            id: ev.id,
            action: ev.action,
            vaultBoundary: ev.vaultBoundary,
            outcome: ev.outcome,
            reason: ev.reason,
            createdAt: ev.createdAt.toISOString(),
          }))}
        />
      </div>
    </AppShell>
  );
}
