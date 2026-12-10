# Studdzi Research Privacy Architecture (Phase 5A)

Implemented in `src/modules/collective-intelligence/research-engine.ts` and `src/app/api/admin/research/route.ts`.

## 1. Active Privacy Controls (Synthetic Sandbox)
- **Minimum Cohort Suppression:** Configurable `minCohortSize` (default 25); any strategy or subgroup below threshold is suppressed (`suppressedForPrivacy: true`) with all outcome metrics nulled.
- **Differencing-Query Attack Detection (`detectDifferencingQueryRisk`):** Blocks repeated/overlapping cohort queries whose symmetric difference is `< minCohortSize`, preventing individual contribution reconstruction.
- **Restricted Query Templates & Audit Logging:** Arbitrary SQL/ad-hoc research queries are prohibited; all ADMIN research workspace reads and cohort aggregations are logged via INSERT-only `studdzi_audit_writer`.

## 2. Proposed Future Differential Privacy Architecture (Not Yet Implemented)
- **Honest Disclosure:** Formal differential privacy (DP) is **NOT** implemented in Phase 5A.
- **Planned Design:** Pre-registered query-level Laplace/Gaussian noise calibration with per-protocol cumulative privacy budget accounting (`epsilon`, `delta`), strict composition tracking, and independent verification tests before any real-student collective research release.
