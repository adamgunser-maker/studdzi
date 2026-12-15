import Link from "next/link";
import { ArrowRight, MessageSquare, Upload } from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { listStudentConversations } from "@/modules/tutor/conversation-engine";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { FounderPhotoSlot } from "@/components/brand/FounderPhotoSlot";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Student Home" />
      </AppShell>
    );
  }

  const [profile, activeConversations] = await Promise.all([
    getStudentDashboardData(session, studentProfileId),
    listStudentConversations(studentProfileId),
  ]);

  const firstName = profile.account.displayName.split(" ")[0];
  const mathsConvs = activeConversations.filter(
    (c) => c.subjectKey === "mathematics"
  );
  const englishConvs = activeConversations.filter(
    (c) => c.subjectKey === "english"
  );

  const understoodCount = profile.masteryEstimates.filter(
    (m) => m.masteryLevel >= 0.72
  ).length;
  const practisingCount = profile.masteryEstimates.filter(
    (m) => m.evidenceCount > 0 && m.masteryLevel < 0.72
  ).length;

  return (
    <AppShell session={session} headerBg="#079CF5">
      {/* 1. ELECTRIC BLUE PERSONALISED GREETING */}
      <section className="w-full bg-[#079CF5] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-8 pb-12 sm:pt-12 sm:pb-16">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]">
                YOUR PERSONAL TUTOR
              </p>
              <h1 className="font-editorial text-[3.25rem] sm:text-[4.75rem] lg:text-[5.75rem] text-[#111111] leading-[0.93] tracking-[-0.02em]">
                Hello, {firstName}.
                <br />
                <span className="italic">What are we working on?</span>
              </h1>
              <p className="text-base sm:text-xl text-[#111111]/90 leading-snug max-w-xl">
                Upload your Maths or English homework to start a chat, or pick up
                right where you left off.
              </p>
            </div>

            <div className="lg:col-span-5 hidden sm:block">
              <FounderPhotoSlot slotId="student-hero" className="aspect-[3/2]" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. MATHS (Lemon Yellow) & ENGLISH (Bubblegum Pink) — EXACTLY TWO ACTIONS EACH */}
      <section className="w-full grid lg:grid-cols-2">
        {/* 01 / MATHS */}
        <div className="bg-[#FBE34D] text-[#111111] px-5 sm:px-8 lg:px-12 py-12 sm:py-14 grid grid-cols-12 gap-6 items-center">
          <div className="col-span-12 sm:col-span-7 space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]">
              01 / MATHS
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-[0.96] tracking-[-0.015em] text-[#111111]">
              Maths.
            </h2>

            <div className="flex flex-col gap-3 pt-1">
              <Link
                href="/study?subject=mathematics&action=upload"
                className="inline-flex items-center justify-between gap-3 px-5 py-3.5 bg-[#111111] text-[#F8F5ED] text-sm font-semibold hover:opacity-85 transition-opacity"
              >
                <span className="inline-flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Upload homework
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              {mathsConvs.length === 1 ? (
                <Link
                  href={`/study?subject=mathematics&conversationId=${mathsConvs[0].id}`}
                  className="inline-flex items-center justify-between gap-3 px-5 py-3.5 border-2 border-[#111111] bg-[#FFFDF8] text-[#111111] text-sm font-semibold hover:bg-[#111111] hover:text-[#F8F5ED] transition-colors"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    Continue homework
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
              ) : mathsConvs.length > 1 ? (
                <div className="space-y-2 border-2 border-[#111111] bg-[#FFFDF8] p-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#111111]">
                    Continue homework
                  </p>
                  <div className="space-y-1.5">
                    {mathsConvs.slice(0, 3).map((c) => (
                      <Link
                        key={c.id}
                        href={`/study?subject=mathematics&conversationId=${c.id}`}
                        className="flex items-center justify-between gap-2 text-xs font-semibold text-[#111111] hover:underline py-1"
                      >
                        <span className="truncate">{c.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="px-4 py-3 border border-[#111111]/40 bg-[#FFFDF8]/70 text-xs text-[#111111]/85">
                  <span className="font-semibold">Continue homework:</span> No
                  unfinished Maths homework yet — upload homework to get started.
                </div>
              )}
            </div>
          </div>

          <div className="col-span-12 sm:col-span-5">
            <FounderPhotoSlot slotId="student-maths" className="aspect-[4/3]" />
          </div>
        </div>

        {/* 02 / ENGLISH */}
        <div className="bg-[#F5B9D3] text-[#111111] px-5 sm:px-8 lg:px-12 py-12 sm:py-14 grid grid-cols-12 gap-6 items-center">
          <div className="col-span-12 sm:col-span-7 space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]">
              02 / ENGLISH
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-[0.96] tracking-[-0.015em] text-[#111111]">
              English.
            </h2>

            <div className="flex flex-col gap-3 pt-1">
              <Link
                href="/study?subject=english&action=upload"
                className="inline-flex items-center justify-between gap-3 px-5 py-3.5 bg-[#111111] text-[#F8F5ED] text-sm font-semibold hover:opacity-85 transition-opacity"
              >
                <span className="inline-flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Upload homework
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              {englishConvs.length === 1 ? (
                <Link
                  href={`/study?subject=english&conversationId=${englishConvs[0].id}`}
                  className="inline-flex items-center justify-between gap-3 px-5 py-3.5 border-2 border-[#111111] bg-[#FFFDF8] text-[#111111] text-sm font-semibold hover:bg-[#111111] hover:text-[#F8F5ED] transition-colors"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    Continue homework
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
              ) : englishConvs.length > 1 ? (
                <div className="space-y-2 border-2 border-[#111111] bg-[#FFFDF8] p-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#111111]">
                    Continue homework
                  </p>
                  <div className="space-y-1.5">
                    {englishConvs.slice(0, 3).map((c) => (
                      <Link
                        key={c.id}
                        href={`/study?subject=english&conversationId=${c.id}`}
                        className="flex items-center justify-between gap-2 text-xs font-semibold text-[#111111] hover:underline py-1"
                      >
                        <span className="truncate">{c.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="px-4 py-3 border border-[#111111]/40 bg-[#FFFDF8]/70 text-xs text-[#111111]/85">
                  <span className="font-semibold">Continue homework:</span> No
                  unfinished English homework yet — upload homework to get started.
                </div>
              )}
            </div>
          </div>

          <div className="col-span-12 sm:col-span-5">
            <FounderPhotoSlot slotId="student-english" className="aspect-[4/3]" />
          </div>
        </div>
      </section>

      {/* 3. SIMPLE MY PROGRESS SECTION */}
      <section className="w-full bg-[#F8F5ED] border-t border-[#111111]/15">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#FF382C]">
              MY PROGRESS
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#111111]">
              Look how far you&apos;ve come.
            </h2>
            <p className="text-sm text-[#4A4A46]">
              {understoodCount > 0 || practisingCount > 0
                ? `${understoodCount} concept${understoodCount === 1 ? "" : "s"} understood · ${practisingCount} in progress`
                : "Upload your first piece of homework to start tracking what you've learned."}
            </p>
          </div>
          <Link
            href="/progress"
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#FF382C] text-[#111111] font-semibold text-sm hover:opacity-90 transition-opacity self-start sm:self-auto"
          >
            Open My progress
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </AppShell>
  );
}
