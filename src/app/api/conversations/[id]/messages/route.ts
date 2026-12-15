import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { withVault1RuntimeRole } from "@/lib/vaults/db-roles";
import {
  getConversationWithMessages,
  processConversationTurn,
} from "@/modules/tutor/conversation-engine";

const sendMessageSchema = z.object({
  content: z.string().max(4000).default(""),
  attachmentName: z.string().max(180).optional(),
  attachmentKind: z.enum(["homework_doc", "workings_photo"]).optional(),
  attachmentDataUrl: z.string().max(5_000_000).optional(),
  attachmentTextContent: z.string().max(50_000).optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session || session.role !== "STUDENT" || !session.studentProfileId) {
    return NextResponse.json(
      { error: "Student authentication required." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const conversation = await getConversationWithMessages(
    session.studentProfileId,
    id
  );
  if (!conversation) {
    return NextResponse.json(
      { error: "Conversation not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ conversation });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session || session.role !== "STUDENT" || !session.studentProfileId) {
    return NextResponse.json(
      { error: "Student authentication required." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid message payload." },
      { status: 400 }
    );
  }

  if (
    !parsed.data.content.trim() &&
    !parsed.data.attachmentName &&
    !parsed.data.attachmentDataUrl
  ) {
    return NextResponse.json(
      { error: "Please write a message or attach a file or photo." },
      { status: 400 }
    );
  }

  try {
    const outcome = await processConversationTurn({
      session,
      conversationId: id,
      studentMessage: parsed.data.content,
      attachmentName: parsed.data.attachmentName,
      attachmentKind: parsed.data.attachmentKind,
      attachmentDataUrl: parsed.data.attachmentDataUrl,
      attachmentTextContent: parsed.data.attachmentTextContent,
    });
    return NextResponse.json(outcome);
  } catch (err) {
    if (err instanceof Error && err.message === "CONVERSATION_NOT_FOUND") {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Unable to send message right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session || session.role !== "STUDENT" || !session.studentProfileId) {
    return NextResponse.json(
      { error: "Student authentication required." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const updated = await withVault1RuntimeRole(
    { studentProfileId: session.studentProfileId },
    (tx) =>
      tx.tutorConversation.updateMany({
        where: {
          id,
          studentProfileId: session.studentProfileId!,
          deletedAt: null,
        },
        data: {
          status: "ARCHIVED",
          deletedAt: new Date(),
        },
      })
  );

  if (updated.count === 0) {
    return NextResponse.json(
      { error: "Conversation not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
