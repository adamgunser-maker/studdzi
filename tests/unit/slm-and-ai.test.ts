import { describe, it, expect } from "vitest";
import { SLM_MODULE_STATUS, studdziLearningModel } from "@/modules/slm";
import { aiProvider } from "@/lib/ai/deterministic-mock-provider";
import {
  COLLECTIVE_INTELLIGENCE_STATUS,
  assertPayloadContainsNoProhibitedResearchFields,
  attemptVault2Ingestion,
} from "@/modules/collective-intelligence";

describe("SLM, AI Provider Abstraction & Vault 2 Boundaries", () => {
  it("keeps SLM free of student PII and live training in Phase 1", () => {
    expect(SLM_MODULE_STATUS.requiresStudentPii).toBe(false);
    expect(SLM_MODULE_STATUS.liveTrainingEnabled).toBe(false);
    expect(aiProvider.isLiveProvider).toBe(false);
  });

  it("selects worked-example scaffolding for early mastery bands", () => {
    const decision = studdziLearningModel.selectStrategy({
      educationalStage: "SECONDARY",
      masteryLevel: 0.35,
      misconceptionCount: 0,
      sessionTurnIndex: 0,
      availableStrategyKeys: [
        "worked-example-scaffolding",
        "socratic-guided-inquiry",
        "spaced-retrieval-check",
      ],
    });
    expect(decision.selectedStrategyKey).toBe("worked-example-scaffolding");
    expect(decision.isHeuristicPlaceholder).toBe(true);
  });

  it("selects contrasting cases when misconceptions exist for secondary/university learners", () => {
    const decision = studdziLearningModel.selectStrategy({
      educationalStage: "UNIVERSITY",
      masteryLevel: 0.65,
      misconceptionCount: 2,
      sessionTurnIndex: 1,
      availableStrategyKeys: [
        "worked-example-scaffolding",
        "contrasting-cases",
        "socratic-guided-inquiry",
      ],
    });
    expect(decision.selectedStrategyKey).toBe("contrasting-cases");
  });

  it("produces deterministic mock tutor responses without external calls", async () => {
    const resp = await aiProvider.generateCurriculumResponse({
      educationalStage: "SECONDARY",
      curriculumFramework: "NCEA Level 1",
      subjectName: "Mathematics",
      objectiveTitle: "Factorise monic and non-monic quadratics",
      approvedMethods: ["Splitting the middle term (grouping)"],
      selectedStrategyKey: "worked-example-scaffolding",
      selectedStrategyName: "Worked Example Scaffolding",
      studentMessage: "Help me factorise 2x^2 + 7x + 3",
    });
    expect(resp.isMock).toBe(true);
    expect(resp.providerId).toBe("deterministic-mock-v1");
    expect(resp.pedagogicalSteps.length).toBeGreaterThan(0);
    expect(resp.responseText).toContain("NCEA Level 1");
  });

  it("rejects prohibited PII/raw fields from Vault 2 and keeps collection disabled", async () => {
    expect(COLLECTIVE_INTELLIGENCE_STATUS.collectionEnabled).toBe(false);
    expect(() =>
      assertPayloadContainsNoProhibitedResearchFields({ rawMessage: "hello" })
    ).toThrow(/Vault 2 boundary violation/);
    expect(() =>
      assertPayloadContainsNoProhibitedResearchFields({ diagnosis: "adhd" })
    ).toThrow(/Vault 2 boundary violation/);

    const attempt = await attemptVault2Ingestion({
      cohortBucket: "cohort-a",
      strategyKey: "worked-example-scaffolding",
    });
    expect(attempt.accepted).toBe(false);
  });
});
