# Studdzi Student Intelligence Engine (Phase 4A)

## 1. Longitudinal Vault 1 Learning Profile (`src/modules/student-intelligence/longitudinal-profile.ts`)

Tracks private longitudinal learning evidence per student inside Vault 1 under transaction-scoped `studdzi_vault1_runtime` (PostgreSQL RLS):

- **Observed Facts (strictly separated from inferences):**
  - Independent vs assisted correct counts (`independentCorrectCount`, `assistedCorrectCount`)
  - Total evidence count (`evidenceCount`), recurring misconceptions (`misconceptionNotes`), hint usage, previous teaching strategies attempted (`StrategyDecisionLog`) and post-strategy outcomes
  - Last successful recall timestamp (`lastRecalledAt`)
  - Student self-expressed confidence (`studentSelfConfidence`) and optional relay feedback (`madeSense`, `wantAnotherExample`, `difficultyFeel`)
  - Upcoming assessments and practical accessibility/presentation preferences
- **Inferred Estimates (explicitly labelled with confidence & uncertainty):**
  - Provisional `masteryLevel`, `learningState` (7 states), `confidenceInterval`, `retentionUncertainty`, `nextRetrievalDueAt`, and plain-English next-relay recommendation

## 2. Non-Diagnostic & Anti-Labelling Safeguards

- Studdzi **never** diagnoses students, infers medical or neurodevelopmental conditions, assigns permanent learning-style categories, or interprets response speed as intelligence.
- Students can improve, change preferences, and outgrow earlier difficulties as new independent evidence is recorded.
