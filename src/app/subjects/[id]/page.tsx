import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  ClipboardList,
  FileText,
  MessageSquareText,
  ShieldAlert,
} from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getSubjectWorkspace } from "@/modules/classroom-intelligence";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";

export default async function SubjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { session, studentProfileId } = await resolveActiveStudentContext();
  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Subject Dashboard" />
      </AppShell>
    );
  }

  const { id } = await params;
  let subject;
  try {
    subject = await getSubjectWorkspace(session, studentProfileId, id);
  } catch {
    notFound();
  }

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Link
              href="/subjects"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E4D45] hover:underline mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Subjects
            </Link>
            <p className="text-xs font-mono text-[#575B58]">
              {subject.code} · {subject.curriculumFramework} ·{" "}
              {subject.educationalStage}
            </p>
            <h1 className="font-serif text-3xl font-medium text-[#181A19] mt-1">
              {subject.name}
            </h1>
          </div>
          <Link
            href={`/study?subjectId=${subject.id}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35] transition-colors"
          >
            <MessageSquareText className="w-4 h-4" />
            Start Guided Study Session
          </Link>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Curriculum Objectives */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-serif text-xl font-medium text-[#181A19] flex items-center gap-2">
              <BookMarked className="w-5 h-5 text-[#1E4D45]" />
              Curriculum Objectives & Approved Methods
            </h2>
            {subject.objectives.map((obj) => {
              const mastery = obj.masteryEstimates[0];
              const approved = Array.isArray(obj.approvedMethods)
                ? (obj.approvedMethods as string[])
                : [];
              const prohibited = Array.isArray(obj.prohibitedShortcuts)
                ? (obj.prohibitedShortcuts as string[])
                : [];
              return (
                <div
                  key={obj.id}
                  className="bg-white border border-[#E7E2D8] rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-mono text-[#1E4D45]">
                        {obj.code} · {obj.strand}
                      </span>
                      <h3 className="font-serif text-lg font-medium text-[#181A19]">
                        {obj.title}
                      </h3>
                    </div>
                    {mastery && (
                      <span className="px-2.5 py-1 rounded-lg bg-[#EAF2EF] text-[#1E4D45] text-xs font-mono font-semibold shrink-0">
                        {Math.round(mastery.masteryLevel * 100)}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#575B58] leading-relaxed">
                    {obj.description}
                  </p>

                  {approved.length > 0 && (
                    <div className="pt-2 border-t border-[#E7E2D8]">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E4D45] mb-1">
                        Approved Methods
                      </p>
                      <ul className="space-y-1">
                        {approved.map((m) => (
                          <li
                            key={m}
                            className="text-xs text-[#181A19] flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#1E4D45] shrink-0" />
                            {m}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {prohibited.length > 0 && (
                    <div className="pt-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A5A20] mb-1">
                        Prohibited Shortcuts
                      </p>
                      <ul className="space-y-1">
                        {prohibited.map((p) => (
                          <li
                            key={p}
                            className="text-xs text-[#6E4719] flex items-center gap-1.5"
                          >
                            <ShieldAlert className="w-3.5 h-3.5 text-[#B87A3D] shrink-0" />
                            {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Teacher Instructions & Private Resources */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5 space-y-4">
              <h2 className="font-serif text-lg font-medium text-[#181A19] flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-[#B87A3D]" />
                Teacher Instructions
              </h2>
              {subject.teacherInstructions.length === 0 ? (
                <p className="text-xs text-[#575B58]">
                  No teacher instructions recorded for this subject yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {subject.teacherInstructions.map((ti) => (
                    <div
                      key={ti.id}
                      className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] space-y-1.5"
                    >
                      <p className="text-sm font-medium text-[#181A19]">
                        {ti.title}
                      </p>
                      <p className="text-xs text-[#575B58] leading-relaxed">
                        {ti.instructionText}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-medium text-[#181A19] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#1E4D45]" />
                  Private Resources
                </h2>
                <Link
                  href="/resources"
                  className="text-xs font-medium text-[#1E4D45] hover:underline"
                >
                  Upload
                </Link>
              </div>
              {subject.resources.length === 0 ? (
                <p className="text-xs text-[#575B58]">
                  No private resources uploaded for this subject.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {subject.resources.map((res) => (
                    <div
                      key={res.id}
                      className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8]"
                    >
                      <p className="text-xs font-medium text-[#181A19]">
                        {res.title}
                      </p>
                      <p className="text-[11px] font-mono text-[#575B58] mt-0.5">
                        {res.resourceType} · {res.trustLevel}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
