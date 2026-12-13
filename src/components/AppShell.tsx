"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, ShieldCheck, X } from "lucide-react";
import type { AuthSession } from "@/lib/auth/types";
import { StuddziWordmark } from "@/components/brand/StuddziWordmark";

interface AppShellProps {
  session: AuthSession | null;
  children: React.ReactNode;
  /** Allows poster pages (/ and /dashboard) to blend the header seamlessly into Electric Blue */
  headerBg?: string;
  /** Minimal marketing header with uncluttered navigation */
  minimalNav?: boolean;
}

const STUDENT_NAV_ITEMS = [
  { href: "/dashboard", label: "Home" },
  { href: "/study", label: "Tutor" },
  { href: "/resources", label: "Upload" },
  { href: "/progress", label: "Progress" },
  { href: "/privacy", label: "Privacy" },
];

export function AppShell({
  session,
  children,
  headerBg = "#F5F1E8",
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
    <div className="min-h-screen flex flex-col bg-[#F5F1E8] text-[#171717]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#FBE34D] focus:text-[#171717] focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Concise Sandbox Notice & Quiet Accessibility Controls */}
      <div className="bg-[#171717] text-[#F5F1E8] text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>Demo sandbox · No real student data</span>
          <div className="flex items-center gap-3 text-[11px]">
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

      {/* Clean Minimal Editorial Header */}
      <header
        className="sticky top-0 z-30 transition-colors"
        style={{ backgroundColor: headerBg }}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 h-20 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]"
          >
            <StuddziWordmark variant="working-bold-sans" size="md" inkColor="#171717" />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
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
                  className={`text-sm font-graphic font-semibold transition-opacity ${
                    active
                      ? "text-[#171717] underline underline-offset-8 decoration-2"
                      : "text-[#171717]/75 hover:text-[#171717]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {session?.role === "ADMIN" && (
              <Link
                href="/founder-demo"
                className={`text-sm font-graphic font-bold px-3.5 py-1.5 rounded-full transition-colors ${
                  pathname === "/founder-demo"
                    ? "bg-[#171717] text-[#F5F1E8]"
                    : "bg-[#171717]/10 text-[#171717] hover:bg-[#171717] hover:text-[#F5F1E8]"
                }`}
              >
                Founder Review
              </Link>
            )}

            {session ? (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#171717] text-[#F5F1E8] text-xs font-graphic font-semibold hover:opacity-85 transition-opacity cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            ) : (
              <Link
                href="/auth"
                className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#171717] text-[#F5F1E8] text-sm font-graphic font-semibold hover:opacity-85 transition-opacity"
              >
                Sign in
              </Link>
            )}
          </nav>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#171717] min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Clean Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden bg-[#171717] text-[#F5F1E8] px-6 py-6 space-y-4">
            <div className="flex flex-col gap-3">
              {(navItems.length > 0 ? navItems : [{ href: "/auth", label: "Sign in" }]).map(
                (item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="text-lg font-graphic font-semibold py-1"
                  >
                    {item.label}
                  </Link>
                )
              )}
              {session?.role === "ADMIN" && (
                <Link
                  href="/founder-demo"
                  onClick={() => setMobileOpen(false)}
                  className="text-lg font-graphic font-bold text-[#FBE34D] py-1"
                >
                  Founder Review
                </Link>
              )}
              {session && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-left text-base font-graphic font-semibold text-[#F5B9D3] pt-2"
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

      <footer className="bg-[#171717] text-[#F5F1E8]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F5F1E8]/75">
          <div className="flex items-center gap-3">
            <StuddziWordmark variant="working-bold-sans" size="sm" inkColor="#F5F1E8" />
            <span>Personal AI tutor · Demo sandbox</span>
          </div>
          <div className="flex flex-wrap gap-5">
            <Link href="/privacy" className="hover:text-[#F5F1E8] transition-colors">
              Privacy &amp; Safety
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
      <div className="w-12 h-12 rounded-full bg-[#FBE34D] text-[#171717] flex items-center justify-center mx-auto">
        <ShieldCheck className="w-6 h-6" />
      </div>
      <h1 className="font-editorial text-4xl text-[#171717]">
        Sign in to open {screenName}
      </h1>
      <p className="text-sm text-[#4A4A46] leading-relaxed">
        Student and guardian records are kept private per account. Sign in with
        a demo account to continue.
      </p>
      <Link
        href="/auth"
        className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#171717] text-[#F5F1E8] text-sm font-graphic font-semibold hover:opacity-85 transition-opacity"
      >
        Go to Demo Sign In
      </Link>
    </div>
  );
}
