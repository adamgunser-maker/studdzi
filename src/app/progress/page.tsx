import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Pencil,
  RefreshCw,
  Star,
  Target,
} from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { TutorCharacter } from "@/components/brand/TutorCharacter";

type EvidenceBucket =
  | "retained"
  | "independent"
  | "assisted"
  | "practising"
  | "insufficient";

function classifyEvidenceBucket(
  masteryLevel: number,
  evidenceCount: number,
  confidenceInterval: number
): EvidenceBucket {
  if (evidenceCount === 0) return "insufficient";
  if (masteryLevel >= 0.85 && evidenceCount >= 3 && confidenceInterval < 0.28) {
    return "retained";
  }
  if (masteryLevel >= 0.72) return "independent";
  if (masteryLevel >= 0.45) return "assisted";
  return "practising";
}

export default async function ProgressPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="My Progress" />
      </AppShell>
    );
  }

  const profile = await getStudentDashboardData(session, studentProfileId);

  const buckets: Record<
    EvidenceBucket,
    Array<{ id: string; subject: string; title: string; focus?: string }>
  > = {
    retained: [],
    independent: [],
    assisted: [],
    practising: [],
    insufficient: [],
  };

  for (const m of profile.masteryEstimates) {
    const bucket = classifyEvidenceBucket(
      m.masteryLevel,
      m.evidenceCount,
      m.confidenceInterval
    );
    const notes = Array.isArray(m.misconceptionNotes)
      ? (m.misconceptionNotes as string[])
      : [];
    buckets[bucket].push({
      id: m.id,
      subject: m.subject.name,
      title: m.objective.title,
      focus: notes[0],
    });
  }

  const figuredOut = [...buckets.retained, ...buckets.independent];
  const workingOn = [...buckets.assisted, ...buckets.practising];
  const nextAssessment = profile.assessments[0] ?? null;

  const summaryStatement =
    figuredOut.length > 0
      ? `You have shown independent or retained understanding on ${figuredOut.length} topic${
          figuredOut.length === 1 ? "" : "s"
        }, with ${workingOn.length} topic${
          workingOn.length === 1 ? "" : "s"
        } currently in guided practice.`
      : workingOn.length > 0
      ? `You are actively building understanding across ${workingOn.length} topic${
          workingOn.length === 1 ? "" : "s"
        }. Keep working step by step on paper — every attempt builds real evidence.`
      : "There isn't enough learning evidence recorded yet. Complete a short Maths or English session to start tracking what's clicking.";

  // Spaced retrieval target for "Check what I remember"
  const retrievalTarget =
    buckets.retained[0] ?? buckets.independent[0] ?? workingOn[0] ?? null;
  const retrievalHref = retrievalTarget?.subject
    .toLowerCase()
    .includes("english")
    ? "/study?subject=english&mode=practice"
    : "/study?subject=mathematics&mode=practice";

  return (
    <AppShell session={session} headerBg="#079CF5">
      {/* TOMATO RED (#FF382C) PROGRESS BANNER */}
      <section className="w-full bg-[#FF382C] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-6 sm:py-8 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
          <h1 className="font-editorial text-[3.5rem] sm:text-[4.75rem] lg:text-[5.5rem] leading-[0.9] tracking-[-0.02em] text-[#111111]">
            My progress.
          </h1>
          <div className="hidden sm:block w-px h-14 bg-[#111111]/40" aria-hidden="true" />
          <p className="text-base sm:text-xl font-medium text-[#111111] max-w-lg leading-snug">
            A look at what you&apos;ve learned, what&apos;s clicking, and
            what&apos;s next.
          </p>
        </div>
      </section>

      {/* WARM OFF-WHITE (#F8F5ED) PROGRESS CANVAS — SQUARE PANELS, APPROVED PALETTE ONLY (NO LAVENDER) */}
      <section className="w-full bg-[#F8F5ED] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 sm:py-12 space-y-10">
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: Supporting Tutor Character */}
            <div className="lg:col-span-3 lg:border-r lg:border-[#111111]/25 lg:pr-6 flex flex-col items-center lg:items-start gap-3">
              <TutorCharacter
                state={figuredOut.length > 0 ? "encouraging" : "understanding"}
                size="md"
              />
              <p className="text-xs text-[#4A4A46] leading-relaxed text-center lg:text-left">
                Working estimates based on your recorded practice — never peer
                rankings or grades.
              </p>
            </div>

            {/* RIGHT: Square Colour-Field Summary Panels (Approved Palette Only) */}
            <div className="lg:col-span-9 space-y-5">
              {/* Top Panel — Lemon Yellow (#FBE34D) */}
              <div className="bg-[#FBE34D] text-[#111111] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <h2 className="font-editorial text-3xl sm:text-4xl leading-[0.98] shrink-0">
                  Look how far
                  <br />
                  you&apos;ve come.
                </h2>
                <div className="hidden md:block w-px h-14 bg-[#111111]/35 shrink-0" />
                <p className="text-sm sm:text-base text-[#111111] leading-relaxed flex-1">
                  {summaryStatement}
                </p>
                <Star className="w-8 h-8 shrink-0 hidden sm:block" />
              </div>

              {/* Three Square Panels — Pink, Turquoise, Electric Blue (NO LAVENDER) */}
              <div className="grid md:grid-cols-3 gap-5">
                {/* What you've figured out. — Bubblegum Pink (#F5B9D3) */}
                <div className="bg-[#F5B9D3] text-[#111111] p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-editorial text-3xl leading-[0.98]">
                      What you&apos;ve
                      <br />
                      figured out.
                    </h3>
                    <CheckCircle2 className="w-6 h-6 shrink-0 mt-1" />
                  </div>
                  {figuredOut.length === 0 ? (
                    <p className="text-sm text-[#111111]/85 leading-relaxed">
                      Not enough independent evidence yet — keep practising and
                      topics you solve on your own will appear here.
                    </p>
                  ) : (
                    <p className="text-sm text-[#111111] leading-relaxed">
                      {figuredOut
                        .slice(0, 3)
                        .map((i) => i.title)
                        .join(", ")}
                      .
                    </p>
                  )}
                </div>

                {/* What we're working on. — Turquoise (#40C9C6) */}
                <div className="bg-[#40C9C6] text-[#111111] p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-editorial text-3xl leading-[0.98]">
                      What we&apos;re
                      <br />
                      working on.
                    </h3>
                    <Target className="w-6 h-6 shrink-0 mt-1" />
                  </div>
                  {workingOn.length === 0 ? (
                    <p className="text-sm text-[#111111]/85 leading-relaxed">
                      No topics currently in guided practice. Pick a Maths or
                      English topic to begin.
                    </p>
                  ) : (
                    <p className="text-sm text-[#111111] leading-relaxed">
                      {workingOn
                        .slice(0, 3)
                        .map((i) => i.title)
                        .join(", ")}
                      .
                    </p>
                  )}
                </div>

                {/* What's coming up. — Electric Blue (#079CF5) */}
                <div className="bg-[#079CF5] text-[#111111] p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-editorial text-3xl leading-[0.98]">
                      What&apos;s
                      <br />
                      coming up.
                    </h3>
                    <Calendar className="w-6 h-6 shrink-0 mt-1" />
                  </div>
                  {nextAssessment ? (
                    <p className="text-sm text-[#111111] leading-relaxed">
                      <strong>{nextAssessment.title}</strong> on{" "}
                      {new Date(nextAssessment.dueDate).toLocaleDateString(
                        "en-NZ",
                        { day: "numeric", month: "short" }
                      )}
                      . Let&apos;s build a short calm plan to help you feel
                      ready.
                    </p>
                  ) : (
                    <p className="text-sm text-[#111111]/90 leading-relaxed">
                      No upcoming assessments added yet. Upload a class sheet
                      when you have a test coming up.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM ACTION STRIP (Matches 09-progress.png) */}
          <div className="pt-6 border-t border-[#111111]/20 grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm font-medium">
            <Link
              href="/subjects"
              className="inline-flex items-center gap-2.5 py-2 hover:opacity-70"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              Review past learning
            </Link>
            <Link
              href={retrievalHref}
              className="inline-flex items-center gap-2.5 py-2 font-bold hover:opacity-70"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              Check what I remember
            </Link>
            <Link
              href="/study"
              className="inline-flex items-center gap-2.5 py-2 hover:opacity-70"
            >
              <Pencil className="w-4 h-4 shrink-0" />
              Practise next
            </Link>
            <Link
              href="/assessments"
              className="inline-flex items-center gap-2.5 py-2 hover:opacity-70"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              My learning plan
            </Link>
          </div>

          {/* HONEST EVIDENCE BREAKDOWN BY CATEGORY */}
          <div className="pt-8 border-t border-[#111111]/20 space-y-6">
            <div>
              <h2 className="font-editorial text-3xl text-[#111111]">
                Evidence behind your progress
              </h2>
              <p className="text-xs sm:text-sm text-[#4A4A46] mt-1">
                We separate assisted answers from independent work, and track
                whether ideas stick when revisited later.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {(
                [
                  {
                    key: "retained",
                    label: "Retained over time",
                    bg: "#FBE34D",
                  },
                  {
                    key: "independent",
                    label: "Recent independent",
                    bg: "#079CF5",
                  },
                  {
                    key: "assisted",
                    label: "Recent assisted",
                    bg: "#F5B9D3",
                  },
                  {
                    key: "practising",
                    label: "Needs more practice",
                    bg: "#40C9C6",
                  },
                  {
                    key: "insufficient",
                    label: "Not enough evidence yet",
                    bg: "#EFEAE0",
                  },
                ] as const
              ).map((col) => {
                const items = buckets[col.key];
                return (
                  <div
                    key={col.key}
                    className="bg-[#FFFDF8] border border-[#111111]/20 flex flex-col"
                  >
                    <div
                      className="px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-[#111111]"
                      style={{ backgroundColor: col.bg }}
                    >
                      <span>{col.label}</span>
                      <span>{items.length}</span>
                    </div>
                    <div className="p-3.5 space-y-2 text-xs flex-1">
                      {items.length === 0 ? (
                        <p className="text-[#4A4A46]">None right now.</p>
                      ) : (
                        items.map((item) => (
                          <div
                            key={item.id}
                            className="pb-2 border-b border-[#111111]/10 last:border-b-0"
                          >
                            <p className="text-[10px] uppercase tracking-wider text-[#4A4A46]">
                              {item.subject}
                            </p>
                            <p className="font-semibold text-[#111111]">
                              {item.title}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM BACK BAR */}
      <div className="w-full bg-[#111111] text-[#F8F5ED] border-b border-[#F8F5ED]/15">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-3.5 text-xs sm:text-sm font-medium">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 hover:text-[#FBE34D] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
