# Studdzi Testing Strategy & Phase 1 Verification

## 1. Automated Test Suites (`tests/`)

Studdzi uses **Vitest** (`npm test`) to execute automated unit, integration, and security tests.

### Unit Tests
- `tests/unit/safety-engine.test.ts`
  - Confirms `SAFETY_ENGINE_STATUS.isProductionReady === false` and `IMMUTABLE_SAFETY_RULES` are frozen.
  - Verifies prompt-injection blocking (`SAFE-001`), child safety disclosure routing (`SAFE-002`), curriculum & cross-student boundary blocking (`SAFE-003`), independent output screening (`SAFE-005`), and untrusted resource quarantine.
- `tests/unit/slm-and-ai.test.ts`
  - Confirms SLM requires zero PII and has live training disabled.
  - Verifies deterministic strategy selection across mastery bands and misconception states.
  - Verifies `DeterministicMockAiProvider` returns curriculum-scoped mock responses with zero external calls.
  - Verifies Vault 2 rejects prohibited PII/raw fields and enforces Phase 1 collection kill-switch.
- `tests/unit/storage-and-session.test.ts`
  - Verifies `LocalPrivateObjectStorage` enforces student-scoped keys, blocks cross-student reads, rejects path traversal (`..`), and enforces MIME allowlists.
  - Verifies HMAC-SHA256 session signing and rejects tampered session tokens.

### Integration & Security Tests (Live PostgreSQL)
- `tests/security/access-control.integration.test.ts`
  - Confirms every seeded account has `isSynthetic = true` and zero real student accounts exist.
  - Confirms `ResearchEligibility.researchOptIn` is `false` by default for all profiles and Vault 2 `MinimisedResearchOutcome` has 0 rows.
  - Verifies **cross-account isolation:** Student A (`maya.synthetic@studdzi.demo`) cannot read Student B (`samira.synthetic@studdzi.demo`) dashboard, resources, or privacy snapshot (throws 403 `AuthorizationError` and writes a `DENIED` `AuditEvent`).
  - Verifies **guardian boundaries:** Guardian (`claire.guardian@studdzi.demo`) can access linked students (Maya, Leo) and is denied access to unlinked student (Samira).
  - Verifies **role permissions:** Student cannot access Guardian Dashboard (`403 INSUFFICIENT_ROLE`) and minor student cannot self-enable research participation without a guardian (`403 GUARDIAN_APPROVAL_REQUIRED`).

## 2. Running Verification Checks

```bash
# Type checking
npm run typecheck

# Automated unit, integration & security tests
npm test

# Production build
npm run build
```

## 3. Future Testing Requirements (Not Yet Implemented)

- End-to-end browser test suite (Playwright) covering authenticated user flows across desktop and mobile viewports.
- Automated SAST, dependency vulnerability audit, and adversarial child-safety red-team suite prior to Phase 2 live AI integration.
- Load and multi-tenant isolation stress tests prior to production launch.
