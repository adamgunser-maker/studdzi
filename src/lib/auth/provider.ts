import bcrypt from "bcryptjs";
import { withAuthReaderRole } from "@/lib/vaults/db-roles";
import type { AuthProvider, AuthSession } from "./types";
import { createSessionTimestamps } from "./session";

/**
 * Phase 1 Synthetic Sandbox Auth Provider.
 * - Real child registration is explicitly DISABLED.
 * - Only seeded synthetic accounts can sign in.
 * - Designed to be replaced by a managed identity provider (Clerk/Auth0/OIDC)
 *   in Phase 2 without changing downstream RBAC or Vault 1-3 boundaries.
 */
export class SyntheticSandboxAuthProvider implements AuthProvider {
  public readonly providerId = "synthetic-sandbox-auth-v1";
  public readonly realRegistrationEnabled = false;

  async authenticateWithCredentials(
    email: string,
    password: string
  ): Promise<AuthSession | null> {
    const account = await withAuthReaderRole((tx) =>
      tx.account.findUnique({
        where: { email: email.toLowerCase().trim() },
        include: { studentProfile: { select: { id: true } } },
      })
    );

    if (!account || !account.isActive || account.deletedAt) {
      return null;
    }

    // Phase 1 hard guardrail: reject any non-synthetic account
    if (!account.isSynthetic) {
      return null;
    }

    const valid = await bcrypt.compare(password, account.passwordHash);
    if (!valid) return null;

    const { issuedAt, expiresAt } = createSessionTimestamps();
    return {
      accountId: account.id,
      email: account.email,
      displayName: account.displayName,
      role: account.role,
      isSynthetic: account.isSynthetic,
      studentProfileId: account.studentProfile?.id ?? null,
      issuedAt,
      expiresAt,
    };
  }

  async getSessionByAccountId(accountId: string): Promise<AuthSession | null> {
    const account = await withAuthReaderRole((tx) =>
      tx.account.findUnique({
        where: { id: accountId },
        include: { studentProfile: { select: { id: true } } },
      })
    );

    if (!account || !account.isActive || account.deletedAt || !account.isSynthetic) {
      return null;
    }

    const { issuedAt, expiresAt } = createSessionTimestamps();
    return {
      accountId: account.id,
      email: account.email,
      displayName: account.displayName,
      role: account.role,
      isSynthetic: account.isSynthetic,
      studentProfileId: account.studentProfile?.id ?? null,
      issuedAt,
      expiresAt,
    };
  }
}

export const authProvider: AuthProvider = new SyntheticSandboxAuthProvider();
