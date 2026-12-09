import fs from "node:fs/promises";
import path from "node:path";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import { authProvider } from "@/lib/auth/provider";
import { assertCanAccessStudent } from "@/lib/auth/authorization";
import { AuthorizationError, type AuthSession } from "@/lib/auth/types";
import { runDeterministicStudyTurn } from "@/modules/study-session";
import { withdrawConsentRecord } from "@/modules/privacy-consent";
import {
  withVault1RuntimeRole,
  withVault2ResearchRole,
  withVault3IpRole,
} from "@/lib/vaults/db-roles";
import {
  approveCurriculumScopeVersion,
  correctExtractedPageContent,
  deleteResourceAndInvalidateDerived,
  generateOrRescheduleAssessmentPlan,
  getActiveScopeSnapshotForSubject,
  ingestEducationalResource,
  resolveUnresolvedQuestion,
} from "@/modules/classroom-intelligence/service";

describe("Phase 2 — Security Remediation, Three-Vault DB RLS & End-to-End Booklet Demo (Integration)", () => {
  let mayaSession: AuthSession;
  let samiraSession: AuthSession;
  let guardianSession: AuthSession;
  let mayaMathSubjectId: string;
  let mayaAssessmentId: string;

  beforeAll(async () => {
    const [mayaAcct, samiraAcct, guardianAcct] = await Promise.all([
      prisma.account.findUniqueOrThrow({
        where: { email: "maya.synthetic@studdzi.demo" },
      }),
      prisma.account.findUniqueOrThrow({
        where: { email: "samira.synthetic@studdzi.demo" },
      }),
      prisma.account.findUniqueOrThrow({
        where: { email: "claire.guardian@studdzi.demo" },
      }),
    ]);

    mayaSession = (await authProvider.getSessionByAccountId(mayaAcct.id))!;
    samiraSession = (await authProvider.getSessionByAccountId(samiraAcct.id))!;
    guardianSession = (await authProvider.getSessionByAccountId(guardianAcct.id))!;

    const mayaMath = await prisma.subject.findFirstOrThrow({
      where: {
        studentProfileId: mayaSession.studentProfileId!,
        code: "NCEA-L1-MATH",
      },
    });
    mayaMathSubjectId = mayaMath.id;

    const mayaAssessment = await prisma.assessment.findFirstOrThrow({
      where: {
        studentProfileId: mayaSession.studentProfileId!,
        subjectId: mayaMath.id,
      },
    });
    mayaAssessmentId = mayaAssessment.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("blocks guardian impersonation on study turns and learning outcome recording", async () => {
    await expect(
      runDeterministicStudyTurn(guardianSession, {
        studentProfileId: mayaSession.studentProfileId!,
        subjectId: mayaMathSubjectId,
        message: "Factorise 2x^2 + 7x + 3",
      })
    ).rejects.toThrow(/only the authorised student account/i);

    await expect(
      assertCanAccessStudent(
        guardianSession,
        mayaSession.studentProfileId!,
        "RECORD_LEARNING_OUTCOME"
      )
    ).rejects.toThrow(AuthorizationError);
  });

  it("supports authenticated consent withdrawal and blocks cross-account withdrawal", async () => {
    const tempConsent = await prisma.consentRecord.create({
      data: {
        accountId: mayaSession.accountId,
        studentProfileId: mayaSession.studentProfileId!,
        grantedByAccountId: guardianSession.accountId,
        consentType: "RESOURCE_PROCESSING",
        policyVersion: "2026.2-test",
        status: "GRANTED",
        provenance: "INTEGRATION_TEST",
      },
    });

    // Samira (different student) cannot withdraw Maya's consent
    await expect(
      withdrawConsentRecord(samiraSession, tempConsent.id)
    ).rejects.toThrow(AuthorizationError);

    // Guardian Claire CAN withdraw Maya's consent
    const withdrawn = await withdrawConsentRecord(
      guardianSession,
      tempConsent.id
    );
    expect(withdrawn.status).toBe("WITHDRAWN");
    expect(withdrawn.withdrawnAt).not.toBeNull();

    // Clean up test consent row
    await prisma.consentRecord.delete({ where: { id: tempConsent.id } });
  });

  it("enforces PostgreSQL least-privilege roles and Vault 1 RLS at the database engine level", async () => {
    // 1. studdzi_vault1_runtime pinned to Maya sees ONLY Maya's StudentProfile (0 of Samira's)
    const visibleProfiles = await withVault1RuntimeRole(
      { studentProfileId: mayaSession.studentProfileId! },
      async (tx) => tx.studentProfile.findMany({ select: { id: true } })
    );
    expect(visibleProfiles.map((p) => p.id)).toEqual([
      mayaSession.studentProfileId!,
    ]);

    // 2. studdzi_vault1_runtime CANNOT read Vault 2 MinimisedResearchOutcome
    await expect(
      withVault1RuntimeRole(
        { studentProfileId: mayaSession.studentProfileId! },
        async (tx) => tx.minimisedResearchOutcome.count()
      )
    ).rejects.toThrow(/permission denied/i);

    // 3. studdzi_vault1_runtime CANNOT write to Vault 3 TeachingStrategy
    await expect(
      withVault1RuntimeRole(
        { studentProfileId: mayaSession.studentProfileId! },
        async (tx) =>
          tx.teachingStrategy.create({
            data: {
              key: "unauthorised-vault1-write",
              name: "Should Fail",
              pedagogicalFamily: "Test",
              description: "Should Fail",
              evidenceSummary: "None",
              promptTemplateRef: "none",
            },
          })
      )
    ).rejects.toThrow(/permission denied/i);

    // 4. studdzi_vault2_research CANNOT read Vault 1 Account or INSERT into Vault 2
    await expect(
      withVault2ResearchRole(async (tx) => tx.account.count())
    ).rejects.toThrow(/permission denied/i);

    await expect(
      withVault2ResearchRole(async (tx) =>
        tx.minimisedResearchOutcome.create({
          data: {
            cohortBucket: "test",
            educationalStage: "PRIMARY",
            curriculumFramework: "NZC",
            strategyKey: "test",
            preMasteryBand: "LOW",
            postMasteryBand: "MED",
            outcomeDeltaBand: "UP",
            consentPolicyVersion: "v1",
          },
        })
      )
    ).rejects.toThrow(/permission denied/i);

    const vault2Count = await withVault2ResearchRole(async (tx) =>
      tx.minimisedResearchOutcome.count()
    );
    expect(vault2Count).toBe(0);

    // 5. studdzi_vault3_ip CANNOT read Vault 1 StudentProfile, CAN read Vault 3 TeachingStrategy
    await expect(
      withVault3IpRole(async (tx) => tx.studentProfile.count())
    ).rejects.toThrow(/permission denied/i);

    const strategyCount = await withVault3IpRole(async (tx) =>
      tx.teachingStrategy.count()
    );
    expect(strategyCount).toBeGreaterThanOrEqual(5);
  });

  it("executes the complete 12-page NZ Year 7 Maths booklet workflow and cascading deletion/invalidation", async () => {
    const pdfPath = path.resolve(
      process.cwd(),
      "fixtures/nz-year7-maths-booklet/nz-year7-maths-revision-booklet.pdf"
    );
    const pdfBuffer = await fs.readFile(pdfPath);

    // 1. Ingest 12-page PDF
    const ingested = await ingestEducationalResource(mayaSession, {
      studentProfileId: mayaSession.studentProfileId!,
      subjectId: mayaMathSubjectId,
      assessmentId: mayaAssessmentId,
      title: "NZ Year 7 Maths Booklet (Integration Test)",
      resourceType: "REVISION_BOOKLET",
      files: [
        {
          filename: "nz-year7-maths-revision-booklet.pdf",
          declaredMimeType: "application/pdf",
          buffer: pdfBuffer,
        },
      ],
    });

    expect(ingested.quarantined).toBe(false);
    expect(ingested.extractionSummary?.pageCount).toBe(12);
    expect(ingested.analysisSummary?.objectives).toBeGreaterThanOrEqual(8);
    expect(ingested.analysisSummary?.methods).toBeGreaterThanOrEqual(6);
    expect(ingested.analysisSummary?.unresolvedQuestions).toBeGreaterThanOrEqual(1);

    const resourceId = ingested.resource.id;

    // 2. Duplicate upload with same checksum rejected (409)
    await expect(
      ingestEducationalResource(mayaSession, {
        studentProfileId: mayaSession.studentProfileId!,
        subjectId: mayaMathSubjectId,
        title: "Duplicate Booklet",
        resourceType: "REVISION_BOOKLET",
        files: [
          {
            filename: "dup.pdf",
            declaredMimeType: "application/pdf",
            buffer: pdfBuffer,
          },
        ],
      })
    ).rejects.toThrow(/Duplicate upload/i);

    // 3. Cross-account deletion attempt by Samira is DENIED
    await expect(
      deleteResourceAndInvalidateDerived(
        samiraSession,
        mayaSession.studentProfileId!,
        resourceId
      )
    ).rejects.toThrow(AuthorizationError);

    // 4. Manual correction preserves original rawExtractedText and logs history
    const page1 = await prisma.resourcePage.findFirstOrThrow({
      where: { resourceId, pageNumber: 1 },
      include: { extractedContents: true },
    });
    const corrected = await correctExtractedPageContent(mayaSession, {
      studentProfileId: mayaSession.studentProfileId!,
      extractedContentId: page1.extractedContents[0].id,
      correctedText: `${page1.extractedContents[0].rawExtractedText}\n[Verified by Maya]`,
      note: "Verified cover page",
    });
    expect(corrected.isManuallyCorrected).toBe(true);
    expect(corrected.rawExtractedText).not.toContain("[Verified by Maya]");
    expect(Array.isArray(corrected.correctionHistoryJson)).toBe(true);

    // 5. Scope approval blocked while open ambiguity exists
    await expect(
      approveCurriculumScopeVersion(mayaSession, {
        studentProfileId: mayaSession.studentProfileId!,
        subjectId: mayaMathSubjectId,
        assessmentId: mayaAssessmentId,
      })
    ).rejects.toThrow(/unresolved clarification question/i);

    // 6. Resolve open ambiguity
    const openQuestions = await prisma.unresolvedQuestion.findMany({
      where: {
        studentProfileId: mayaSession.studentProfileId!,
        subjectId: mayaMathSubjectId,
        status: "OPEN",
      },
    });
    for (const q of openQuestions) {
      const resolved = await resolveUnresolvedQuestion(mayaSession, {
        studentProfileId: mayaSession.studentProfileId!,
        questionId: q.id,
        resolutionText: "Use vertical column subtraction with borrowing shown.",
        createMethodName: "Vertical Column Subtraction",
      });
      expect(resolved.status).toBe("RESOLVED");
      expect(resolved.resolvedByKind).toBe("STUDENT");
    }

    // 7. Approve curriculum scope
    const approvedScope = await approveCurriculumScopeVersion(mayaSession, {
      studentProfileId: mayaSession.studentProfileId!,
      subjectId: mayaMathSubjectId,
      assessmentId: mayaAssessmentId,
    });
    expect(approvedScope.status).toBe("APPROVED");

    // 8. Generate assessment preparation plan
    const plan = await generateOrRescheduleAssessmentPlan(mayaSession, {
      studentProfileId: mayaSession.studentProfileId!,
      assessmentId: mayaAssessmentId,
      maxSessionMinutes: 25,
    });
    expect(plan.sessions.length).toBeGreaterThan(0);

    // 9. Delete resource -> cascades derived data and INVALIDATES approved scope
    const delResult = await deleteResourceAndInvalidateDerived(
      mayaSession,
      mayaSession.studentProfileId!,
      resourceId
    );
    expect(delResult.invalidatedScopeCount).toBeGreaterThanOrEqual(1);

    const remainingRefs = await prisma.evidenceReference.count({
      where: { resourceId },
    });
    expect(remainingRefs).toBe(0);

    const scopeAfterDelete = await getActiveScopeSnapshotForSubject(
      mayaSession.studentProfileId!,
      mayaMathSubjectId
    );
    expect(scopeAfterDelete?.status).toBe("INVALIDATED");
  });
});
