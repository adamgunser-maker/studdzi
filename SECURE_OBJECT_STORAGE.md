# Secure Educational File Storage Architecture (Phase 6A Section 7)

- **Implemented (Synthetic Local Encrypted Store):** `src/lib/storage/object-storage-adapter.ts` (`PrivateObjectStorageAdapter` + `LocalSyntheticEncryptedStorageAdapter`) provides:
  - AES-256-GCM encryption at rest (`encryptedAtRest: true`) and zero public URLs (`publiclyAccessible: false`).
  - Short-lived HMAC-signed access tokens (15–300s TTL) bound to `requestingStudentProfileId` (cross-student read/delete denied with 403).
  - Magic-byte content-signature validation (`%PDF-`, PNG 8-byte signature, JPEG SOI) and 10 MB size ceiling.
  - Metadata minimisation (opaque UUID storage keys; original filenames stripped) and verified secure deletion.
- **Proposed Production Provider:** Private AWS S3 bucket in `ap-southeast-6` (Auckland) or `ap-southeast-2` (Sydney) with KMS SSE, Block Public Access enforced, S3 presigned URLs, and automated lifecycle expiry (alternative: Cloudflare R2 / GCS Sydney). **Not yet provisioned.**
- **Hard AI Boundary:** Unapproved, quarantined, or failed-scan documents are architecturally blocked from ever reaching any external AI provider.
