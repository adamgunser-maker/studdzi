import { AuthorizationError } from "@/lib/auth/types";

/**
 * MODULE: Physical Three-Vault Database Separation Configuration (Phase 6A Section 6)
 * ====================================================================================
 * Prepares migration from logical PostgreSQL role/RLS isolation (preserved as
 * defence-in-depth) to three physically independent PostgreSQL database instances:
 *   - Vault 1 (`VAULT_1_DATABASE_URL`): Private Student Intelligence
 *   - Vault 2 (`VAULT_2_DATABASE_URL`): Collective Research (hard-disabled in Phase 6A)
 *   - Vault 3 (`VAULT_3_DATABASE_URL`): Proprietary Studdzi Intelligence
 *
 * In local development/CI without separate physical hosts provisioned, each vault
 * falls back to `DATABASE_URL` while enforcing distinct PostgreSQL roles, RLS,
 * and inter-vault process access contracts.
 */

export type VaultId = "VAULT_1_STUDENT" | "VAULT_2_RESEARCH" | "VAULT_3_IP";
export type RuntimeProcessKind =
  | "ORDINARY_TUTORING_PROCESS"
  | "RESEARCH_PIPELINE_PROCESS"
  | "MODEL_REGISTRY_ADMIN_PROCESS";

export interface VaultConnectionDescriptor {
  vaultId: VaultId;
  envVarName: string;
  physicallySeparated: boolean;
  kmsKeyAlias: string;
  backupRetentionProposalDays: number;
  postgresqlRole: string;
}

export function inspectPhysicalVaultTopology(
  env: Record<string, string | undefined> = process.env
): {
  mode: "PHYSICAL_THREE_VAULT" | "LOGICAL_DEFENCE_IN_DEPTH_SANDBOX";
  vaults: VaultConnectionDescriptor[];
} {
  const v1 = env.VAULT_1_DATABASE_URL;
  const v2 = env.VAULT_2_DATABASE_URL;
  const v3 = env.VAULT_3_DATABASE_URL;
  const allDistinct =
    Boolean(v1 && v2 && v3) && v1 !== v2 && v2 !== v3 && v1 !== v3;

  return {
    mode: allDistinct
      ? "PHYSICAL_THREE_VAULT"
      : "LOGICAL_DEFENCE_IN_DEPTH_SANDBOX",
    vaults: [
      {
        vaultId: "VAULT_1_STUDENT",
        envVarName: "VAULT_1_DATABASE_URL",
        physicallySeparated: Boolean(v1 && v1 !== env.DATABASE_URL),
        kmsKeyAlias: "alias/studdzi-vault1-student-pii-nz",
        backupRetentionProposalDays: 35,
        postgresqlRole: "studdzi_vault1_runtime",
      },
      {
        vaultId: "VAULT_2_RESEARCH",
        envVarName: "VAULT_2_DATABASE_URL",
        physicallySeparated: Boolean(v2 && v2 !== env.DATABASE_URL),
        kmsKeyAlias: "alias/studdzi-vault2-research-nz",
        backupRetentionProposalDays: 90,
        postgresqlRole: "studdzi_vault2_research",
      },
      {
        vaultId: "VAULT_3_IP",
        envVarName: "VAULT_3_DATABASE_URL",
        physicallySeparated: Boolean(v3 && v3 !== env.DATABASE_URL),
        kmsKeyAlias: "alias/studdzi-vault3-proprietary-ip-nz",
        backupRetentionProposalDays: 365,
        postgresqlRole: "studdzi_vault3_ip",
      },
    ],
  };
}

/**
 * Enforces strict inter-vault access boundaries at the process/contract layer:
 * - Ordinary tutoring processes can NEVER access Vault 2 or unrestricted Vault 3.
 * - Research processes can NEVER query Vault 1 private student records.
 */
export function assertProcessVaultAccessAllowed(input: {
  processKind: RuntimeProcessKind;
  targetVault: VaultId;
  unrestrictedWrite?: boolean;
}): void {
  if (
    input.processKind === "ORDINARY_TUTORING_PROCESS" &&
    (input.targetVault === "VAULT_2_RESEARCH" ||
      (input.targetVault === "VAULT_3_IP" && input.unrestrictedWrite))
  ) {
    throw new AuthorizationError(
      `Inter-vault policy violation: ${input.processKind} is denied access to ${input.targetVault}.`,
      403,
      "INTER_VAULT_ACCESS_DENIED"
    );
  }

  if (
    input.processKind === "RESEARCH_PIPELINE_PROCESS" &&
    input.targetVault === "VAULT_1_STUDENT"
  ) {
    throw new AuthorizationError(
      "Inter-vault policy violation: research processes may NEVER query Vault 1 private student records.",
      403,
      "RESEARCH_VAULT1_ACCESS_DENIED"
    );
  }
}
