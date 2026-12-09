import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import {
  ConsentWithdrawalSchema,
  GovernanceRequestSchema,
  ResearchConsentUpdateSchema,
} from "@/lib/validation/schemas";
import {
  createGovernanceRequest,
  getPrivacySnapshotForStudent,
  updateResearchParticipation,
  withdrawConsentRecord,
} from "@/modules/privacy-consent";
import { handleApiError } from "@/lib/api/responses";

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }
    const url = new URL(request.url);
    const studentProfileId =
      url.searchParams.get("studentProfileId") ?? session.studentProfileId;
    if (!studentProfileId) {
      return NextResponse.json(
        { error: "studentProfileId query parameter is required." },
        { status: 400 }
      );
    }
    const snapshot = await getPrivacySnapshotForStudent(
      session,
      studentProfileId
    );
    return NextResponse.json(snapshot);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }
    const body = await request.json();
    const parsed = ResearchConsentUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid research consent update.",
          issues: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }
    const updated = await updateResearchParticipation(session, parsed.data);
    return NextResponse.json({ researchEligibility: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }
    const body = await request.json();
    const parsed = GovernanceRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid governance request.",
          issues: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }
    const req = await createGovernanceRequest(session, parsed.data);
    return NextResponse.json({ request: req }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }
    const body = await request.json();
    const parsed = ConsentWithdrawalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid consent withdrawal payload.",
          issues: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }
    const updated = await withdrawConsentRecord(
      session,
      parsed.data.consentRecordId
    );
    return NextResponse.json({ consentRecord: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
