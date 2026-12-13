# Studdzi Intellectual Property & Model Ownership

> **Legal Disclaimer:** This document sets out engineering and architectural ownership boundaries for Studdzi's proprietary intellectual property. It is pending review by qualified intellectual property and commercial legal counsel and is not a legal opinion.

## 1. Separation of Conversational AI and Proprietary Learning Intelligence

Studdzi separates two distinct intelligence layers so the business builds defensible, acquirable intellectual property independent of any third-party LLM vendor:

1. **Conversational AI Layer (`src/lib/ai/`):**
   - Accessed strictly through the provider-independent `AiProvider` interface.
   - Phase 1 uses `DeterministicMockAiProvider` (`deterministic-mock-v1`) with zero external API calls.
   - Future phases may connect multiple commercial or open-weight models behind this interface with zero-data-retention (ZDR) agreements, while remaining interchangeable at any time.
2. **Studdzi Learning Model & Teaching Intelligence (`src/modules/slm/`, `src/modules/teaching-intelligence/`, Vault 3):**
   - Proprietary, company-controlled decision intelligence responsible for pedagogical strategy selection, mastery estimation, outcome evaluation, model versioning, validation, and rollback.
   - Strictly isolated in **Vault 3** with **zero foreign keys or runtime dependencies on Vault 1 PII**.

## 2. Independent Deployability of the SLM

- `SlmSelectionInput` accepts only non-identifiable pedagogical state (`educationalStage`, `masteryLevel`, `misconceptionCount`, `sessionTurnIndex`, `availableStrategyKeys`).
- Because Vault 3 contains no personal student information, the future SLM service can be packaged, versioned, licensed, or deployed independently of any tenant's Vault 1 database.

## 3. Model Provenance, Versioning & Rollback

- Every SLM release is tracked in `ModelVersionMetadata` (`modelFamily`, `version`, `status`, `algorithmSpec`, `trainingDataProvenance`, `validationMetricsJson`, `safetyAuditPassed`, `rollbackTargetVersion`).
- Phase 1 active baseline: `slm-heuristic-0.1.0` (`trainingDataProvenance: "NONE — hand-authored pedagogical heuristics only"`).
- **No model training is performed in Phase 1.**
- Future model training will only ever consume legally approved, separately permissioned Vault 2 minimised research cohorts and synthetic pedagogical benchmarks—never raw student conversations, uploaded schoolwork, PII, or medical data.
- All third-party dependencies are audited in `THIRD_PARTY_LICENSES.md` to ensure permissive commercial licensing with no copyleft contamination of proprietary code.

## 4. Phase 5B Technical Asset Inventory & Ownership Separation
| Asset Category | Location | Status & Rights Boundary |
| --- | --- | --- |
| Studdzi-authored source code | `src/`, `training/train_slm_v050.py` | Company-authored code; pending formal IP counsel review |
| Third-party OSS libraries | `package.json`, Python 3 stdlib (PSF) | Permissive licences (MIT/Apache-2.0/BSD/ISC/PSF); Studdzi does NOT claim ownership of third-party OSS |
| External AI provider models | `OpenAI Responses API` (`gpt-6.1-sol`, `gpt-6-luna`, `omni-moderation-latest`) | Vendor-owned; isolated behind `MultiCapabilityAiProvider`; Studdzi claims zero ownership of vendor weights or unreviewed AI outputs |
| Studdzi-trained synthetic prototype parameters | `models/slm-statistical-prototype-0.5.0/model-artifact.json` (SHA-256 `c51ad6608eb8dd669abc96a0a5db3bed01d36b2b4dafe74dec5e03f04ca93db3`) | Trained offline on 100% synthetic data; Vault 3 `ExperimentalModelRecord` (`SYNTHETIC_EXPERIMENTAL_ONLY`) |
| Synthetic training & evaluation datasets | `training/train_slm_v050.py`, `fixtures/` | 100% synthetic; never mixed with real student data |
| Future approved research datasets | Vault 2 (`MinimisedResearchOutcome`, currently 0 rows) | Hard-disabled; requires legal, PIA, ethics & consent sign-off |

## 5. Phase 6B Brand, Design & Visual Asset Provenance (`BRAND_ASSET_REGISTER.md`)
| Asset Category | Provenance | Approval / Licensing Status |
| --- | --- | --- |
| Provisional `studdzi` Wordmarks (A/B/C), Design Tokens & Educational Visual Tool Registry | Studdzi-authored (`src/lib/design/`, `src/components/brand/`, `src/modules/visual-tools/`) | Provisional — awaiting founder sign-off & trademark clearance before commercial launch |
| Conceptual Still-Life & Tutor Identity SVG Placeholders | Studdzi-authored temporary placeholders (`ConceptualArtworks.tsx`) | Temporary placeholders — zero copyrighted reference artworks reproduced; pending commissioned original photography |
| Web Fonts (`Instrument Serif`, `Bodoni Moda`, `Bricolage Grotesque`, `Space Grotesk`, `Plus Jakarta Sans`, `JetBrains Mono`) | Open-source third-party (SIL OFL 1.1 via `next/font/google`) | Free commercial use under SIL OFL; Studdzi does not claim exclusive ownership |
| UI Icons (`lucide-react`) | Open-source third-party (ISC licence) | Permissive open-source; Studdzi does not claim exclusive ownership |
| Creative Design References (broad graphic principles) | Non-production creative reference only | **Not authorised production assets**; zero reproduction permitted |
