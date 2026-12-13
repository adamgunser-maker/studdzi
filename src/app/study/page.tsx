import Link from "next/link";
import { getServerSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { SYNTHETIC_PRACTICE_QUESTIONS } from "@/modules/tutor/answer-evaluator";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { TutorWorkspaceClient } from "@/components/TutorWorkspaceClient";
import { VoiceTutorConsole } from "@/components/workspaces/VoiceTutorConsole";
import { InteractiveMathsWorkspace } from "@/components/workspaces/InteractiveMathsWorkspace";
import { InteractiveEnglishWorkspace } from "@/components/workspaces/InteractiveEnglishWorkspace";

export const dynamic = "force-dynamic";

export default async function StudyPage({
  searchParams,
}: {
  searchParams?: Promise<{ subject?: string }>;
}) {
  const session = await getServerSession();
  const resolvedParams = searchParams ? await searchParams : {};
  const activeSubject: "mathematics" | "english" =
    resolvedParams.subject === "english" ? "english" : "mathematics";

  if (!session) {
    return (
      <AppShell session={null}>
        <UnauthenticatedGate screenName="Personal Tutor Session" />
      </AppShell>
    );
  }

  if (session.role !== "STUDENT" || !session.studentProfileId) {
    return (
      <AppShell session={session}>
        <div className="mx-auto max-w-2xl px-4 py-16">
          <div className="border-2 border-[#171717] bg-[#FBE34D] p-8 space-y-3">
            <h1 className="font-editorial text-3xl text-[#171717]">
              Student-Only Study Workspace
            </h1>
            <p className="text-sm text-[#171717]/85">
              Only an authorised student account can submit answers or record
              learning outcomes in a study session. Guardians can review
              progress from the Guardian Dashboard, and administrators can
              compare all 6 student journeys in Founder Design Review.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/guardian"
                className="inline-block border-2 border-[#171717] bg-[#171717] px-4 py-2 text-xs font-graphic font-bold text-[#F5F1E8]"
              >
                Open Guardian Dashboard
              </Link>
              {session.role === "ADMIN" && (
                <Link
                  href="/founder-demo"
                  className="inline-block border-2 border-[#171717] bg-[#FFFDF8] px-4 py-2 text-xs font-graphic font-bold text-[#171717]"
                >
                  Open Founder Design Review
                </Link>
              )}
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  const profile = await getStudentDashboardData(
    session,
    session.studentProfileId
  );

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[#171717] pb-5">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#4A4A46]">
              Personal AI Tutor · Voice &amp; Text Parity · Calm Study Relay
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl text-[#171717] mt-1">
              {activeSubject === "english"
                ? "English Tutor Session"
                : "Mathematics Tutor Session"}
            </h1>
          </div>
          <div className="flex gap-2">
            <Link
              href="/study?subject=mathematics"
              className={`px-4 py-2 border-2 border-[#171717] text-xs font-graphic font-bold ${
                activeSubject === "mathematics"
                  ? "bg-[#079CF5] text-[#171717]"
                  : "bg-[#FFFDF8] text-[#171717]"
              }`}
            >
              Mathematics Studio
            </Link>
            <Link
              href="/study?subject=english"
              className={`px-4 py-2 border-2 border-[#171717] text-xs font-graphic font-bold ${
                activeSubject === "english"
                  ? "bg-[#FF382C] text-[#F5F1E8]"
                  : "bg-[#FFFDF8] text-[#171717]"
              }`}
            >
              English Studio
            </Link>
          </div>
        </div>

        {/* Unified Voice + Text Tutor Console */}
        <VoiceTutorConsole
          tutorName="Pip"
          subject={activeSubject}
          initialPrompt={
            activeSubject === "english"
              ? "Hi, I'm Pip, your Studdzi AI tutor. Let's read 'The Harbour Lantern' together — click any sentence that proves Tane knows the jetty well."
              : "Hi, I'm Pip, your Studdzi AI tutor. Let's compare 3/4 and 5/8 using your teacher's Common Denominator Table — try adjusting the bars below."
          }
        />

        {/* Subject Interactive Workspace */}
        {activeSubject === "english" ? (
          <InteractiveEnglishWorkspace />
        ) : (
          <InteractiveMathsWorkspace />
        )}

        {/* Preserved Vault 1 Stateful Study Relay Engine */}
        <div className="border-t-2 border-[#171717] pt-8">
          <h2 className="font-editorial text-2xl text-[#171717] mb-4">
            Recorded Adaptive Study Relay (Vault 1 Engine)
          </h2>
          <TutorWorkspaceClient
            studentProfileId={profile.id}
            studentName={profile.account.displayName}
            educationalStage={profile.educationalStage}
            ageBand={profile.ageBand}
            subjects={profile.subjects.map((s) => ({
              id: s.id,
              name: s.name,
              code: s.code,
              objectives: s.objectives.map((o) => ({
                id: o.id,
                title: o.title,
                code: o.code,
              })),
            }))}
            questions={SYNTHETIC_PRACTICE_QUESTIONS.map((q) => ({
              id: q.id,
              stage: q.stage,
              topicTitle: q.topicTitle,
              prompt: q.prompt,
              requiredTeacherMethod: q.requiredTeacherMethod,
            }))}
          />
        </div>
      </div>
    </AppShell>
  );
}
