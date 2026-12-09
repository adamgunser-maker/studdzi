import { GuardianLinkStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { assertRole } from "@/lib/auth/authorization";
import type { AuthSession } from "@/lib/auth/types";

export async function getGuardianDashboardData(session: AuthSession) {
  assertRole(session, [Role.GUARDIAN, Role.ADMIN]);

  const whereClause =
    session.role === Role.GUARDIAN
      ? {
          guardianAccountId: session.accountId,
          status: GuardianLinkStatus.ACTIVE,
        }
      : { status: GuardianLinkStatus.ACTIVE };

  const links = await prisma.guardianRelationship.findMany({
    where: whereClause,
    include: {
      studentProfile: {
        include: {
          account: {
            select: { id: true, displayName: true, email: true, isSynthetic: true },
          },
          subjects: {
            include: { masteryEstimates: true },
          },
          assessments: {
            orderBy: { dueDate: "asc" },
            take: 4,
            include: { subject: { select: { name: true } } },
          },
          researchEligibility: true,
          consentRecords: {
            orderBy: { createdAt: "desc" },
            take: 5,
          },
          studySessions: {
            orderBy: { startedAt: "desc" },
            take: 5,
          },
        },
      },
    },
  });

  return links;
}
