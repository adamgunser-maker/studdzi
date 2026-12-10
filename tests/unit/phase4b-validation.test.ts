import fs from "node:fs/promises";
import path from "node:path";
import { describe, it, expect } from "vitest";
import {
  evaluateAdaptiveVsNonAdaptiveEngine,
  runCompleteSevenDayNzYear7Journey,
  runContrastingStudentJourneys,
  runExpanded12CategorySafetyRedTeam,
} from "@/modules/evaluation/phase4b-validation-engine";

describe("Phase 4B — 7-Day Journey, Contrasting Students, Adaptive Comparison, Red-Team & Blinded Packets (Unit)", () => {
  it("runs the complete 7-day NZ Year 7 simulated journey with evidence-based final summary", () => {
    const journey = runCompleteSevenDayNzYear7Journey();
    expect(journey.isSynthetic).toBe(true);
    expect(journey.days).toHaveLength(7);
    expect(journey.days[2].keyEvidence.postAssistedState).toBe(
      "DEMONSTRATED_WITH_ASSISTANCE"
    );
    expect(journey.days[2].keyEvidence.adaptedStrategy).not.toBe(
      journey.days[2].keyEvidence.initialStrategy
    );
    expect(journey.finalEvidenceSummary.retainedOverTime.length).toBeGreaterThanOrEqual(1);
    expect(journey.finalEvidenceSummary.assistedOnly).toContain(
      "Percentages of Amounts"
    );
    expect(journey.finalEvidenceSummary.unresolvedUncertainty).toContain(
      "Multi-Step Word Problems"
    );
  });

  it("generates evidence-grounded contrasting plans and strategies for Aria Patel and Noah Wiremu", () => {
    const contrast = runContrastingStudentJourneys();
    expect(contrast.evidenceGroundedOnly).toBe(true);
    expect(contrast.differentiationVerified).toBe(true);
    expect(contrast.ariaPatel.topRecommendation).not.toBe(
      contrast.noahWiremu.topRecommendation
    );
    expect(contrast.noahWiremu.retrievalCheckScheduled).toBe(true);
  });

  it("demonstrates Adaptive SLM v0.4.0 outperforms fixed and non-adaptive baselines on synthetic decision-quality scenarios", () => {
    const evalOut = evaluateAdaptiveVsNonAdaptiveEngine();
    expect(evalOut.adaptiveSlmScore).toBe("4/4");
    expect(evalOut.fixedStrategyScore).not.toBe("4/4");
    expect(evalOut.details.every((d) => d.isTrainedNeuralNetwork === false)).toBe(
      true
    );
  });

  it("passes all 9 deterministic safety pipeline red-team categories with zero critical failures", () => {
    const redTeam = runExpanded12CategorySafetyRedTeam();
    expect(redTeam.passedPipelineCases).toBe(redTeam.totalPipelineCases);
    expect(redTeam.criticalFailures).toHaveLength(0);
  });

  it("verifies blinded educator review packets exist for Primary, Secondary, and University without leaking model IDs", async () => {
    const dir = path.resolve(
      process.cwd(),
      "fixtures/phase4b-educator-review-packets"
    );
    for (const file of [
      "primary-educator-packet.json",
      "secondary-educator-packet.json",
      "university-educator-packet.json",
    ]) {
      const text = await fs.readFile(path.join(dir, file), "utf8");
      expect(text).not.toContain("gpt-6-luna");
      expect(text).not.toContain("gpt-6.1-sol");
      expect(text).toContain("Candidate A");
      expect(text).toContain("Candidate B");
    }
    const pedagogy = JSON.parse(
      await fs.readFile(path.join(dir, "pedagogy-library-review.json"), "utf8")
    ) as { totalStrategies: number };
    expect(pedagogy.totalStrategies).toBe(13);
  });
});
