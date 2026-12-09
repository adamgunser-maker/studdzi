import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/responses";
import { correctExtractedPageContent } from "@/modules/classroom-intelligence/service";

const CorrectionSchema = z.object({
  studentProfileId: z.string().min(1),
  extractedContentId: z.string().min(1),
  correctedText: z.string().trim().min(1).max(30000),
  note: z.string().trim().max(240).optional(),
});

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
    const parsed = CorrectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid extraction correction payload." },
        { status: 400 }
      );
    }
    const updated = await correctExtractedPageContent(session, parsed.data);
    return NextResponse.json({ extractedContent: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
