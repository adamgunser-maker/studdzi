import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import {
  createHomeworkConversation,
  listStudentConversations,
} from "@/modules/tutor/conversation-engine";
import { documentExtractor } from "@/modules/classroom-intelligence/document-extractor";

const createConvSchema = z.object({
  subjectKey: z.enum(["mathematics", "english"]).default("mathematics"),
  homeworkTitle: z.string().max(180).optional(),
  attachmentName: z.string().max(180).optional(),
  attachmentTextContent: z.string().max(50_000).optional(),
  attachmentPreviewDataUrl: z.string().max(4_000_000).optional(),
});

export async function GET(request: NextRequest) {
  const session = await getServerSession();
  if (!session || session.role !== "STUDENT" || !session.studentProfileId) {
    return NextResponse.json(
      { error: "Student authentication required." },
      { status: 401 }
    );
  }

  const subjectParam = request.nextUrl.searchParams.get("subject");
  const subjectKey =
    subjectParam === "english"
      ? "english"
      : subjectParam === "mathematics"
      ? "mathematics"
      : undefined;

  const conversations = await listStudentConversations(
    session.studentProfileId,
    subjectKey
  );
  return NextResponse.json({ conversations });
}

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session || session.role !== "STUDENT" || !session.studentProfileId) {
    return NextResponse.json(
      { error: "Student authentication required." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = createConvSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid conversation payload." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const profile = await getStudentDashboardData(
    session,
    session.studentProfileId
  );
  const matchedSubject =
    profile.subjects.find((s) =>
      data.subjectKey === "english"
        ? s.name.toLowerCase().includes("english")
        : s.name.toLowerCase().includes("math")
    ) ?? profile.subjects[0];
  const matchedObjective = matchedSubject?.objectives[0];

  // Background document inspection when text content is uploaded
  let extractedText: string | undefined;
  if (data.attachmentTextContent && data.attachmentTextContent.trim().length > 0) {
    const res = await documentExtractor.extract({
      buffer: Buffer.from(data.attachmentTextContent, "utf8"),
      detectedFormat: "PLAIN_TEXT",
      filename: data.attachmentName ?? "homework.txt",
    });
    extractedText = res.pages.map((p) => p.rawExtractedText).join("\n");
  }

  const conversation = await createHomeworkConversation({
    studentProfileId: session.studentProfileId,
    subjectKey: data.subjectKey,
    subjectId: matchedSubject?.id,
    objectiveId: matchedObjective?.id,
    homeworkTitle: data.homeworkTitle ?? data.attachmentName,
    extractedText,
    attachmentName: data.attachmentName,
    attachmentPreviewDataUrl: data.attachmentPreviewDataUrl,
  });

  return NextResponse.json({ conversation }, { status: 201 });
}
