import Link from "next/link";
import { getServerSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { SYNTHETIC_PRACTICE_QUESTIONS } from "@/modules/tutor/answer-evaluator";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { EditorialTutorWorkspace } from "@/components/workspaces/EditorialTutorWorkspace";
import { TutorWorkspaceClient } from "@/components/TutorWorkspaceClient";
import { withVault1RuntimeRole } from "@/lib/vaults/db-roles";

export const dynamic = "force-dynamic";

export default async function StudyPage({
  searchParams,
}: {
  searchParams?: Promise<{ subject?: string; mode?: string }>;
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
        <div className="mx-auto max-w-2xl px-5 py-16">
          <div className="bg-[#FBE34D] p-8 space-y-4">
            <h1 className="font-editorial text-4xl text-[#111111]">
              Student study workspace
            </h1>
            <p className="text-sm text-[#111111]/85 leading-relaxed">
              Only an authorised student account can submit answers or record
              learning outcomes in a study session. Guardians can review
              progress from the Guardian Dashboard, and administrators can open
              Founder Review.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/guardian"
                className="inline-block bg-[#111111] px-5 py-3 text-xs font-semibold text-[#F8F5ED]"
              >
                Open guardian dashboard
              </Link>
              {session.role === "ADMIN" && (
                <Link
                  href="/founder-demo"
                  className="inline-block bg-[#F8F5ED] px-5 py-3 text-xs font-semibold text-[#111111]"
                >
                  Open founder review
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

  const matchedSubject =
    profile.subjects.find((s) =>
      activeSubject === "english"
        ? s.name.toLowerCase().includes("english")
        : s.name.toLowerCase().includes("math")
    ) ?? profile.subjects[0];

  const matchedObjective = matchedSubject?.objectives[0];
  const latestRelay = matchedSubject && matchedObjective
    ? await withVault1RuntimeRole({ studentProfileId: profile.id }, (tx) =>
      tx.studyRelay.findFirst({
        where: { studentProfileId: profile.id, subjectId: matchedSubject.id, objectiveId: matchedObjective.id },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      }))
    : null;

  return (
    <AppShell session={session} headerBg="#079CF5">
      {/* Approved Editorial Tutor Workspace wired to real Vault 1 persistence */}
      <EditorialTutorWorkspace
        subject={activeSubject}
        initialMode={resolvedParams.mode}
        subjectId={matchedSubject?.id}
        objectiveId={matchedObjective?.id}
        objectiveTitle={matchedObjective?.title}
        initialVoiceRelayId={latestRelay?.id}
      />

      {/* Preserved Stateful Study Relay Session Engine */}
      <section className="w-full bg-[#F8F5ED] border-t border-[#111111]/15">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10">
          <details className="group">
            <summary className="cursor-pointer font-editorial text-2xl text-[#111111] select-none list-none flex items-center justify-between">
              <span>Full adaptive practice log &amp; curriculum questions</span>
              <span className="text-xs font-sans font-semibold underline">
                Open / close
              </span>
            </summary>
            <div className="pt-6">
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
          </details>
        </div>
      </section>
    </AppShell>
  );
}
