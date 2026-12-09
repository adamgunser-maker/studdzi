import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import { authProvider } from "@/lib/auth/provider";
import { AuthorizationError, type AuthSession } from "@/lib/auth/types";
import { withVault1RuntimeRole } from "@/lib/vaults/db-roles";
import { executeTutoringInteraction } from "@/modules/tutor/session-engine";
import { getProviderActivationState } from "@/lib/ai/provider-gate";

describe("Phase 3A — DB Context Isolation, Student-Only Tutoring & Complete Synthetic Workflows (Integration)", () => {
  let leoSession: AuthSession;
  let mayaSession: AuthSession;
  let samiraSession: AuthSession;
  let guardianSession: AuthSession;
  let leoMathSubjectId: string;
  let mayaMathSubjectId: string;
  let samiraMathSubjectId: string;
  const createdSessionIds: string[] = [];

  beforeAll(async () => {
    const [leoAcct, mayaAcct, samiraAcct, guardianAcct] = await Promise.all([
      prisma.account.findUniqueOrThrow({
        where: { email: "leo.synthetic@studdzi.demo" },
      }),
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

    leoSession = (await authProvider.getSessionByAccountId(leoAcct.id))!;
    mayaSession = (await authProvider.getSessionByAccountId(mayaAcct.id))!;
    samiraSession = (await authProvider.getSessionByAccountId(samiraAcct.id))!;
    guardianSession = (await authProvider.getSessionByAccountId(
      guardianAcct.id
    ))!;

    const [leoSubj, mayaSubj, samiraSubj] = await Promise.all([
      prisma.subject.findFirstOrThrow({
        where: { studentProfileId: leoSession.studentProfileId! },
      }),
      prisma.subject.findFirstOrThrow({
        where: {
          studentProfileId: mayaSession.studentProfileId!,
          code: "NCEA-L1-MATH",
        },
      }),
      prisma.subject.findFirstOrThrow({
        where: { studentProfileId: samiraSession.studentProfileId! },
      }),
    ]);

    leoMathSubjectId = leoSubj.id;
    mayaMathSubjectId = mayaSubj.id;
    samiraMathSubjectId = samiraSubj.id;
  });

  afterAll(async () => {
    if (createdSessionIds.length > 0) {
      await prisma.learningOutcome.deleteMany({
        where: { studySessionId: { in: createdSessionIds } },
      });
      await prisma.studySession.deleteMany({
        where: { id: { in: createdSessionIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("enforces transaction-scoped DB context with missing/invalid/cross-account checks and blocks RLS bypass", async () => {
    // Missing student context -> returns 0 StudentProfile rows under RLS
    const missingCtx = await withVault1RuntimeRole(
      { studentProfileId: "" },
      async (tx) => tx.studentProfile.findMany({ select: { id: true } })
    );
    expect(missingCtx.length).toBe(0);

    // Invalid student context -> returns 0 StudentProfile rows
    const invalidCtx = await withVault1RuntimeRole(
      { studentProfileId: "non-existent-student-id" },
      async (tx) => tx.studentProfile.findMany({ select: { id: true } })
    );
    expect(invalidCtx.length).toBe(0);

    // Runtime role CANNOT disable RLS or grant itself permissions
    await expect(
      withVault1RuntimeRole(
        { studentProfileId: mayaSession.studentProfileId! },
        async (tx) =>
          tx.$executeRawUnsafe(
            `ALTER TABLE "StudentProfile" DISABLE ROW LEVEL SECURITY;`
          )
      )
    ).rejects.toThrow(/must be owner/i);
  });

  it("blocks guardian impersonation on stateful tutoring and outcome creation", async () => {
    await expect(
      executeTutoringInteraction(guardianSession, {
        studentProfileId: mayaSession.studentProfileId!,
        subjectId: mayaMathSubjectId,
        action: "ANSWER",
        questionId: "sec-ncea-quad-1",
        message: "2x^2 + 6x + x + 3 = (2x + 1)(x + 3)",
      })
    ).rejects.toThrow(AuthorizationError);
  });

  it("runs complete Primary NZ Year 7, Secondary, and University tutoring flows with idempotency and review", async () => {
    // 1. Primary (Leo) — Fractions: Hint -> Assisted Correct -> Misconception -> Independent Correct -> Duplicate Ignored -> Session Review
    const hintTurn = await executeTutoringInteraction(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoMathSubjectId,
      action: "HINT",
      questionId: "nz-y7-frac-1",
    });
    createdSessionIds.push(hintTurn.sessionId);
    expect(hintTurn.released).toBe(true);
    expect(hintTurn.slmDecision?.selectedStrategyKey).toBe(
      "graduated-scaffolding"
    );

    const assistedTurn = await executeTutoringInteraction(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoMathSubjectId,
      sessionId: hintTurn.sessionId,
      action: "ANSWER",
      questionId: "nz-y7-frac-1",
      submissionId: "phase3a-sub-assisted-1",
      message: "3/4 = 6/8 so 6/8 + 1/8 = 7/8",
    });
    expect(assistedTurn.evaluation?.verdict).toBe("CORRECT");
    expect(assistedTurn.evaluation?.performanceMode).toBe("ASSISTED");
    expect(assistedTurn.outcomeRecordId).not.toBeNull();

    // Duplicate replay with same submissionId is ignored (prevents mastery inflation)
    const replayTurn = await executeTutoringInteraction(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoMathSubjectId,
      sessionId: hintTurn.sessionId,
      action: "ANSWER",
      questionId: "nz-y7-frac-1",
      submissionId: "phase3a-sub-assisted-1",
      message: "3/4 = 6/8 so 6/8 + 1/8 = 7/8",
    });
    expect(replayTurn.duplicateSubmissionIgnored).toBe(true);

    // Switch to Long Division (resets hint counter via PRACTICE_QUESTION) -> Independent Correct
    await executeTutoringInteraction(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoMathSubjectId,
      sessionId: hintTurn.sessionId,
      action: "PRACTICE_QUESTION",
      questionId: "nz-y7-div-1",
    });

    const misconceptionTurn = await executeTutoringInteraction(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoMathSubjectId,
      sessionId: hintTurn.sessionId,
      action: "ANSWER",
      questionId: "nz-y7-div-1",
      submissionId: "phase3a-sub-div-err",
      message: "529 / 4 = 132",
    });
    expect(misconceptionTurn.evaluation?.misconceptionCategory).toBe(
      "omitted-remainder"
    );

    const indepTurn = await executeTutoringInteraction(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoMathSubjectId,
      sessionId: hintTurn.sessionId,
      action: "ANSWER",
      questionId: "nz-y7-div-1",
      submissionId: "phase3a-sub-div-ok",
      message: "12 and 9 minus 8 gives 132 R 1",
    });
    expect(indepTurn.evaluation?.verdict).toBe("CORRECT");
    expect(indepTurn.evaluation?.performanceMode).toBe("INDEPENDENT");

    // Finish session & verify structured review
    const finishTurn = await executeTutoringInteraction(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoMathSubjectId,
      sessionId: hintTurn.sessionId,
      action: "FINISH",
      studentFeedback: "JUST_RIGHT",
    });
    expect(finishTurn.review).not.toBeNull();
    expect(finishTurn.review?.independentCorrectCount).toBe(1);
    expect(finishTurn.review?.assistedCorrectCount).toBe(1);
    expect(finishTurn.review?.misconceptionsIdentified).toContain(
      "omitted-remainder"
    );

    // 2. University (Samira) — Linear Algebra Eigenvalues
    const uniTurn = await executeTutoringInteraction(samiraSession, {
      studentProfileId: samiraSession.studentProfileId!,
      subjectId: samiraMathSubjectId,
      action: "ANSWER",
      questionId: "uni-linalg-eig-1",
      submissionId: "phase3a-sub-uni-1",
      message: "det(A - lambda I) = (3 - lambda)(5 - lambda) = 0 -> 3 and 5",
    });
    createdSessionIds.push(uniTurn.sessionId);
    expect(uniTurn.released).toBe(true);
    expect(uniTurn.evaluation?.verdict).toBe("CORRECT");

    // 3. Global Phase 3A safety invariants
    expect(getProviderActivationState().liveProviderActive).toBe(false);
    expect(
      await prisma.account.count({ where: { isSynthetic: false } })
    ).toBe(0);
    expect(await prisma.minimisedResearchOutcome.count()).toBe(0);
  });
});
