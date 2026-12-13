import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";

type ProgressStageKey =
  | "introduced"
  | "practising"
  | "assisted"
  | "independent"
  | "retained"
  | "review";

interface ProgressStageMeta {
  key: ProgressStageKey;
  label: string;
  colour: string;
  description: string;
}

const PROGRESS_STAGES: readonly ProgressStageMeta[] = [
  {
    key: "introduced",
    label: "Topics introduced",
    colour: "#F5F1E8",
    description: "You have started exploring the idea.",
  },
  {
    key: "practising",
    label: "Being practised",
    colour: "#F5B9D3",
    description: "Building familiarity step by step.",
  },
  {
    key: "assisted",
    label: "Understood with assistance",
    colour: "#FBE34D",
    description: "Makes sense with a hint or visual guide.",
  },
  {
    key: "independent",
    label: "Independently demonstrated",
    colour: "#079CF5",
    description: "Solved or explained on your own.",
  },
  {
    key: "retained",
    label: "Retained over time",
    colour: "#C4D98B",
    description: "Still solid when revisited later.",
  },
  {
    key: "review",
    label: "Ready for another review",
    colour: "#43C8C6",
    description: "Worth a quick calm refresher soon.",
  },
];

function classifyProgressStage(
  masteryLevel: number,
  evidenceCount: number,
  confidenceInterval: number
): ProgressStageKey {
  if (evidenceCount === 0) return "introduced";
  if (confidenceInterval >= 0.28 && masteryLevel >= 0.5) return "review";
  if (masteryLevel >= 0.85 && evidenceCount >= 3) return "retained";
  if (masteryLevel >= 0.72) return "independent";
  if (masteryLevel >= 0.45) return "assisted";
  return "practising";
}

export default async function ProgressPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Learning Progress" />
      </AppShell>
    );
  }

  const profile = await getStudentDashboardData(session, studentProfileId);

  const grouped: Record<
    ProgressStageKey,
    Array<{ id: string; subject: string; title: string; focus?: string }>
  > = {
    introduced: [],
    practising: [],
    assisted: [],
    independent: [],
    retained: [],
    review: [],
  };

  for (const m of profile.masteryEstimates) {
    const stage = classifyProgressStage(
      m.masteryLevel,
      m.evidenceCount,
      m.confidenceInterval
    );
    const notes = Array.isArray(m.misconceptionNotes)
      ? (m.misconceptionNotes as string[])
      : [];
    grouped[stage].push({
      id: m.id,
      subject: m.subject.name,
      title: m.objective.title,
      focus: notes[0],
    });
  }

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b-2 border-[#171717] pb-6">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#4A4A46]">
              Individual Learning Journey · Zero Peer Rankings
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl text-[#171717] mt-1">
              Your Learning Progress
            </h1>
            <p className="text-sm text-[#4A4A46] mt-2 max-w-2xl">
              See what you&apos;ve explored, what you can do with a hint, what
              you&apos;ve shown on your own, and what&apos;s worth a quick
              refresher. These are helpful working estimates — not grades or
              comparisons with anyone else.
            </p>
          </div>
          <Link
            href="/study"
            className="inline-flex items-center gap-2 px-5 py-3 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-xs font-graphic font-bold hover:bg-[#079CF5] hover:text-[#171717] self-start md:self-auto"
          >
            Jump Into Next Topic
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Six-Stage Editorial Progress Grid */}
        <section
          aria-label="Six learning progression stages"
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {PROGRESS_STAGES.map((stage) => {
            const items = grouped[stage.key];
            return (
              <div
                key={stage.key}
                className="border-2 border-[#171717] bg-[#FFFDF8] flex flex-col"
              >
                <div
                  className="px-4 py-3 border-b-2 border-[#171717] flex items-center justify-between"
                  style={{ backgroundColor: stage.colour }}
                >
                  <h2 className="font-graphic font-bold text-sm text-[#171717]">
                    {stage.label}
                  </h2>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 bg-[#171717] text-[#F5F1E8]">
                    {items.length}
                  </span>
                </div>
                <div className="p-4 space-y-3 flex-1">
                  <p className="text-xs text-[#4A4A46]">{stage.description}</p>
                  {items.length === 0 ? (
                    <p className="text-xs italic text-[#4A4A46]/80">
                      Nothing in this stage right now.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {items.map((item) => (
                        <li
                          key={item.id}
                          className="p-2.5 border border-[#171717]/25 bg-[#F5F1E8] text-xs"
                        >
                          <p className="font-mono text-[10px] uppercase text-[#4A4A46]">
                            {item.subject}
                          </p>
                          <p className="font-graphic font-bold text-[#171717]">
                            {item.title}
                          </p>
                          {item.focus && (
                            <p className="text-[11px] text-[#4A4A46] mt-0.5">
                              Next angle: {item.focus}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Recent Practice Moments */}
        <section className="border-2 border-[#171717] bg-[#FFFDF8] p-6 space-y-4">
          <h2 className="font-editorial text-2xl text-[#171717] flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Recent Practice Moments
          </h2>
          {profile.learningOutcomes.length === 0 ? (
            <p className="text-xs text-[#4A4A46]">
              Complete a short study session to see your recent practice notes
              here.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {profile.learningOutcomes.map((o) => (
                <div
                  key={o.id}
                  className="p-4 border border-[#171717] bg-[#F5F1E8] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-graphic font-bold text-[#171717]">
                      {o.subject.name}
                    </span>
                    <span className="text-[11px] font-mono text-[#4A4A46]">
                      {o.confidenceBand}
                    </span>
                  </div>
                  <p className="text-sm text-[#171717]">
                    {o.objective?.title ?? "General curriculum practice"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
