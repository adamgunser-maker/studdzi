import { Camera, CheckCircle2, ShieldCheck } from "lucide-react";
import { resolveActiveStudentContext } from "@/lib/ui/active-context";
import { getStudentDashboardData } from "@/modules/student-intelligence";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { ClassroomWorkspaceClient } from "@/components/ClassroomWorkspaceClient";

export default async function ResourcesPage() {
  const { session, studentProfileId } = await resolveActiveStudentContext();

  if (!session || !studentProfileId) {
    return (
      <AppShell session={session}>
        <UnauthenticatedGate screenName="Schoolwork Upload & Study Plan" />
      </AppShell>
    );
  }

  const profile = await getStudentDashboardData(session, studentProfileId);

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="border-b-2 border-[#171717] pb-6 space-y-2">
          <p className="text-xs font-mono uppercase tracking-wider text-[#4A4A46]">
            Quarantine-First Private Upload · Fictional Demo Materials Only
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#171717]">
            Schoolwork Upload &amp; Study Plan
          </h1>
          <p className="text-sm text-[#4A4A46] max-w-2xl">
            Add photos of class worksheets or multi-page PDF revision booklets,
            order your pages, check anything Studdzi wasn&apos;t sure about, and
            build a calm study plan around your assessment date.
          </p>
        </div>

        {/* Kid-Friendly 4-Step Camera Capture Guide */}
        <section
          aria-label="Camera capture guide for schoolwork photos"
          className="border-2 border-[#171717] bg-[#FBE34D] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-graphic font-bold text-base text-[#171717] flex items-center gap-2">
              <Camera className="w-5 h-5" />
              Quick Photo Guide (Easy 4-Step Check)
            </h2>
            <span className="text-[11px] font-mono px-2.5 py-1 bg-[#171717] text-[#F5F1E8] inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Every file scanned &amp; checked before reading
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-[#171717]">
            {[
              "1. Lay the page flat on a table in bright light (no big hand shadows).",
              "2. Fit all four corners of the page inside the camera frame.",
              "3. Keep teacher instructions and test dates visible so we follow them.",
              "4. If any number or word looks blurry, we will ask you — we never guess.",
            ].map((tip) => (
              <div
                key={tip}
                className="p-3 border-2 border-[#171717] bg-[#FFFDF8] flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#171717]" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </section>

        <ClassroomWorkspaceClient
          studentProfileId={profile.id}
          subjects={profile.subjects.map((s) => ({
            id: s.id,
            name: s.name,
            code: s.code,
          }))}
        />
      </div>
    </AppShell>
  );
}
