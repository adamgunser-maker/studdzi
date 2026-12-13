# Physical Three-Vault Database Separation (Phase 6A Section 6)

- **Current Environment (Implemented Defence-in-Depth):** Single PostgreSQL host with 5 `NOBYPASSRLS` roles, RLS policies, and column-level `StudentProfile` grants, plus `src/lib/vaults/physical-vault-config.ts` (`inspectPhysicalVaultTopology`, `assertProcessVaultAccessAllowed`) supporting `VAULT_1_DATABASE_URL`, `VAULT_2_DATABASE_URL`, and `VAULT_3_DATABASE_URL` when physical hosts are provisioned.
- **Target Production Topology (Proposed — Unprovisioned):**
  - **Vault 1 (Private Student Intelligence):** Dedicated RDS PostgreSQL in NZ/AU, KMS key `alias/studdzi-vault1-student-pii-nz`, 35-day encrypted backups.
  - **Vault 2 (Collective Research — Hard-Disabled):** Physically separate RDS instance, independent KMS key, 0 rows until independent privacy/ethics approval.
  - **Vault 3 (Proprietary IP):** Physically separate RDS instance, independent KMS key, 365-day backups.
- **Inter-Vault Process Contracts:** Ordinary tutoring processes are denied Vault 2 and unrestricted Vault 3 writes; research processes are denied Vault 1 private student records.
- **Migration, Backup & Rollback:** Schema migrations execute per-vault via `prisma migrate deploy`; each vault maintains independent automated point-in-time recovery snapshots with tested quarterly restore drills and rollback snapshots prior to schema changes.
