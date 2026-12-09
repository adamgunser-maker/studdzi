import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { authProvider } from "@/lib/auth/provider";
import { AuthorizationError, type AuthSession } from "@/lib/auth/types";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import {
  getPrivacySnapshotForStudent,
  updateResearchParticipation,
} from "@/modules/privacy-consent";
import { listStudentResources } from "@/modules/classroom-intelligence";
import { getGuardianDashboardData } from "@/modules/guardian";
import { getVault2StatusSummary } from "@/modules/collective-intelligence";

describe("Server-Side RBAC, Cross-Account Isolation & Research Defaults (Integration)", () => {
  let mayaSession: AuthSession;
  let samiraSession: AuthSession;
  let guardianSession: AuthSession;
  let adminSession: AuthSession;

  beforeAll(async () => {
    const [mayaAcct, samiraAcct, guardianAcct, adminAcct] = await Promise.all([
      prisma.account.findUniqueOrThrow({
        where: { email: "maya.synthetic@studdzi.demo" },
      }),
      prisma.account.findUniqueOrThrow({
        where: { email: "samira.synthetic@studdzi.demo" },
      }),
      prisma.account.findUniqueOrThrow({
        where: { email: "claire.guardian@studdzi.demo" },
      }),
      prisma.account.findUniqueOrThrow({
        where: { email: "admin.synthetic@studdzi.demo" },
      }),
    ]);

    mayaSession = (await authProvider.getSessionByAccountId(mayaAcct.id))!;
    samiraSession = (await authProvider.getSessionByAccountId(samiraAcct.id))!;
    guardianSession = (await authProvider.getSessionByAccountId(guardianAcct.id))!;
    adminSession = (await authProvider.getSessionByAccountId(adminAcct.id))!;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("confirms all seeded accounts are synthetic and zero real student data exists", async () => {
    const nonSyntheticCount = await prisma.account.count({
      where: { isSynthetic: false },
    });
    expect(nonSyntheticCount).toBe(0);
    expect(authProvider.realRegistrationEnabled).toBe(false);
  });

  it("confirms research participation is disabled by default and Vault 2 is empty", async () => {
    const vault2 = await getVault2StatusSummary();
    expect(vault2.collectionEnabled).toBe(false);
    expect(vault2.totalVault2Rows).toBe(0);
    expect(vault2.optedInProfiles).toBe(0);
    expect(vault2.totalProfiles).toBeGreaterThanOrEqual(3);
  });

  it("prevents Student A (Maya) from accessing Student B (Samira) private records", async () => {
    expect(mayaSession.studentProfileId).toBeTruthy();
    expect(samiraSession.studentProfileId).toBeTruthy();

    // Maya CAN read her own dashboard
    const own = await getStudentDashboardData(
      mayaSession,
      mayaSession.studentProfileId!
    );
    expect(own.id).toBe(mayaSession.studentProfileId);

    // Maya CANNOT read Samira's dashboard
    await expect(
      getStudentDashboardData(mayaSession, samiraSession.studentProfileId!)
    ).rejects.toThrow(AuthorizationError);

    // Maya CANNOT read Samira's private resources
    await expect(
      listStudentResources(mayaSession, samiraSession.studentProfileId!)
    ).rejects.toThrow(/cannot access another student/i);

    // Maya CANNOT read Samira's privacy snapshot
    await expect(
      getPrivacySnapshotForStudent(mayaSession, samiraSession.studentProfileId!)
    ).rejects.toThrow(AuthorizationError);

    // Verify denied access was recorded in Vault 1 AuditEvent
    const deniedEvent = await prisma.auditEvent.findFirst({
      where: {
        actorAccountId: mayaSession.accountId,
        targetStudentId: samiraSession.studentProfileId!,
        outcome: "DENIED",
      },
      orderBy: { createdAt: "desc" },
    });
    expect(deniedEvent).not.toBeNull();
  });

  it("enforces Guardian permissions: can access linked students, denied unlinked student", async () => {
    // Claire IS linked to Maya
    const mayaData = await getStudentDashboardData(
      guardianSession,
      mayaSession.studentProfileId!
    );
    expect(mayaData.id).toBe(mayaSession.studentProfileId);

    // Claire is NOT linked to Samira (adult university student)
    await expect(
      getStudentDashboardData(guardianSession, samiraSession.studentProfileId!)
    ).rejects.toThrow(/guardian does not have active permission/i);

    const guardianLinks = await getGuardianDashboardData(guardianSession);
    const linkedIds = guardianLinks.map((l) => l.studentProfileId);
    expect(linkedIds).toContain(mayaSession.studentProfileId);
    expect(linkedIds).not.toContain(samiraSession.studentProfileId);
  });

  it("enforces server-side role permissions for Guardian Dashboard and minor research opt-in", async () => {
    expect(mayaSession.role).toBe(Role.STUDENT);
    await expect(getGuardianDashboardData(mayaSession)).rejects.toThrow(
      /not permitted/i
    );

    // Minor student Maya cannot self-enable research opt-in without Guardian
    await expect(
      updateResearchParticipation(mayaSession, {
        studentProfileId: mayaSession.studentProfileId!,
        researchOptIn: true,
        policyVersion: "2026.1-synthetic",
      })
    ).rejects.toThrow(/Guardian approval is required/i);

    // Admin can access guardian governance view
    const adminView = await getGuardianDashboardData(adminSession);
    expect(adminView.length).toBeGreaterThanOrEqual(2);
  });
});
