import Link from "next/link";
import { getServerSession } from "@/lib/auth/session";
import {
  getConversationWithMessages,
  listStudentConversations,
  type EmbeddedToolSpec,
} from "@/modules/tutor/conversation-engine";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import {
  ConversationalTutorWorkspace,
  type SerialisedConversation,
} from "@/components/workspaces/ConversationalTutorWorkspace";

export const dynamic = "force-dynamic";

export default async function StudyPage({
  searchParams,
}: {
  searchParams?: Promise<{
    subject?: string;
    action?: string;
    conversationId?: string;
  }>;
}) {
  const session = await getServerSession();
  const resolved = searchParams ? await searchParams : {};
  const activeSubject: "mathematics" | "english" =
    resolved.subject === "english" ? "english" : "mathematics";

  if (!session) {
    return (
      <AppShell session={null}>
        <UnauthenticatedGate screenName="Personal Tutor" />
      </AppShell>
    );
  }

  if (session.role !== "STUDENT" || !session.studentProfileId) {
    return (
      <AppShell session={session}>
        <div className="mx-auto max-w-2xl px-5 py-16">
          <div className="bg-[#FBE34D] p-8 space-y-4">
            <h1 className="font-editorial text-4xl text-[#111111]">
              Student tutoring chat
            </h1>
            <p className="text-sm text-[#111111]/85 leading-relaxed">
              Sign in as a student account to chat with Studdzi about homework.
              Parents and guardians can manage resources, study plans, and
              progress from the Parent Portal.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/guardian"
                className="inline-block bg-[#111111] px-5 py-3 text-xs font-semibold text-[#F8F5ED]"
              >
                Open Parent Portal
              </Link>
              {session.role === "ADMIN" && (
                <Link
                  href="/founder-demo"
                  className="inline-block bg-[#F8F5ED] px-5 py-3 text-xs font-semibold text-[#111111]"
                >
                  Open Founder Review
                </Link>
              )}
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  const activeList = await listStudentConversations(
    session.studentProfileId,
    activeSubject
  );

  const targetConversationId =
    resolved.action === "upload"
      ? undefined
      : resolved.conversationId ?? activeList[0]?.id;

  const loaded = targetConversationId
    ? await getConversationWithMessages(
        session.studentProfileId,
        targetConversationId
      )
    : null;

  const serialised: SerialisedConversation | null = loaded
    ? {
        id: loaded.id,
        subjectKey: loaded.subjectKey,
        title: loaded.title,
        status: loaded.status,
        messages: loaded.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          attachmentName: m.attachmentName,
          attachmentKind: m.attachmentKind,
          attachmentPreviewDataUrl: m.attachmentPreviewDataUrl,
          embeddedToolJson: (m.embeddedToolJson as EmbeddedToolSpec | null) ?? null,
          characterState: m.characterState,
          createdAt: m.createdAt.toISOString(),
        })),
      }
    : null;

  return (
    <AppShell session={session} headerBg="#079CF5">
      <ConversationalTutorWorkspace
        subject={activeSubject}
        initialAction={resolved.action}
        initialConversation={serialised}
        activeConversations={activeList.map((c) => ({
          id: c.id,
          title: c.title,
          updatedAt: c.updatedAt.toISOString(),
        }))}
      />
    </AppShell>
  );
}
