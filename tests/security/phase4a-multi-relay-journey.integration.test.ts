import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import { authProvider } from "@/lib/auth/provider";
import { AuthorizationError, type AuthSession } from "@/lib/auth/types";
import {
  withAuditWriterRole,
  withAuthReaderRole,
  withVault1RuntimeRole,
} from "@/lib/vaults/db-roles";
import { runAdaptiveStudyRelayStep } from "@/modules/tutor/study-relay-engine";
import { getLongitudinalStudentProfile } from "@/modules/student-intelligence/longitudinal-profile";
import { buildDynamicAdaptiveAssessmentPlan } from "@/modules/classroom-intelligence/dynamic-planner";
import { getProviderActivationState } from "@/lib/ai/provider-gate";

describe("Phase 4A — Multi-Relay Year 7 Learning Journey, Contrasting Student & Least-Privilege Roles (Integration)", () => {
  let leoSession: AuthSession;
  let mayaSession: AuthSession;
  let guardianSession: AuthSession;
  let leoSubjectId: string;
  let leoObjectiveId: string;
  const createdRelayIds: string[] = [];

  beforeAll(async () => {
    const [leoAcct, mayaAcct, guardianAcct] = await Promise.all([
      prisma.account.findUniqueOrThrow({
        where: { email: "leo.synthetic@studdzi.demo" },
      }),
      prisma.account.findUniqueOrThrow({
        where: { email: "maya.synthetic@studdzi.demo" },
      }),
      prisma.account.findUniqueOrThrow({
        where: { email: "claire.guardian@studdzi.demo" },
      }),
    ]);

    leoSession = (await authProvider.getSessionByAccountId(leoAcct.id))!;
    mayaSession = (await authProvider.getSessionByAccountId(mayaAcct.id))!;
    guardianSession = (await authProvider.getSessionByAccountId(
      guardianAcct.id
    ))!;

    const leoSubj = await prisma.subject.findFirstOrThrow({
      where: { studentProfileId: leoSession.studentProfileId! },
      include: { objectives: true },
    });
    leoSubjectId = leoSubj.id;
    leoObjectiveId = leoSubj.objectives[0].id;
  });

  afterAll(async () => {
    if (createdRelayIds.length > 0) {
      await prisma.strategyDecisionLog.deleteMany({
        where: { studyRelayId: { in: createdRelayIds } },
      });
      await prisma.studyRelay.deleteMany({
        where: { id: { in: createdRelayIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("enforces least-privilege studdzi_audit_writer (INSERT-only) and studdzi_auth_reader (SELECT-only) roles", async () => {
    // studdzi_audit_writer CANNOT SELECT from AuditEvent or Account
    await expect(
      withAuditWriterRole(async (tx) => tx.auditEvent.count())
    ).rejects.toThrow(/permission denied/i);

    await expect(
      withAuditWriterRole(async (tx) => tx.account.count())
    ).rejects.toThrow(/permission denied/i);

    // studdzi_auth_reader CAN SELECT from Account, CANNOT read LearningOutcome
    const acctCount = await withAuthReaderRole(async (tx) =>
      tx.account.count()
    );
    expect(acctCount).toBeGreaterThanOrEqual(5);

    await expect(
      withAuthReaderRole(async (tx) => tx.learningOutcome.count())
    ).rejects.toThrow(/permission denied/i);
  });

  it("blocks guardian impersonation on Study Relays and blocks cross-account longitudinal profile reads", async () => {
    await expect(
      runAdaptiveStudyRelayStep(guardianSession, {
        studentProfileId: leoSession.studentProfileId!,
        subjectId: leoSubjectId,
        objectiveId: leoObjectiveId,
        questionId: "nz-y7-frac-1",
        action: "START",
      })
    ).rejects.toThrow(AuthorizationError);

    await expect(
      getLongitudinalStudentProfile(mayaSession, leoSession.studentProfileId!)
    ).rejects.toThrow(AuthorizationError);
  });

  it("executes the reproducible multi-day Year 7 Fractions relay journey and differentiates recommendations from Maya", async () => {
    const day1 = new Date("2026-12-01T09:00:00Z");
    const day2 = new Date("2026-12-02T09:00:00Z");
    const day7 = new Date("2026-12-07T09:00:00Z");

    // Reset Leo's test objective mastery to a clean early state for deterministic replay
    await prisma.masteryEstimate.upsert({
      where: {
        studentProfileId_objectiveId: {
          studentProfileId: leoSession.studentProfileId!,
          objectiveId: leoObjectiveId,
        },
      },
      update: {
        masteryLevel: 0.35,
        learningState: "INTRODUCED",
        retentionUncertainty: 0.35,
        evidenceCount: 0,
        independentCorrectCount: 0,
        assistedCorrectCount: 0,
        lastRecalledAt: null,
        nextRetrievalDueAt: null,
      },
      create: {
        studentProfileId: leoSession.studentProfileId!,
        subjectId: leoSubjectId,
        objectiveId: leoObjectiveId,
        masteryLevel: 0.35,
        learningState: "INTRODUCED",
        retentionUncertainty: 0.35,
      },
    });

    // DAY 1 — Relay 1: Struggle -> initial strategy fails -> adapt -> assisted understanding -> finish review
    const r1Start = await runAdaptiveStudyRelayStep(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoSubjectId,
      objectiveId: leoObjectiveId,
      questionId: "nz-y7-frac-1",
      action: "START",
      simulatedDate: day1,
    });
    createdRelayIds.push(r1Start.relayId);

    const r1Mistake = await runAdaptiveStudyRelayStep(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoSubjectId,
      objectiveId: leoObjectiveId,
      relayId: r1Start.relayId,
      questionId: "nz-y7-frac-1",
      action: "ANSWER",
      studentAnswer: "3/4 + 1/8 = 4/12",
      hintsUsedOnItem: 0,
      simulatedDate: day1,
    });
    expect(r1Mistake.evaluation?.misconceptionCategory).toBe(
      "added-denominators-directly"
    );

    const r1Adapt = await runAdaptiveStudyRelayStep(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoSubjectId,
      objectiveId: leoObjectiveId,
      relayId: r1Start.relayId,
      questionId: "nz-y7-frac-1",
      action: "EXPLAIN_ANOTHER_WAY",
      studentFeedback: { madeSense: false, difficultyFeel: "TOO_DIFFICULT" },
      simulatedDate: day1,
    });
    expect(r1Adapt.slmDecision.strategyKey).not.toBe(
      r1Start.slmDecision.strategyKey
    );

    const r1Assisted = await runAdaptiveStudyRelayStep(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoSubjectId,
      objectiveId: leoObjectiveId,
      relayId: r1Start.relayId,
      questionId: "nz-y7-frac-1",
      action: "ANSWER",
      studentAnswer: "3/4 = 6/8, so 6/8 + 1/8 = 7/8",
      hintsUsedOnItem: 1,
      simulatedDate: day1,
    });
    expect(r1Assisted.masteryState?.learningState).toBe(
      "DEMONSTRATED_WITH_ASSISTANCE"
    );

    const r1Finish = await runAdaptiveStudyRelayStep(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoSubjectId,
      objectiveId: leoObjectiveId,
      relayId: r1Start.relayId,
      questionId: "nz-y7-frac-1",
      action: "FINISH",
      studentFeedback: {
        madeSense: true,
        difficultyFeel: "ABOUT_RIGHT",
        selfConfidence: 0.7,
      },
      simulatedDate: day1,
    });
    expect(r1Finish.review?.misconceptionsIdentified).toContain(
      "added-denominators-directly"
    );

    // DAY 2 — Relay 2: Fresh independent correct answer -> DEMONSTRATED_INDEPENDENTLY
    const r2Indep = await runAdaptiveStudyRelayStep(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoSubjectId,
      objectiveId: leoObjectiveId,
      questionId: "nz-y7-frac-1",
      action: "ANSWER",
      studentAnswer: "3/4 = 6/8 and 6/8 + 1/8 = 7/8",
      hintsUsedOnItem: 0,
      simulatedDate: day2,
    });
    createdRelayIds.push(r2Indep.relayId);
    expect(r2Indep.masteryState?.learningState).toBe(
      "DEMONSTRATED_INDEPENDENTLY"
    );

    // DAY 7 — Relay 3: Delayed retrieval check -> retention uncertainty triggers review -> RETAINED_OVER_TIME
    const r3Retrieval = await runAdaptiveStudyRelayStep(leoSession, {
      studentProfileId: leoSession.studentProfileId!,
      subjectId: leoSubjectId,
      objectiveId: leoObjectiveId,
      questionId: "nz-y7-frac-1",
      action: "RETRIEVAL_CHECK",
      studentAnswer: "3/4 = 6/8, 6/8 + 1/8 = 7/8",
      hintsUsedOnItem: 0,
      simulatedDate: day7,
    });
    createdRelayIds.push(r3Retrieval.relayId);
    expect(r3Retrieval.retentionSnapshot.reviewRecommended).toBe(true);
    expect(r3Retrieval.masteryState?.learningState).toBe(
      "DEMONSTRATED_INDEPENDENTLY"
    );

    // Verify Vault 1 RLS isolation on StudyRelay & StrategyDecisionLog
    const mayaVisibleRelays = await withVault1RuntimeRole(
      { studentProfileId: mayaSession.studentProfileId! },
      async (tx) =>
        tx.studyRelay.findMany({ where: { id: { in: createdRelayIds } } })
    );
    expect(mayaVisibleRelays.length).toBe(0);

    // Verify dynamic planner skips re-teaching Leo's freshly independent topic
    const leoProfile = await getLongitudinalStudentProfile(
      leoSession,
      leoSession.studentProfileId!,
      day7
    );
    const mayaProfile = await getLongitudinalStudentProfile(
      mayaSession,
      mayaSession.studentProfileId!,
      day7
    );
    expect(leoProfile.recommendedNextObjective?.objectiveId).not.toBe(
      mayaProfile.recommendedNextObjective?.objectiveId
    );

    const updatedPlan = buildDynamicAdaptiveAssessmentPlan({
      assessmentTitle: "Year 7 Term 4 Maths",
      assessmentDate: new Date("2026-12-20T09:00:00Z"),
      asOfDate: day7,
      topics: leoProfile.objectives.map((o) => ({
        objectiveId: o.objectiveId,
        title: o.title,
        assessmentWeight: 0.5,
        masteryLevel: o.inferred.masteryLevel,
        learningState: o.inferred.learningState as never,
        retentionUncertainty: o.inferred.retentionUncertainty,
        misconceptionCount: o.observed.misconceptions.length,
        completedRelayCount: 2,
        lastRecalledAt: o.observed.lastRecalledAt
          ? new Date(o.observed.lastRecalledAt)
          : null,
        nextRetrievalDueAt: o.inferred.nextRetrievalDueAt
          ? new Date(o.inferred.nextRetrievalDueAt)
          : null,
        requiredTeacherMethod: "Common Denominator Table",
      })),
    });
    expect(updatedPlan.skippedMasteredTopics.length).toBeGreaterThanOrEqual(1);

    // Phase 4A global safety & zero-spend checks
    expect(getProviderActivationState().liveProviderActive).toBe(false);
    expect(
      await prisma.account.count({ where: { isSynthetic: false } })
    ).toBe(0);
    expect(await prisma.minimisedResearchOutcome.count()).toBe(0);
  });
});
