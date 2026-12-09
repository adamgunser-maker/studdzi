"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarCheck,
  FileUp,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import type { AuthSession } from "@/lib/auth/types";

interface AppShellProps {
  session: AuthSession | null;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/subjects", label: "Subjects", icon: BookOpen },
  { href: "/assessments", label: "Assessments", icon: CalendarCheck },
  { href: "/study", label: "Study", icon: MessageSquareText },
  { href: "/resources", label: "Resources", icon: FileUp },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/guardian", label: "Guardian", icon: Users },
  { href: "/privacy", label: "Privacy", icon: ShieldCheck },
];

export function AppShell({ session, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/auth");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#181A19]">
      {/* Phase 1 Synthetic Sandbox Notice */}
      <div className="bg-[#1E4D45] text-[#F5F2EC] text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium tracking-wide">
            Studdzi · Phase 1 Technical Foundation · Synthetic Data Only
          </span>
          <span className="text-[#CDE0DA] hidden sm:inline">
            Live AI disabled · Collective research disabled · Real child registration disabled
          </span>
        </div>
      </div>

      {/* Primary Header */}
      <header className="sticky top-0 z-30 bg-[#FAF8F4]/95 backdrop-blur border-b border-[#E7E2D8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <span className="w-8 h-8 rounded-lg bg-[#1E4D45] text-[#FAF8F4] flex items-center justify-center font-serif text-lg font-semibold shadow-sm">
                S
              </span>
              <span className="font-serif text-xl font-semibold tracking-tight text-[#181A19]">
                Studdzi
              </span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-1"
            >
              {NAV_ITEMS.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#EAF2EF] text-[#1E4D45]"
                        : "text-[#575B58] hover:text-[#181A19] hover:bg-[#F3EFE7]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {session ? (
              <div className="hidden sm:flex items-center gap-3">
                <Link
                  href="/onboarding"
                  className="text-xs font-medium text-[#1E4D45] hover:underline flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Onboarding
                </Link>
                <div className="text-right">
                  <div className="text-xs font-semibold text-[#181A19] leading-tight">
                    {session.displayName.replace(" (Synthetic Student)", "").replace(" (Synthetic Guardian)", "").replace(" (Synthetic University Student)", "")}
                  </div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#575B58]">
                    {session.role}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E7E2D8] bg-white text-xs font-medium text-[#181A19] hover:bg-[#F3EFE7] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                className="inline-flex items-center px-4 py-2 rounded-lg bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35] transition-colors"
              >
                Sandbox Sign In
              </Link>
            )}

            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-lg border border-[#E7E2D8] bg-white text-[#181A19]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#E7E2D8] bg-white px-4 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? "bg-[#EAF2EF] text-[#1E4D45]"
                        : "text-[#575B58] bg-[#FAF8F4]"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <div className="pt-2 border-t border-[#E7E2D8] flex items-center justify-between">
              <Link
                href="/onboarding"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-[#1E4D45]"
              >
                Synthetic Onboarding
              </Link>
              {session ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-sm font-medium text-[#575B58]"
                >
                  Sign out ({session.role})
                </button>
              ) : (
                <Link
                  href="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-semibold text-[#1E4D45]"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#E7E2D8] bg-[#F3EFE7]/60 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#575B58]">
          <div>
            <span className="font-serif text-sm font-semibold text-[#181A19]">
              Studdzi
            </span>{" "}
            — Curriculum-bounded, child-safe adaptive education architecture.
          </div>
          <div className="flex flex-wrap gap-4">
            <span>Three-Vault Privacy Foundation</span>
            <span>·</span>
            <span>Research Opt-In Disabled by Default</span>
            <span>·</span>
            <span>Phase 1 Technical Foundation</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function UnauthenticatedGate({ screenName }: { screenName: string }) {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="bg-white border border-[#E7E2D8] rounded-2xl p-8 sm:p-10 shadow-sm">
        <div className="w-12 h-12 rounded-xl bg-[#EAF2EF] text-[#1E4D45] flex items-center justify-center mx-auto mb-5">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="font-serif text-2xl font-semibold text-[#181A19] mb-2">
          Sign in to access {screenName}
        </h1>
        <p className="text-sm text-[#575B58] leading-relaxed mb-6">
          Studdzi enforces server-side role and cross-account permissions before
          loading any Vault 1 student record. Sign in with one of the seeded
          synthetic demonstration accounts to explore this workspace.
        </p>
        <Link
          href="/auth"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35] transition-colors"
        >
          Go to Synthetic Sandbox Sign-In
        </Link>
      </div>
    </div>
  );
}
