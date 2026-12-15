import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, MessageSquare, Sparkles } from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { listStudentConversations } from "@/modules/tutor/conversation-engine";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { TutorCharacter } from "@/components/brand/TutorCharacter";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="My Progress" />
      </AppShell>
    );
  }

  const [profile, conversations] = await Promise.all([
    getStudentDashboardData(session, studentProfileId),
    listStudentConversations(studentProfileId),
  ]);

  const understood = profile.masteryEstimates.filter(
    (m) => m.evidenceCount > 0 && m.masteryLevel >= 0.72
  );
  const practising = profile.masteryEstimates.filter(
    (m) => m.evidenceCount > 0 && m.masteryLevel < 0.72
  );

  const achievements: string[] = [];
  if (conversations.length > 0) {
    achievements.push(
      `Worked through ${conversations.length} homework conversation${conversations.length === 1 ? "" : "s"} step by step.`
    );
  }
  if (understood.length > 0) {
    achievements.push(
      `Showed clear, independent understanding in ${understood.length} topic${understood.length === 1 ? "" : "s"}.`
    );
  }
  if (practising.length > 0) {
    achievements.push(
      `Kept practising ${practising.length} tricky area${practising.length === 1 ? "" : "s"} without giving up.`
    );
  }

  return (
    <AppShell session={session} headerBg="#079CF5">
      {/* TOMATO RED (#FF382C) PROGRESS BANNER */}
      <section className="w-full bg-[#FF382C] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-6 sm:py-8 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
          <h1 className="font-editorial text-[3.25rem] sm:text-[4.5rem] lg:text-[5.25rem] leading-[0.9] tracking-[-0.02em] text-[#111111]">
            My progress.
          </h1>
          <div className="hidden sm:block w-px h-14 bg-[#111111]/40" aria-hidden="true" />
          <p className="text-base sm:text-xl font-medium text-[#111111] max-w-lg leading-snug">
            Look how far you&apos;ve come — here&apos;s what you&apos;ve worked
            on and what&apos;s clicking.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 space-y-10">
        {/* 1. HOMEWORK YOU'VE WORKED ON */}
        <section className="space-y-4">
          <h2 className="font-editorial text-3xl text-[#111111] flex items-center gap-2.5">
            <MessageSquare className="w-6 h-6" />
            Homework you&apos;ve worked on
          </h2>
          {conversations.length === 0 ? (
            <div className="bg-[#FFFDF8] border border-[#111111]/20 p-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#4A4A46]">
                You haven&apos;t started a homework chat yet. Upload a Maths or
                English sheet to begin.
              </p>
              <Link
                href="/study?subject=mathematics&action=upload"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-[#F8F5ED] text-xs font-semibold"
              >
                Upload homework
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {conversations.map((c) => (
                <Link
                  key={c.id}
                  href={`/study?subject=${c.subjectKey}&conversationId=${c.id}`}
                  className={`p-5 border-2 border-[#111111] flex flex-col justify-between gap-3 hover:opacity-90 transition-opacity ${
                    c.subjectKey === "english" ? "bg-[#F5B9D3]" : "bg-[#FBE34D]"
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#111111]/75">
                      {c.subjectKey === "english" ? "ENGLISH" : "MATHS"}
                    </p>
                    <p className="font-editorial text-2xl text-[#111111]">
                      {c.title}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111]">
                    Continue homework
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* 2. CONCEPTS UNDERSTOOD & AREAS STILL PRACTISING */}
        <section className="grid md:grid-cols-2 gap-6">
          <div className="bg-[#FFFDF8] border-2 border-[#111111] p-6 space-y-4">
            <h2 className="font-editorial text-3xl text-[#111111] flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6" />
              Concepts you&apos;ve understood
            </h2>
            {understood.length === 0 ? (
              <p className="text-sm text-[#4A4A46]">
                As you solve questions on your own, the topics you&apos;ve nailed
                will appear here.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {understood.map((m) => (
                  <li
                    key={m.id}
                    className="p-3 bg-[#F8F5ED] border border-[#111111]/15"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-[#4A4A46]">
                      {m.subject.name}
                    </p>
                    <p className="text-sm font-semibold text-[#111111]">
                      {m.objective.title}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-[#FFFDF8] border-2 border-[#111111] p-6 space-y-4">
            <h2 className="font-editorial text-3xl text-[#111111] flex items-center gap-2">
              <BookOpen className="w-6 h-6" />
              Continuing to practise
            </h2>
            {practising.length === 0 ? (
              <p className="text-sm text-[#4A4A46]">
                Topics you&apos;re currently working through with Studdzi will
                show up here.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {practising.map((m) => (
                  <li
                    key={m.id}
                    className="p-3 bg-[#F8F5ED] border border-[#111111]/15"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-[#4A4A46]">
                      {m.subject.name}
                    </p>
                    <p className="text-sm font-semibold text-[#111111]">
                      {m.objective.title}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* 3. MEANINGFUL LEARNING ACHIEVEMENTS */}
        <section className="bg-[#40C9C6] border-2 border-[#111111] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="shrink-0">
            <TutorCharacter state="encouraging" size="md" />
          </div>
          <div className="space-y-3">
            <h2 className="font-editorial text-3xl text-[#111111] flex items-center gap-2">
              <Sparkles className="w-6 h-6" />
              Meaningful achievements
            </h2>
            {achievements.length === 0 ? (
              <p className="text-sm text-[#111111]/85">
                Every paper-first attempt you share builds genuine learning
                progress — start your first homework chat whenever you&apos;re
                ready.
              </p>
            ) : (
              <ul className="space-y-1.5 text-sm font-medium text-[#111111]">
                {achievements.map((a, idx) => (
                  <li key={idx}>• {a}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
