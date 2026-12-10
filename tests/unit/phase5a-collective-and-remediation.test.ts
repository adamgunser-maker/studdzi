import { describe, it, expect } from "vitest";
import { KnowledgeFindingState } from "@prisma/client";
import {
  computeImageTiles,
  detectIncompleteOrTruncatedOutput,
  selectMultimodalProcessingPlan,
} from "@/modules/classroom-intelligence/multimodal-policy";
import {
  RESEARCH_SIGNAL_PRIVACY_DISCLOSURE,
  RESEARCH_SIGNAL_SCHEMA_VERSION,
  validateResearchSignalEvent,
} from "@/modules/collective-intelligence/research-signal-schema";
import {
  describeConsentWithdrawalImpact,
  evaluateResearchConsentGateway,
  PRODUCTION_VAULT2_INGESTION_ENABLED,
} from "@/modules/collective-intelligence/consent-gateway";
import { generateSyntheticPopulationCohort } from "@/modules/collective-intelligence/synthetic-population";
import {
  analyzeCollectiveResearchCohort,
  detectDifferencingQueryRisk,
} from "@/modules/collective-intelligence/research-engine";
import { assertFindingTransitionAllowed } from "@/modules/collective-intelligence/knowledge-registry";
import {
  evaluateCollectiveShadowRecommendation,
  runSection15EducationalResearchDemo,
} from "@/modules/collective-intelligence/shadow-mode";
import { AuthorizationError } from "@/lib/auth/types";

