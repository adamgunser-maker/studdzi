# Incident Response & Operational Security Runbook (Phase 6A Section 11)

- **Implemented Operational Kill Switches (`src/modules/operations/incident-controls.ts`):**
  - Emergency service disablement (`STUDDZI_EMERGENCY_SERVICE_DISABLED=true`)
  - Live AI kill switch (`STUDDZI_LIVE_EVAL_ENABLED=false` + DB `emergencyKillSwitch`)
  - Research ingestion kill switch (`PRODUCTION_VAULT2_INGESTION_ENABLED = false`)
  - Experimental model deployment lock (`SYNTHETIC_MODEL_DEPLOYMENT_BLOCKED` / `EXPERIMENTAL_MODEL_ACTIVE_TUTORING_BLOCKED`)
  - Append-only security audit logging (`studdzi_audit_writer`), admin MFA requirement, and credential rotation checklist.
- **Incident Procedures (All Require Human Intervention & Professional Review Where Noted):**
  1. **Unauthorised Account Access / Cross-Student Leakage:** Revoke sessions, enable emergency service disablement, inspect Vault 1 RLS & audit logs, assess NZ Privacy Act 2020 notifiable breach threshold (Office of the Privacy Commissioner + affected guardians).
  2. **Malicious Uploaded Files:** Confirm quarantine state (`REJECTED_MALWARE_SUSPECTED`), verify zero external AI dispatch, rotate storage signing keys if needed.
  3. **Safeguarding Failure / Child Safety Disclosure:** Escalate immediately to designated human safeguarding lead (never auto-resolved by AI); review transcript with specialist advisor.
  4. **AI Provider Failure / Unexpected API Spend:** Trip live AI kill switch, verify persistent `AiSpendingLedger` reconciliation, rotate API keys, contact vendor support.
  5. **Research Privacy Violation / Unauthorised Model Deployment:** Lock Vault 2/3 roles, roll back to `slm-adaptive-deterministic-0.4.0`, conduct independent privacy audit.
