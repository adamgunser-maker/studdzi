import { NextResponse } from "next/server";
import { AuditOutcome, VaultBoundary } from "@prisma/client";
import { authProvider } from "@/lib/auth/provider";
import { setServerSessionCookie } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/auth/authorization";
import { SyntheticSignInSchema } from "@/lib/validation/schemas";
import { handleApiError } from "@/lib/api/responses";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = SyntheticSignInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid sign-in payload.",
          issues: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }

    const session = await authProvider.authenticateWithCredentials(
      parsed.data.email,
      parsed.data.password
    );

    if (!session) {
      await logAuditEvent({
        vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
        action: "SYNTHETIC_SIGN_IN_FAILED",
        resourceType: "Account",
        outcome: AuditOutcome.DENIED,
        reason: "Invalid credentials or non-synthetic account rejected",
      });
      return NextResponse.json(
        { error: "Invalid synthetic demonstration credentials." },
        { status: 401 }
      );
    }

    await setServerSessionCookie(session);
    await logAuditEvent({
      actorAccountId: session.accountId,
      actorRole: session.role,
      targetStudentId: session.studentProfileId,
      vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
      action: "SYNTHETIC_SIGN_IN_SUCCESS",
      resourceType: "Account",
      resourceId: session.accountId,
      outcome: AuditOutcome.ALLOWED,
    });

    return NextResponse.json({ session });
  } catch (err) {
    return handleApiError(err);
  }
}