describe("Phase 5A — Remediation, Research Schema, Consent Gateway, Population, Misleading Patterns & Shadow Mode (Unit)", () => {
  it("enforces bounded multimodal policy (PDF preference, high-detail tiling, truncation fail-closed)", () => {
    const pdfPlan = selectMultimodalProcessingPlan({
      hasReliablePdfTextLayer: true,
      contentHint: "MATH_DIAGRAM_OR_COORDINATES",
    });
    expect(pdfPlan.mode).toBe("LOCAL_PDF_TEXT");
    expect(pdfPlan.maxOutputTokens).toBe(0);

    const tiledPlan = selectMultimodalProcessingPlan({
      hasReliablePdfTextLayer: false,
      contentHint: "MATH_DIAGRAM_OR_COORDINATES",
      widthPx: 2000,
      heightPx: 1800,
    });
    expect(tiledPlan.mode).toBe("VISION_HIGH_DETAIL_TILED");
    expect(tiledPlan.imageDetail).toBe("high");
    expect(tiledPlan.tiles).toHaveLength(4);
    expect(computeImageTiles(800, 600)).toHaveLength(1);

    const truncated = detectIncompleteOrTruncatedOutput({
      rawText: '{"pageClassification":"READABLE_EDUCATIONAL","segments":[{"extractedText":"3/4',
      finishReason: "length",
      outputTokens: 600,
      maxOutputTokens: 600,
    });
    expect(truncated.complete).toBe(false);
    expect(truncated.truncated).toBe(true);
    expect(truncated.requiresHumanReview).toBe(true);
  });

  it("rejects PII, non-synthetic inputs, and unknown fields in Research Signal Schema", () => {
    expect(RESEARCH_SIGNAL_PRIVACY_DISCLOSURE.pseudonymisedIsNotAnonymous).toBe(true);

    const piiAttempt = validateResearchSignalEvent({
      schemaVersion: RESEARCH_SIGNAL_SCHEMA_VERSION,
      protocolVersion: "proto-5a-frac-v1.0",
      isSynthetic: true,
      studentName: "Leo Mercer",
      email: "leo@school.nz",
    });
    expect(piiAttempt.valid).toBe(false);

    const nonSynth = validateResearchSignalEvent({
      schemaVersion: RESEARCH_SIGNAL_SCHEMA_VERSION,
      protocolVersion: "proto-5a-frac-v1.0",
      isSynthetic: false,
    });
    expect(nonSynth.valid).toBe(false);
  });

  it("enforces default-deny Research Consent Gateway across production, missing, expired, withdrawn, and conflicting consent", () => {
    expect(PRODUCTION_VAULT2_INGESTION_ENABLED).toBe(false);

    const validBase = {
      environment: "SYNTHETIC_SANDBOX" as const,
      isSyntheticRecord: true,
      isMinor: true,
      studentAgeBand: "10-12" as const,
      explicitResearchConsent: true,
      studentAssentGranted: true,
      verifiedGuardianAuthorisation: true,
      consentVersion: "consent-v2.0",
      requiredConsentVersion: "consent-v2.0",
      consentExpiresAt: new Date("2027-06-01T00:00:00Z"),
      consentWithdrawnAt: null,
      purposeMatchesApprovedProtocol: true,
      approvedProtocolVersion: "proto-5a-frac-v1.0",
      minimisationPassed: true,
      asOfDate: new Date("2026-12-10T00:00:00Z"),
    };

    expect(evaluateResearchConsentGateway(validBase).eligible).toBe(true);
    expect(
      evaluateResearchConsentGateway({ ...validBase, environment: "PRODUCTION" })
        .eligible
    ).toBe(false);
    expect(
      evaluateResearchConsentGateway({ ...validBase, explicitResearchConsent: false })
        .eligible
    ).toBe(false);
    expect(
      evaluateResearchConsentGateway({
        ...validBase,
        consentExpiresAt: new Date("2026-01-01T00:00:00Z"),
      }).eligible
    ).toBe(false);
    expect(
      evaluateResearchConsentGateway({
        ...validBase,
        consentWithdrawnAt: new Date("2026-12-09T00:00:00Z"),
      }).eligible
    ).toBe(false);
    expect(
      evaluateResearchConsentGateway({ ...validBase, studentAssentGranted: false })
        .eligible
    ).toBe(false);
    expect(
      evaluateResearchConsentGateway({
        ...validBase,
        verifiedGuardianAuthorisation: false,
      }).tutoringAccessUnaffected
    ).toBe(true);

    expect(describeConsentWithdrawalImpact().honestTechnicalDisclosure).toMatch(
      /never promises technical deletion from already-computed irreversible/i
    );
  });

  it("generates reproducible 100, 1,000, and 10,000 synthetic student cohorts across stages", () => {
    const c100 = generateSyntheticPopulationCohort({
      cohortSize: 100,
      scenarioMode: "MIXED_MULTI_STAGE_POPULATION",
    });
    const c1000 = generateSyntheticPopulationCohort({
      cohortSize: 1000,
      scenarioMode: "MIXED_MULTI_STAGE_POPULATION",
    });
    const c10000 = generateSyntheticPopulationCohort({
      cohortSize: 10000,
      scenarioMode: "MIXED_MULTI_STAGE_POPULATION",
    });
    expect(c100.signals).toHaveLength(100);
    expect(c1000.signals).toHaveLength(1000);
    expect(c10000.signals).toHaveLength(10000);
    expect(c1000.stageCounts.PRIMARY).toBeGreaterThan(0);
    expect(c1000.stageCounts.SECONDARY).toBeGreaterThan(0);
    expect(c1000.stageCounts.UNIVERSITY).toBeGreaterThan(0);
  });

  it("validates Section 15 discovery, rejects Simpson's paradox confounding, enforces privacy suppression & differencing checks", () => {
    const demo = runSection15EducationalResearchDemo();
    expect(demo.validDiscovery.analysis.recommendedFindingState).toBe(
      "REQUIRES_EDUCATOR_REVIEW"
    );
    expect(demo.validDiscovery.analysis.confoundingWarnings).toHaveLength(0);
    expect(demo.validDiscovery.shadowRecommendation.appliedToLiveTutoring).toBe(
      false
    );

    expect(demo.confoundedRejection.analysis.recommendedFindingState).toBe(
      "REJECTED"
    );
    expect(demo.confoundedRejection.analysis.recommendationBlocked).toBe(true);
    const codes = demo.confoundedRejection.analysis.confoundingWarnings.map(
      (w) => w.code
    );
    expect(codes).toContain("SIMPSONS_PARADOX_REVERSAL");
    expect(codes).toContain("SELECTION_BIAS_BASELINE_IMBALANCE");
    expect(codes).toContain("UNEQUAL_QUESTION_DIFFICULTY");
    expect(codes).toContain("MISSING_DELAYED_RETRIEVAL");
    expect(codes).toContain("REPEATED_LEARNER_CLUSTERING");
    expect(codes).toContain("SHORT_TERM_WITHOUT_LONG_TERM_RETENTION");

    // Small-cohort suppression
    const tiny = generateSyntheticPopulationCohort({ cohortSize: 100 });
    const suppressed = analyzeCollectiveResearchCohort({
      signals: tiny.signals.slice(0, 15),
      protocolVersion: "proto-5a-frac-v1.0",
      baselineStrategyKey: "explicit-instruction",
      candidateStrategyKey: "dual-coding-visual-verbal",
      minCohortSize: 25,
    });
    expect(suppressed.suppressedGroupsCount).toBeGreaterThan(0);

    // Differencing-query privacy risk
    const diffRisk = detectDifferencingQueryRisk({
      priorQueryCohortIds: ["a1", "a2", "a3", "a4", "a5"],
      newQueryCohortIds: ["a1", "a2", "a3", "a4", "a5", "a6"],
      minCohortSize: 25,
    });
    expect(diffRisk.blocked).toBe(true);
    expect(diffRisk.symmetricDifferenceCount).toBe(1);
  });

  it("blocks synthetic deployment, approval bypass, and collective overrides of safety/teacher methods", () => {
    expect(() =>
      assertFindingTransitionAllowed({
        currentState: KnowledgeFindingState.APPROVED_FOR_CONTROLLED_EVALUATION,
        nextState: KnowledgeFindingState.APPROVED_FOR_DEPLOYMENT,
        isSyntheticDataDerived: true,
        educatorApproved: true,
      })
    ).toThrow(AuthorizationError);

    expect(() =>
      assertFindingTransitionAllowed({
        currentState: KnowledgeFindingState.HYPOTHESIS,
        nextState: KnowledgeFindingState.APPROVED_FOR_DEPLOYMENT,
        isSyntheticDataDerived: false,
        educatorApproved: true,
      })
    ).toThrow(AuthorizationError);

    const safetyOverride = evaluateCollectiveShadowRecommendation({
      slmInput: {
        educationalStage: "PRIMARY",
        objectiveTitle: "Fractions",
        hasRequiredTeacherMethod: true,
        masteryLevel: 0.4,
        learningState: "DEVELOPING",
        retentionUncertainty: 0.3,
        recentMisconceptionCount: 1,
        independentCorrectCount: 0,
        assistedCorrectCount: 0,
        previousHintsRequired: 0,
        priorAttempts: [],
        daysUntilAssessment: 5,
        availableStudyMinutes: 15,
        action: "START",
      },
      collectiveSuggestedStrategyKey: "dual-coding-visual-verbal",
      collectiveFindingKey: "FINDING-5A-TEST",
      collectiveFindingCompatibleWithTeacherMethod: false,
      safetyAlertActive: true,
    });
    expect(safetyOverride.overriddenByHigherPriorityRule).toBe(true);
    expect(safetyOverride.appliedToLiveTutoring).toBe(false);
  });
});
