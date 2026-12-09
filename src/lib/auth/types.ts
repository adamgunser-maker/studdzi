import type { Role } from "@prisma/client";

export interface AuthSession {
  accountId: string;
  email: string;
  displayName: string;
  role: Role;
  isSynthetic: boolean;
  studentProfileId: string | null;
  issuedAt: number;
  expiresAt: number;
}

/**
 * Provider-independent managed authentication contract.
 * Phase 1 uses SyntheticSandboxAuthProvider (cookie-signed demo sessions).
 * Future phases can swap in Clerk, Auth0, or enterprise OIDC/SAML without
 * modifying core domain modules or server-side authorization logic.
 */
export interface AuthProvider {
  readonly providerId: string;
  readonly realRegistrationEnabled: boolean;
  authenticateWithCredentials(
    email: string,
    password: string
  ): Promise<AuthSession | null>;
  getSessionByAccountId(accountId: string): Promise<AuthSession | null>;
}

export class AuthorizationError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(
    message: string,
    statusCode: number = 403,
    code: string = "FORBIDDEN"
  ) {
    super(message);
    this.name = "AuthorizationError";
    this.statusCode = statusCode;
    this.code = code;
  }
}
