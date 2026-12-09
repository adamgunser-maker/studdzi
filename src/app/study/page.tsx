import Link from "next/link";
import { getServerSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { SYNTHETIC_PRACTICE_QUESTIONS } from "@/modules/tutor/answer-evaluator";
import { TutorWorkspaceClient } from "@/components/TutorWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function StudyPage() {
  const session = await getServerSession();

  if (!session) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <h1 className="font-serif text-3xl text-stone-900">
          Sign in to start a study session
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Studdzi tutoring sessions are private to each signed-in student
          account and bound to approved classroom scope.
        </p>
        <Link
          href="/auth"
          className="mt-5 inline-block rounded-lg bg-[#1C4532] px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-900"
        >
          Sign In to Synthetic Sandbox
        </Link>
      </div>
    );
  }

  if (session.role !== "STUDENT" || !session.studentProfileId) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-amber-200 bg-amber-50 p-8">
        <h1 className="font-serif text-2xl text-stone-900">
          Student-Only Study Workspace
        </h1>
        <p className="mt-2 text-sm text-stone-700">
          Only an authorised student account can submit answers or record
          learning outcomes in a study session. Guardians can review progress
          from the Guardian Dashboard.
        </p>
        <Link
          href="/guardian"
          className="mt-4 inline-block rounded-lg bg-[#1C4532] px-4 py-2 text-sm font-medium text-white"
        >
          Open Guardian Dashboard
        </Link>
      </div>
    );
  }

  const profile = await getStudentDashboardData(
    session,
    session.studentProfileId
  );

  return (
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
  );
}
