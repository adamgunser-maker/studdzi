# Managed Identity Architecture (Phase 6A Section 4)

- **Implemented (Synthetic Sandbox):** Provider-independent `IdentityProviderAdapter` (`src/lib/identity/managed-identity-adapter.ts`) with `SyntheticLocalIdentityAdapter` enforcing invitation-only pilot registration, mandatory administrator MFA (`ADMIN_MFA_REQUIRED`), existing RBAC (`STUDENT`, `GUARDIAN`, `ADMIN`), and explicit rejection of email-only verification as proof of parental identity (`GUARDIAN_IDENTITY_VERIFICATION_REQUIRED`).
- **Proposed Production Provider — Clerk (Compared vs Auth0, Entra External ID, Cognito):**
  - *Strengths:* Native invitation-only sign-up, guardian-managed organisation/account flows, passkeys/TOTP MFA for admins, clean session management and account deletion webhooks.
  - *Caveats Requiring Legal Review:* Confirm Clerk's DPA, under-18 terms of service for ages 8–13 in New Zealand, data residency / international transfer safeguards, vendor session retention, and export portability.
  - *Zero Lock-In:* Because Studdzi isolates identity behind `IdentityProviderAdapter`, Clerk can be swapped for Auth0 or Entra External ID without rewriting Vault 1/2/3 authorisation.
- **Unprovisioned:** No paid Clerk account or production credentials created.
