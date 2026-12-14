"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import type { AuthSession } from "@/lib/auth/types";
import { StuddziWordmark } from "@/components/brand/StuddziWordmark";

interface AppShellProps {
  session: AuthSession | null;
  children: React.ReactNode;
  /** Header colour defaults to authoritative Electric Blue (#079CF5) */
  headerBg?: string;
  /** Minimal marketing header with uncluttered navigation */
  minimalNav?: boolean;
}

const STUDENT_NAV_ITEMS = [
  { href: "/dashboard", label: "Home" },
  { href: "/study", label: "Tutor" },
  { href: "/subjects", label: "My study" },
  { href: "/resources", label: "Upload" },
  { href: "/progress", label: "Progress" },
];

export function AppShell({
  session,
  children,
  headerBg = "#079CF5",
  minimalNav = false,
}: AppShellProps) {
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

  const navItems = minimalNav
    ? []
    : session?.role === "GUARDIAN" || session?.role === "ADMIN"
    ? [...STUDENT_NAV_ITEMS, { href: "/guardian", label: "Guardian" }]
    : STUDENT_NAV_ITEMS;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5ED] text-[#111111]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#FBE34D] focus:text-[#111111] focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Concise Private Sandbox Notice & Quiet Accessibility Controls */}
      <div className="bg-[#111111] text-[#F8F5ED] text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>Private development sandbox · Fictional demo data only</span>
          <div className="flex items-center gap-4 text-[11px]">
            <button
              type="button"
              onClick={cycleTextScale}
              aria-label={`Adjust text size, currently ${textScale}`}
              className="hover:text-[#FBE34D] transition-colors cursor-pointer"
            >
              A+ {textScale}
            </button>
            <button
              type="button"
              onClick={toggleReducedMotion}
              aria-pressed={reducedMotion}
              className="hover:text-[#FBE34D] transition-colors cursor-pointer"
            >
              Motion: {reducedMotion ? "Reduced" : "Standard"}
            </button>
          </div>
        </div>
      </div>

      {/* Authoritative Electric Blue Editorial Header */}
      <header
        className="sticky top-0 z-30 transition-colors"
        style={{ backgroundColor: headerBg }}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 h-[72px] flex items-center justify-between gap-4">
          <Link
            href={session ? "/dashboard" : "/"}
            className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
          >
            <StuddziWordmark variant="02A" size="md" inkColor="#111111" />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {navItems.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" &&
                  pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm font-semibold transition-opacity ${
                    active
                      ? "text-[#111111] underline underline-offset-8 decoration-2"
                      : "text-[#111111]/80 hover:text-[#111111]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {session?.role === "ADMIN" && (
              <Link
                href="/founder-demo"
                className={`text-xs font-semibold px-3 py-1.5 transition-colors ${
                  pathname === "/founder-demo"
                    ? "bg-[#111111] text-[#F8F5ED]"
                    : "bg-[#111111]/10 text-[#111111] hover:bg-[#111111] hover:text-[#F8F5ED]"
                }`}
              >
                Founder review
              </Link>
            )}

            {session ? (
              <div className="flex items-center gap-4 pl-2">
                <Link
                  href="/privacy"
                  className="text-sm font-medium text-[#111111]/85 hover:text-[#111111]"
                >
                  My space
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#111111] text-[#F8F5ED] text-xs font-semibold hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#111111] hover:opacity-75 transition-opacity"
              >
                Sign in
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            )}
          </nav>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden px-2 py-2 text-[#111111] text-sm font-semibold min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-1.5"
          >
            {mobileOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <>
                <span>Menu</span>
                <Menu className="w-5 h-5" />
              </>
            )}
          </button>
        </div>

        {/* Clean Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden bg-[#111111] text-[#F8F5ED] px-6 py-6 space-y-4">
            <div className="flex flex-col gap-3">
              {(navItems.length > 0
                ? [...navItems, { href: "/privacy", label: "My space & privacy" }]
                : [{ href: "/auth", label: "Sign in" }]
              ).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-lg font-semibold py-1"
                >
                  {item.label}
                </Link>
              ))}
              {session?.role === "ADMIN" && (
                <Link
                  href="/founder-demo"
                  onClick={() => setMobileOpen(false)}
                  className="text-lg font-bold text-[#FBE34D] py-1"
                >
                  Founder review
                </Link>
              )}
              {session && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-left text-base font-semibold text-[#F5B9D3] pt-2"
                >
                  Sign out
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="bg-[#111111] text-[#F8F5ED]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F8F5ED]/80">
          <div className="flex flex-wrap items-center gap-5">
            <StuddziWordmark variant="02A" size="sm" inkColor="#F8F5ED" />
            {session ? (
              <div className="flex flex-wrap gap-5 font-medium">
                <Link href="/dashboard" className="hover:text-[#FBE34D]">
                  Home
                </Link>
                <Link href="/study" className="hover:text-[#FBE34D]">
                  Tutor
                </Link>
                <Link href="/subjects" className="hover:text-[#FBE34D]">
                  Study
                </Link>
                <Link href="/progress" className="hover:text-[#FBE34D]">
                  Progress
                </Link>
              </div>
            ) : (
              <span>Personal AI tutor · Private development sandbox</span>
            )}
          </div>
          <div className="flex flex-wrap gap-5">
            <Link href="/privacy" className="hover:text-[#F8F5ED] transition-colors">
              Privacy &amp; safety
            </Link>
            <span>Not a live student service</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function UnauthenticatedGate({ screenName }: { screenName: string }) {
  return (
    <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-5">
      <div className="w-12 h-12 bg-[#FBE34D] text-[#111111] flex items-center justify-center mx-auto">
        <ShieldCheck className="w-6 h-6" />
      </div>
      <h1 className="font-editorial text-4xl text-[#111111]">
        Sign in to open {screenName}
      </h1>
      <p className="text-sm text-[#4A4A46] leading-relaxed">
        Student and guardian records are kept private per account. Sign in with
        a synthetic demo account to continue.
      </p>
      <Link
        href="/auth"
        className="inline-flex items-center justify-center px-6 py-3 bg-[#111111] text-[#F8F5ED] text-sm font-semibold hover:opacity-85 transition-opacity"
      >
        Go to demo sign in
      </Link>
    </div>
  );
}
