"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Lock, ShieldAlert, UserCheck } from "lucide-react";

const SYNTHETIC_ACCOUNTS = [
  {
    label: "Maya Mercer — Secondary Student (NCEA L1)",
    email: "maya.synthetic@studdzi.demo",
    role: "STUDENT",
    detail: "Age 15–17 · Guardian-linked · 3 subjects",
    redirect: "/dashboard",
  },
  {
    label: "Leo Mercer — Primary Student (UK KS2)",
    email: "leo.synthetic@studdzi.demo",
    role: "STUDENT",
    detail: "Age 9–11 · Guardian-linked · Primary stage",
    redirect: "/dashboard",
  },
  {
    label: "Samira Patel — University Student (18+)",
    email: "samira.synthetic@studdzi.demo",
    role: "STUDENT",
    detail: "Age 18+ · Independent · Isolated from Maya & Leo",
    redirect: "/dashboard",
  },
  {
    label: "Claire Mercer — Verified Guardian",
    email: "claire.guardian@studdzi.demo",
    role: "GUARDIAN",
    detail: "Linked to Maya & Leo only (cannot access Samira)",
    redirect: "/guardian",
  },
  {
    label: "Platform Steward — Administrator",
    email: "admin.synthetic@studdzi.demo",
    role: "ADMIN",
    detail: "Platform governance & audit access",
    redirect: "/guardian",
  },
];

const DEMO_PASSWORD = "Studdzi-Synthetic-Demo-2026!";

export function AuthSandboxClient() {
  const router = useRouter();
  const [email, setEmail] = useState("maya.synthetic@studdzi.demo");
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function signIn(targetEmail: string, targetPassword: string, redirectPath: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sign-in failed.");
        return;
      }
      router.push(redirectPath);
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const matched = SYNTHETIC_ACCOUNTS.find((a) => a.email === email);
    void signIn(email, password, matched?.redirect ?? "/dashboard");
  }

  return (
    <div className="grid lg:grid-cols-12 gap-8 items-start">
      {/* Sign-In Form */}
      <div className="lg:col-span-6 bg-white border border-[#E7E2D8] rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#1E4D45] mb-2">
          <Lock className="w-3.5 h-3.5" />
          Synthetic Sandbox Authentication
        </div>
        <h1 className="font-serif text-3xl font-medium text-[#181A19] mb-2">
          Sign in to Studdzi
        </h1>
        <p className="text-sm text-[#575B58] mb-6 leading-relaxed">
          Phase 1 uses a portable authentication abstraction backed by seeded
          synthetic accounts and HTTP-only signed session cookies.
        </p>

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-[#181A19] mb-1.5"
            >
              Synthetic Account Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E4D45]/30 focus:border-[#1E4D45]"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium text-[#181A19] mb-1.5"
            >
              Sandbox Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E4D45]/30 focus:border-[#1E4D45]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? "Signing in..." : "Sign in to Synthetic Account"}
          </button>
        </form>

        {/* Disabled Registration Notice */}
        <div className="mt-8 pt-6 border-t border-[#E7E2D8]">
          <div className="p-4 rounded-xl bg-[#FBF3E4] border border-[#E7D3B0] space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#8A5A20]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              Real Registration Disabled in Phase 1
            </div>
            <p className="text-xs text-[#6E4719] leading-relaxed">
              Public sign-up and real child account creation are intentionally
              locked during Phase 1 development. No real children&apos;s personal
              information is collected or stored. Production identity proofing
              and managed auth (student, guardian, and administrator roles) are
              scheduled for Phase 2.
            </p>
          </div>
        </div>
      </div>

      {/* Quick-Select Synthetic Roles */}
      <div className="lg:col-span-6 bg-white border border-[#E7E2D8] rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#B87A3D] mb-2">
          <UserCheck className="w-3.5 h-3.5" />
          Seeded Synthetic Personas
        </div>
        <h2 className="font-serif text-2xl font-medium text-[#181A19] mb-2">
          Test Role & Cross-Account Boundaries
        </h2>
        <p className="text-sm text-[#575B58] mb-5 leading-relaxed">
          Select any seeded synthetic account below to sign in immediately and
          verify role-based permissions across student, guardian, and
          administrator views.
        </p>

        <div className="space-y-3">
          {SYNTHETIC_ACCOUNTS.map((acct) => (
            <button
              key={acct.email}
              type="button"
              disabled={loading}
              onClick={() => signIn(acct.email, DEMO_PASSWORD, acct.redirect)}
              className="w-full text-left p-4 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] hover:bg-[#EAF2EF]/60 hover:border-[#1E4D45]/40 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#181A19] group-hover:text-[#1E4D45]">
                  {acct.label}
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-[#E7E2D8] text-[#575B58]">
                  {acct.role}
                </span>
              </div>
              <p className="text-xs text-[#575B58] mt-1">{acct.detail}</p>
              <p className="text-[11px] font-mono text-[#1E4D45] mt-1.5 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                {acct.email}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
