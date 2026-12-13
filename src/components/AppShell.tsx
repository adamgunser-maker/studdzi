"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarCheck,
  Eye,
  FileUp,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  MessageSquareText,
  Palette,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import type { AuthSession } from "@/lib/auth/types";
import { StuddziWordmark } from "@/components/brand/StuddziWordmark";

interface AppShellProps {
  session: AuthSession | null;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/study", label: "Tutor", icon: MessageSquareText },
  { href: "/subjects", label: "Subjects", icon: BookOpen },
  { href: "/resources", label: "Upload", icon: FileUp },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/assessments", label: "Assessments", icon: CalendarCheck },
  { href: "/guardian", label: "Guardian", icon: Users },
  { href: "/privacy", label: "Privacy", icon: ShieldCheck },
];

export function AppShell({ session, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [textScale, setTextScale] = useState<"normal" | "large" | "xlarge">("normal");
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const savedScale = localStorage.getItem("studdzi-text-scale") as
      | "normal"
      | "large"
      | "xlarge"
      | null;
    const savedMotion = localStorage.getItem("studdzi-reduced-motion") === "true";
    if (savedScale) {
      setTextScale(savedScale);
      document.documentElement.dataset.textScale = savedScale;
    }
    if (savedMotion) {
      setReducedMotion(true);
      document.documentElement.dataset.reducedMotion = "true";
    }
  }, []);

  function cycleTextScale() {
    const next =
      textScale === "normal" ? "large" : textScale === "large" ? "xlarge" : "normal";
    setTextScale(next);
    document.documentElement.dataset.textScale = next;
    localStorage.setItem("studdzi-text-scale", next);
  }

  function toggleReducedMotion() {
    const next = !reducedMotion;
    setReducedMotion(next);
    document.documentElement.dataset.reducedMotion = String(next);
    localStorage.setItem("studdzi-reduced-motion", String(next));
  }

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/auth");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F1E8] text-[#171717]">
      {/* Skip Link for Keyboard & Screen Reader Navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#FBE34D] focus:text-[#171717] focus:border-2 focus:border-[#171717] focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Synthetic Sandbox & Accessibility Strip */}
      <div className="bg-[#171717] text-[#F5F1E8] text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono tracking-wide">
            studdzi · Phase 6B Synthetic Sandbox · No Real Student Data
          </span>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={cycleTextScale}
              aria-label={`Adjust text size, currently ${textScale}`}
              className="px-2 py-0.5 border border-[#F5F1E8]/35 text-[11px] font-mono hover:bg-[#FBE34D] hover:text-[#171717] transition-colors cursor-pointer"
            >
              A+ Text: {textScale}
            </button>
            <button
              type="button"
              onClick={toggleReducedMotion}
              aria-pressed={reducedMotion}
              className="px-2 py-0.5 border border-[#F5F1E8]/35 text-[11px] font-mono hover:bg-[#FBE34D] hover:text-[#171717] transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <Eye className="w-3 h-3" />
              Motion: {reducedMotion ? "Reduced" : "Standard"}
            </button>
            <span className="text-[#C4D98B] hidden md:inline font-mono">
              Live AI off · Research off
            </span>
          </div>
        </div>
      </div>

      {/* Primary Editorial Header */}
      <header className="sticky top-0 z-30 bg-[#F5F1E8] border-b-2 border-[#171717]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#079CF5]"
            >
              <StuddziWordmark variant="editorial-lowercase" size="md" />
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
                    className={`px-3 py-1.5 text-sm font-graphic font-medium transition-colors border-2 ${
                      active
                        ? "bg-[#FBE34D] text-[#171717] border-[#171717]"
                        : "border-transparent text-[#171717]/80 hover:text-[#171717] hover:border-[#171717]/30"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              {session?.role === "ADMIN" && (
                <Link
                  href="/founder-demo"
                  className={`px-3 py-1.5 text-sm font-graphic font-semibold transition-colors border-2 inline-flex items-center gap-1.5 ${
                    pathname === "/founder-demo"
                      ? "bg-[#079CF5] text-[#171717] border-[#171717]"
                      : "bg-[#FFFDF8] text-[#171717] border-[#171717] hover:bg-[#F5B9D3]"
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  Founder Review
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {session ? (
              <div className="hidden sm:flex items-center gap-3">
                <Link
                  href="/onboarding"
                  className="text-xs font-graphic font-semibold text-[#171717] hover:underline flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Onboarding
                </Link>
                <div className="text-right">
                  <div className="text-xs font-semibold text-[#171717] leading-tight">
                    {session.displayName
                      .replace(" (Synthetic Student)", "")
                      .replace(" (Synthetic Guardian)", "")
                      .replace(" (Synthetic University Student)", "")}
                  </div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#4A4A46]">
                    {session.role}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-[#171717] bg-[#FFFDF8] text-xs font-graphic font-semibold text-[#171717] hover:bg-[#FBE34D] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                className="inline-flex items-center px-4 py-2 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-sm font-graphic font-semibold hover:bg-[#079CF5] hover:text-[#171717] transition-colors"
              >
                Sandbox Sign In
              </Link>
            )}

            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 border-2 border-[#171717] bg-[#FFFDF8] text-[#171717] min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t-2 border-[#171717] bg-[#FFFDF8] px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2.5 border-2 text-sm font-graphic font-semibold min-h-[44px] ${
                      active
                        ? "bg-[#FBE34D] text-[#171717] border-[#171717]"
                        : "text-[#171717] bg-[#F5F1E8] border-[#171717]/25"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
              {session?.role === "ADMIN" && (
                <Link
                  href="/founder-demo"
                  onClick={() => setMobileOpen(false)}
                  className="col-span-2 flex items-center justify-center gap-2 px-3 py-2.5 border-2 border-[#171717] bg-[#079CF5] text-[#171717] text-sm font-graphic font-bold min-h-[44px]"
                >
                  <Palette className="w-4 h-4" />
                  Founder Design Review & Demo
                </Link>
              )}
            </div>
            <div className="pt-2 border-t border-[#DDD6C7] flex items-center justify-between">
              <Link
                href="/onboarding"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-graphic font-semibold text-[#171717]"
              >
                Synthetic Onboarding
              </Link>
              {session ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-sm font-semibold text-[#FF382C]"
                >
                  Sign out ({session.role})
                </button>
              ) : (
                <Link
                  href="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-semibold text-[#171717]"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t-2 border-[#171717] bg-[#FFFDF8] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4A4A46]">
          <div className="flex items-center gap-3">
            <StuddziWordmark variant="editorial-lowercase" size="sm" />
            <span>
              — Different brains. Different ways. (Provisional Phase 6B Brand)
            </span>
          </div>
          <div className="flex flex-wrap gap-3 font-mono text-[11px]">
            <span>Three-Vault Privacy</span>
            <span>·</span>
            <span>Research Opt-In Off</span>
            <span>·</span>
            <span>Synthetic Sandbox Only</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function UnauthenticatedGate({ screenName }: { screenName: string }) {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="bg-[#FFFDF8] border-2 border-[#171717] p-8 sm:p-10">
        <div className="w-12 h-12 bg-[#FBE34D] border-2 border-[#171717] text-[#171717] flex items-center justify-center mx-auto mb-5">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="font-editorial text-3xl text-[#171717] mb-2">
          Sign in to access {screenName}
        </h1>
        <p className="text-sm text-[#4A4A46] leading-relaxed mb-6">
          Studdzi enforces server-side role and cross-account permissions before
          loading any Vault 1 student record. Sign in with one of the seeded
          synthetic demonstration accounts to explore this workspace.
        </p>
        <Link
          href="/auth"
          className="inline-flex items-center justify-center px-5 py-2.5 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-sm font-graphic font-semibold hover:bg-[#079CF5] hover:text-[#171717] transition-colors"
        >
          Go to Synthetic Sandbox Sign-In
        </Link>
      </div>
    </div>
  );
}
