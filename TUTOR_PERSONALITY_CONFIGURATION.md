# Studdzi Tutor Personality Configuration (`tutor-personality-v1.0.0`)

- **Implementation:** `src/modules/tutor/identity-and-personality.ts`.
- **Architectural Separation:** Strictly separated from Vault 3 educational strategy selection (`slm`) and immutable safeguarding policy (`safety-engine`).
- **Configurable Age-Band Starting Points (Never Rigid Labels):**
  - **Ages 8–9 (Years 4–5):** Shorter single-step explanations, concrete everyday examples, visual bars/highlights, frequent low-pressure tries.
  - **Ages 10–11 (Years 6–7):** Conversational explanations, interactive problem-solving, predicting next steps, articulating reasoning.
  - **Ages 12–13 (Years 8–9):** Crisp, respectful, collaborative reasoning, greater pacing control, nuanced rubric dialogue.
- **Evidence-First Override (`resolveEffectivePersonality`):** Individual demonstrated Vault 1 understanding, observed frustration, or student requests ("simpler"/"deeper") always override age-band defaults. Zero clinical or psychological diagnoses ever inferred.
- **Compliance Auditor (`auditTutorPersonalityCompliance`):** Automatically blocks human-person claims, secrecy encouragement, clinical diagnosis claims, and streak/shame pressure.
