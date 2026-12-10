import { getServerSession } from "@/lib/auth/session";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { Phase4bDemoExperience } from "@/components/Phase4bDemoExperience";

export default async function DemoPage() {
  const session = await getServerSession();

  if (!session) {
    return (
      <AppShell session={null}>
        <UnauthenticatedGate screenName="Student Experience Demonstration" />
      </AppShell>
    );
  }

  return (
    <AppShell session={session}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45]">
            Synthetic Walkthrough · Zero Real Student Data · Live AI Disabled
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#181A19] mt-1">
            Studdzi Student Experience Demonstration
          </h1>
          <p className="text-sm text-[#575B58] mt-1">
            Walk through how Studdzi guides fictional Year 7 student Tama Kauri
            from uploading a revision booklet to adapting his study plan and
            sharing calm, honest progress with a guardian.
          </p>
        </div>

        <Phase4bDemoExperience />
      </div>
    </AppShell>
  );
}
