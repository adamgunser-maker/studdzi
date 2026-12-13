import Link from "next/link";
import { Role } from "@prisma/client";
import { Lock } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { FounderDemoWorkspace } from "@/components/FounderDemoWorkspace";

export const dynamic = "force-dynamic";

export default async function FounderDemoPage() {
  const session = await getServerSession();

  if (!session) {
    return (
      <AppShell session={null}>
        <UnauthenticatedGate screenName="Founder Design Review & Demonstration" />
      </AppShell>
    );
  }

  if (session.role !== Role.ADMIN) {
    return (
      <AppShell session={session}>
        <div className="max-w-xl mx-auto px-4 py-20 text-center">
          <div className="bg-[#FFFDF8] border-2 border-[#171717] p-8 space-y-4">
            <div className="w-12 h-12 bg-[#FF382C] border-2 border-[#171717] text-[#F5F1E8] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-editorial text-3xl text-[#171717]">
              Administrator Access Required
            </h1>
            <p className="text-sm text-[#4A4A46] leading-relaxed">
              The Founder Demonstration &amp; Design Review workspace is
              restricted server-side to{" "}
              <span className="font-mono">ADMIN</span> sessions. Your current{" "}
              <span className="font-mono">{session.role}</span> session cannot
              access this route.
            </p>
            <Link
              href="/auth"
              className="inline-flex items-center px-5 py-2.5 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-sm font-graphic font-bold hover:bg-[#079CF5] hover:text-[#171717]"
            >
              Sign In as Admin Persona
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell session={session}>
      <FounderDemoWorkspace />
    </AppShell>
  );
}
