# AI Provider Privacy & Contractual Requirements (Phase 6A Section 10)

> **Status:** Provider-independent technical & contractual readiness checklist. **No real student data is sent to any external AI provider.**

1. **Under-18 Service Requirements:** Written vendor confirmation that API usage for ages 8–13 (NZ Years 4–9, guardian-consented) complies with vendor terms and NZ Privacy Act 2020.
2. **Data Processing Agreement (DPA) & Zero Data Retention (ZDR):** Executed commercial DPA + contractual ZDR addendum. **Engineering never assumes `store: false` establishes contractual ZDR.**
3. **Abuse-Monitoring Retention:** Confirm whether vendor retains abuse-monitoring logs (e.g. 30 days) and whether ZDR exempts student inputs/images.
4. **Responses API Settings (Implemented):** `store: false`, `tools: []`, `tool_choice: "none"`, inline base64 images only (no OpenAI Files API storage), secret/PII-free system prompts (`assertSystemPromptContainsNoSecretsOrPii`).
5. **Regional Processing, Subprocessors & International Transfers:** Verify NZ/AU data-transfer legal basis (NZ Privacy Act 2020 IPP 12), subprocessor list, and breach notification SLAs.
6. **Moderation & Future Voice Processing:** Confirm `omni-moderation-latest` and any future Phase 6B voice provider are covered under the same ZDR/under-18 DPA before activation.
