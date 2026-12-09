import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Cpu,
  Database,
  GraduationCap,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { AppShell } from "@/components/AppShell";
import { CORE_PRODUCT_MODULES } from "@/modules";

export default async function HomePage() {
  const session = await getServerSession();

  return (
    <AppShell session={session}>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E7E2D8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FBF3E4] text-[#8A5A20] text-xs font-medium border border-[#E7D3B0]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Phase 2 Synthetic Development Sandbox · Not for Real Student Data
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-[#181A19] leading-[1.1]">
                Personalised study guidance built on curriculum rigour and trust.
              </h1>

              <p className="text-base sm:text-lg text-[#575B58] leading-relaxed max-w-2xl">
                Studdzi is being built as a curriculum-bounded adaptive study
                platform from primary school through university. This sandbox
                demonstrates Phase 1 and Phase 2 foundations—including
                Classroom Intelligence, teacher-method constraints, and
                assessment planning—using synthetic accounts and deterministic
                placeholders only. Production child-safety certification,
                verified guardian identity proofing, and live AI providers are
                not yet enabled.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={session ? "/dashboard" : "/auth"}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35] transition-colors shadow-sm"
                >
                  {session ? "Open Student Dashboard" : "Enter Synthetic Sandbox"}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-[#E7E2D8] text-[#181A19] text-sm font-medium hover:bg-[#F3EFE7] transition-colors"
                >
                  Preview Onboarding Flow
                </Link>
              </div>
            </div>

            {/* Structured Architecture Preview Card */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-[#E7E2D8] rounded-2xl p-6 sm:p-7 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-[#E7E2D8] pb-4">
                  <div>
                    <p className="text-xs font-mono uppercase tracking-wider text-[#575B58]">
                      Three-Vault Architecture
                    </p>
                    <h2 className="font-serif text-xl font-medium text-[#181A19] mt-0.5">
                      Separation by Design
                    </h2>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#FBF3E4] text-[#8A5A20] text-xs font-mono">
                    Phase 2 Sandbox
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-semibold text-[#1E4D45]">
                        VAULT 1 · PRIVATE
                      </span>
                      <Lock className="w-3.5 h-3.5 text-[#1E4D45]" />
                    </div>
                    <p className="text-xs text-[#575B58] mt-1 leading-relaxed">
                      Student profiles, guardian links, private uploads, mastery
                      estimates, versioned consents, and audit logs. Strictly
                      server-isolated per account.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-semibold text-[#B87A3D]">
                        VAULT 2 · RESEARCH (DISABLED)
                      </span>
                      <Database className="w-3.5 h-3.5 text-[#B87A3D]" />
                    </div>
                    <p className="text-xs text-[#575B58] mt-1 leading-relaxed">
                      Separately permissioned minimised outcomes. Opt-in
                      disabled by default; zero raw messages, schoolwork, or
                      identifiable records.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-semibold text-[#181A19]">
                        VAULT 3 · PROPRIETARY IP
                      </span>
                      <Cpu className="w-3.5 h-3.5 text-[#181A19]" />
                    </div>
                    <p className="text-xs text-[#575B58] mt-1 leading-relaxed">
                      Evidence-based teaching strategies and Studdzi Learning
                      Model (SLM) interfaces. Independently deployable with zero
                      student PII.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Educational Stages */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45] mb-2">
            Built to Grow With Every Learner
          </p>
          <h2 className="font-serif text-3xl font-medium text-[#181A19]">
            One coherent platform from primary foundations to university proofs.
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              stage: "Primary School",
              age: "Ages 6–11 · Planned Guardian-Supervised Model",
              desc: "Designed for uncluttered scaffolding with clear numbered steps and age-appropriate guardian controls (synthetic guardian links only in this sandbox).",
              icon: Sparkles,
            },
            {
              stage: "Secondary School",
              age: "Ages 12–17 · Curriculum & Assessment Focus",
              desc: "Built to anchor revision to teacher-specified methods, rubric criteria, and uploaded classroom materials (synthetic curriculum examples in this sandbox).",
              icon: BookOpen,
            },
            {
              stage: "University",
              age: "Ages 18+ · Independent Rigour",
              desc: "Socratic inquiry, contrasting cases, and proof-level verification without infantilising visuals or generic chatbot shortcuts.",
              icon: GraduationCap,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.stage}
                className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EAF2EF] text-[#1E4D45] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl font-medium text-[#181A19]">
                  {item.stage}
                </h3>
                <p className="text-xs font-mono text-[#B87A3D]">{item.age}</p>
                <p className="text-sm text-[#575B58] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Core Modules Matrix */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="bg-white border border-[#E7E2D8] rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E7E2D8]">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45] mb-1">
                Modular Architecture
              </p>
              <h2 className="font-serif text-2xl font-medium text-[#181A19]">
                Seven Separated Core Systems
              </h2>
            </div>
            <p className="text-xs text-[#575B58] max-w-md">
              Phase 1 establishes documented interfaces, server-side guards, and
              deterministic placeholders while clearly distinguishing future
              capabilities.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-6">
            {CORE_PRODUCT_MODULES.map((mod) => (
              <div
                key={mod.module}
                className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-mono font-semibold text-[#181A19]">
                      {mod.module}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#EAF2EF] text-[#1E4D45]">
                      {"vault" in mod ? mod.vault : "CROSS_CUTTING"}
                    </span>
                  </div>
                  <p className="text-xs text-[#575B58] leading-relaxed">
                    {mod.implemented[0]}
                  </p>
                </div>
                <p className="text-[11px] text-[#8A5A20] border-t border-[#E7E2D8] pt-2">
                  Next phase: {mod.notYetImplemented[0]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
