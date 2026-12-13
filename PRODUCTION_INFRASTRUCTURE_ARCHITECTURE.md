# Studdzi Production Infrastructure Architecture (Phase 6A)

> **Status Classification:** Code adapters and synthetic tests are **IMPLEMENTED (SYNTHETIC SANDBOX)**; cloud accounts, physical database hosts, and managed services are **PROPOSED (UNPROVISIONED — ZERO PAID ACCOUNTS CREATED)**; legal, privacy, and safeguarding sign-offs are **NOT YET EXTERNALLY APPROVED**.

## 1. Founder-Approved Initial Pilot Scope (Planning Configuration)
- **Jurisdiction:** New Zealand (primary hosting preference: AWS `ap-southeast-6` Auckland or `ap-southeast-2` Sydney).
- **Initial Age Range:** 8–13 years old (~NZ Years 4–9), with adaptive sub-bands **8–9 (Years 4–5)**, **10–11 (Years 6–7)**, and **12–13 (Years 8–9)**.
- **Initial Subjects:** **Mathematics AND English** (equal architectural status; rubric-based English assessment in `src/modules/english-intelligence/rubric-evaluator.ts`).
- **Onboarding:** Guardian-managed, invitation-only (`src/modules/pilot/pilot-scope-config.ts`).
- **Long-Term Expansion:** Architecture places **zero** hardcoded restrictions preventing future international, older secondary, university, or additional subject expansion.

## 2. Layered Infrastructure Blueprint
1. **Managed Identity (`src/lib/identity/managed-identity-adapter.ts`):** Proposed Clerk (alternatives: Auth0, Entra External ID) behind provider-independent adapter; invitation-only, guardian-managed, mandatory admin MFA.
2. **Physical Three-Vault PostgreSQL (`src/lib/vaults/physical-vault-config.ts`):** Independent instances, credentials, KMS keys, and backups for Vault 1 (Private Student Intelligence), Vault 2 (Collective Research — hard-disabled), and Vault 3 (Proprietary IP), retaining logical role/RLS isolation as defence-in-depth.
3. **Encrypted Private Object Storage & Malware Scanning (`src/lib/storage/object-storage-adapter.ts`, `src/modules/document-security/malware-pipeline.ts`):** Private S3/R2 bucket with short-lived presigned URLs, per-student isolation, quarantine-first scanning, and hard block preventing unscanned files from reaching external AI.
4. **Operational Controls (`src/modules/operations/incident-controls.ts`):** Emergency service disablement, live AI kill switch, research ingestion kill switch, and experimental model deployment lock.
