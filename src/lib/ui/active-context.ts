import { GuardianLinkStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getServerSession } from "@/lib/auth/session";
import type { AuthSession } from "@/lib/auth/types";

export interface ResolvedStudentContext {
  session: AuthSession | null;
  studentProfileId: string | null;
}

/**
 * Resolves the active student profile ID strictly within server-side
 * authorization boundaries. Never returns a studentProfileId for an
 * unauthenticated visitor.
 */
export async function resolveActiveStudentContext(
  requestedStudentId?: string
): Promise<ResolvedStudentContext> {
  const session = await getServerSession();
  if (!session) {
    return { session: null, studentProfileId: null };
  }

  if (session.role === Role.STUDENT) {
    return { session, studentProfileId: session.studentProfileId };
  }

  if (session.role === Role.GUARDIAN) {
    const links = await prisma.guardianRelationship.findMany({
      where: {
        guardianAccountId: session.accountId,
        status: GuardianLinkStatus.ACTIVE,
      },
      select: { studentProfileId: true },
      orderBy: { createdAt: "asc" },
    });
    const allowedIds = new Set(links.map((l) => l.studentProfileId));
    if (requestedStudentId && allowedIds.has(requestedStudentId)) {
      return { session, studentProfileId: requestedStudentId };
    }
    return { session, studentProfileId: links[0]?.studentProfileId ?? null };
  }

  if (session.role === Role.ADMIN) {
    if (requestedStudentId) {
      return { session, studentProfileId: requestedStudentId };
    }
    const first = await prisma.studentProfile.findFirst({
      select: { id: true },
      orderBy: { createdAt: "asc" },
    });
    return { session, studentProfileId: first?.id ?? null };
  }

  return { session, studentProfileId: null };
}
