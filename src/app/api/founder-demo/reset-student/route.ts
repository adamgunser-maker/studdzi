import { NextRequest, NextResponse } from "next/server";
import { Prisma, Role, VaultBoundary, AuditOutcome } from "@prisma/client";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { resetHintStateForTesting } from "@/modules/tutor/progressive-hint-engine";

/**
 * Private Founder Testing Reset Endpoint (Phase 6C.1)
 * ============================================================================
 * Safely resets ONLY an explicitly allowlisted synthetic student profile back
 * to a clean baseline so the founder can repeat the 15-step Maths & English
 * learning journeys without touching any other account or Vault 2.
 */

const ALLOWLISTED_SYNTHETIC_EMAILS = new Set([
  "maya.synthetic@studdzi.demo",
  "leo.synthetic@studdzi.demo",
]);

const resetSchema = z.object({
  studentEmail: z
    .enum(["maya.synthetic@studdzi.demo", "leo.synthetic@studdzi.demo"])
    .default("maya.synthetic@studdzi.demo"),
});

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid reset request. Only allowlisted synthetic founder profiles may be reset." },
      { status: 400 }
    );
  }

  const targetEmail = parsed.data.studentEmail;

  // Authorised callers: ADMIN, or the allowlisted synthetic student resetting their own test profile
  const isOwnerSyntheticStudent =
    session.role === Role.STUDENT &&
    ALLOWLISTED_SYNTHETIC_EMAILS.has(session.email) &&
    session.email === targetEmail;

  if (!session.isSynthetic || (session.role !== Role.ADMIN && !isOwnerSyntheticStudent)) {
    return NextResponse.json(
      {
        error:
          "Forbidden: Only an authenticated ADMIN or the allowlisted synthetic founder test student may reset this fictional profile.",
      },
      { status: 403 }
    );
  }

  const account = await prisma.account.findUnique({
    where: { email: targetEmail },
    include: { studentProfile: true },
  });

  if (!account || !account.isSynthetic || !account.studentProfile) {
    return NextResponse.json(
      { error: "Allowlisted synthetic student profile not found." },
      { status: 404 }
    );
  }

  const studentProfileId = account.studentProfile.id;

  const summary = await prisma.$transaction(async (tx) => {
    const delPlanSessions = await tx.assessmentPlanSession.deleteMany({
      where: { studentProfileId },
    });
    const delPlans = await tx.assessmentPlan.deleteMany({
      where: { studentProfileId },
    });
    const delScopes = await tx.curriculumScopeVersion.deleteMany({
      where: { studentProfileId },
    });
    const delQuestions = await tx.unresolvedQuestion.deleteMany({
      where: { studentProfileId },
    });
    const delEvidence = await tx.evidenceReference.deleteMany({
      where: { studentProfileId },
    });
    const delExamples = await tx.workedExample.deleteMany({
      where: { studentProfileId },
    });
    const delRubrics = await tx.markingRubric.deleteMany({
      where: { studentProfileId },
    });
    const delTerms = await tx.subjectTerminology.deleteMany({
      where: { studentProfileId },
    });
    const delMethods = await tx.approvedTeachingMethod.deleteMany({
      where: { studentProfileId },
    });
    const delExtracted = await tx.extractedContent.deleteMany({
      where: { studentProfileId },
    });
    const delPages = await tx.resourcePage.deleteMany({
      where: { studentProfileId },
    });
    const delResources = await tx.educationalResource.deleteMany({
      where: { studentProfileId },
    });
    const delRelays = await tx.studyRelay.deleteMany({
      where: { studentProfileId },
    });
    const delDecisions = await tx.strategyDecisionLog.deleteMany({
      where: { studentProfileId },
    });
    const delOutcomes = await tx.learningOutcome.deleteMany({
      where: { studentProfileId },
    });
    const delSessions = await tx.studySession.deleteMany({
      where: { studentProfileId },
    });
    await tx.tutorMessage.deleteMany({
      where: { studentProfileId },
    });
    await tx.tutorConversation.deleteMany({
      where: { studentProfileId },
    });
    await tx.progressiveHintState.deleteMany({
      where: { studentProfileId },
    });

    const resetMastery = await tx.masteryEstimate.updateMany({
      where: { studentProfileId },
      data: {
        masteryLevel: 0.4,
        learningState: "DEVELOPING",
        retentionUncertainty: 0.45,
        evidenceCount: 0,
        independentCorrectCount: 0,
        assistedCorrectCount: 0,
        lastRecalledAt: null,
        nextRetrievalDueAt: null,
        misconceptionNotes: Prisma.JsonNull,
      },
    });

    await tx.auditEvent.create({
      data: {
        actorAccountId: session.accountId,
        actorRole: session.role,
        action: "FOUNDER_SYNTHETIC_PROFILE_RESET",
        resourceType: "StudentProfile",
        resourceId: studentProfileId,
        vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
        outcome: AuditOutcome.ALLOWED,
        reason: `Reset fictional founder test profile (${targetEmail}) to baseline.`,
      },
    });

    return {
      studentEmail: targetEmail,
      studentProfileId,
      clearedResources: delResources.count,
      clearedPlans: delPlans.count,
      clearedPlanSessions: delPlanSessions.count,
      clearedScopes: delScopes.count,
      clearedRelays: delRelays.count,
      clearedOutcomes: delOutcomes.count,
      clearedSessions: delSessions.count,
      clearedDecisions: delDecisions.count,
      clearedAuxiliary:
        delQuestions.count +
        delEvidence.count +
        delExamples.count +
        delRubrics.count +
        delTerms.count +
        delMethods.count +
        delExtracted.count +
        delPages.count,
      resetMasteryRows: resetMastery.count,
    };
  });

  // Reset server-side progressive hint scaffolding state for clean fresh run
  for (const questionId of ["maths-3-8-decimal-pct", "english-lost-photograph"]) {
    resetHintStateForTesting(studentProfileId, questionId);
  }

  return NextResponse.json({
    ok: true,
    message: `Fictional student profile (${targetEmail}) reset cleanly to baseline.`,
    summary,
  });
}
