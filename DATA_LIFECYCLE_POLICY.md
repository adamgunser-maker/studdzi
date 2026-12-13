# Privacy & Data Lifecycle Policy (Phase 6A Section 9)

- **Implemented (Synthetic Workflows):** `src/modules/privacy/data-lifecycle.ts` (`PROPOSED_RETENTION_SCHEDULE`, `executeSyntheticDataExport`, `executeVerifiedSyntheticDeletion`) covers all 9 data categories (student educational records, uploaded documents, conversation histories, guardian records, consent records, audit events, Vault 2 research signals [0 rows], Vault 3 findings, Vault 3 experimental model artifacts).
- **Proposed Retention Periods (Configurable — Pending NZ Legal Counsel Approval):** Student educational records 365 days, uploaded docs 180 days, conversations 180 days, guardian records 365 days, consent records 1,095 days, security audit events 730 days, Vault 2 research 0 days (disabled), Vault 3 aggregates/models 1,825 days.
- **Verified Deletion & Honest Limitations:**
  - Guardian deletion requests purge Vault 1 records and verify physical removal of encrypted object-storage files (`allStorageObjectsVerifiedRemoved: true`).
  - **Backup Limitation:** Encrypted point-in-time database snapshots roll off within 35 days and cannot be individually edited prior to expiry (suppressed on restore).
  - **Irreversible Aggregates:** Deletion never implies retroactive reversal of genuinely irreversible aggregate statistics.
  - **Research Separation:** Research participation is NEVER a condition of ordinary tutoring access.
