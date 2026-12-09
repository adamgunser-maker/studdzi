import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

/**
 * Executes a Vault 1 database operation under the restricted, NOBYPASSRLS
 * `studdzi_vault1_runtime` PostgreSQL role with row-level security pinned
 * to a specific `studentProfileId` (unless `bypassRlsForAdminOrGuardian` is
 * explicitly set after server-side authorization).
 */
export async function withVault1RuntimeRole<T>(
  options: {
    studentProfileId?: string | null;
    bypassRlsForAdminOrGuardian?: boolean;
  },
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL ROLE studdzi_vault1_runtime`);
    await tx.$executeRaw`SELECT set_config('app.current_student_profile_id', ${options.studentProfileId ?? ""}, true)`;
    await tx.$executeRaw`SELECT set_config('app.bypass_student_rls', ${options.bypassRlsForAdminOrGuardian ? "true" : "false"}, true)`;
    return fn(tx);
  });
}

/**
 * Executes a Vault 2 read-only query under the restricted `studdzi_vault2_research`
 * PostgreSQL role (no access to Vault 1/3 and no write access in Phase 2).
 */
export async function withVault2ResearchRole<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL ROLE studdzi_vault2_research`);
    return fn(tx);
  });
}

/**
 * Executes a Vault 3 proprietary IP operation under the restricted `studdzi_vault3_ip`
 * PostgreSQL role (zero privileges on Vault 1 PII or Vault 2 tables).
 */
export async function withVault3IpRole<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL ROLE studdzi_vault3_ip`);
    return fn(tx);
  });
}

/**
 * Executes an append-only audit log write under `studdzi_audit_writer`
 * (INSERT-only on AuditEvent; zero SELECT/UPDATE/DELETE privileges).
 */
export async function withAuditWriterRole<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL ROLE studdzi_audit_writer`);
    return fn(tx);
  });
}

/**
 * Executes an authentication/relationship lookup under `studdzi_auth_reader`
 * (SELECT-only on Account, StudentProfile, GuardianRelationship).
 */
export async function withAuthReaderRole<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL ROLE studdzi_auth_reader`);
    return fn(tx);
  });
}
