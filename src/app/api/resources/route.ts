import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { ResourceUploadPlaceholderSchema } from "@/lib/validation/schemas";
import {
  listStudentResources,
  storeEducationalResourcePlaceholder,
} from "@/modules/classroom-intelligence";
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

    const resources = await listStudentResources(session, studentProfileId);
    return NextResponse.json({ resources });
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
    const parsed = ResourceUploadPlaceholderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid resource upload payload.",
          issues: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }

    const result = await storeEducationalResourcePlaceholder(
      session,
      parsed.data
    );
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
