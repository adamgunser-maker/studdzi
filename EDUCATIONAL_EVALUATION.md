# Studdzi Educational Evaluation & Assessment Planning (Phase 2)

## 1. Deterministic Assessment Preparation Planner

`src/modules/classroom-intelligence/assessment-planner.ts` implements a deterministic, inspectable planner (`deterministic-planner-v1`) designed so the future Vault 3 Studdzi Learning Model (SLM) can enhance strategy selection without rewriting Classroom Intelligence. **No machine-learning models are trained in Phase 2.**

### Planning Rules
- **Priority Ordering:** Topics with lower estimated mastery are scheduled first; on ties, `ESTIMATED` mastery is prioritised ahead of `DEMONSTRATED` mastery.
- **Manageable Sessions:** Defaults to 25-minute sessions (clamped to 15–35 minutes) distributed across the available study days before the assessment date.
- **Three-Stage Cycle per Topic:**
  1. `REVISION` — Focused review preserving the teacher's required method (`requiredMethodName`).
  2. `INDEPENDENT_PRACTICE` — Unassisted application check to test whether the student can execute the required working steps independently.
  3. `RETRIEVAL_CHECK` — Spaced recall check scheduled in the final portion of the study window.
- **Dynamic Rescheduling:** Changing the assessment date recalculates `availableStudyDays` and regenerates session dates cleanly.
- **Transparent Rationale:** Every plan and session includes a plain-English `rationaleSummary` / `priorityReason`.

## 2. Estimated vs Demonstrated Mastery

Studdzi explicitly distinguishes `MasteryEvidenceKind.ESTIMATED` from `MasteryEvidenceKind.DEMONSTRATED`:
- Viewing a resource or completing a revision session **never** marks a topic as mastered.
- Objectives with fewer than 5 independent evidence points remain labelled `ESTIMATED` (not yet independently demonstrated) so students and guardians receive honest readiness signals.
