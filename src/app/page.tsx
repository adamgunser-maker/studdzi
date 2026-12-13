import Link from "next/link";
import { ArrowRight, Lock, Palette, ShieldCheck } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { AppShell } from "@/components/AppShell";
import { ConceptualStillLife } from "@/components/brand/ConceptualArtworks";
import { PROVISIONAL_BRAND_LINES } from "@/lib/design/tokens";

export default async function HomePage() {
  const session = await getServerSession();

  return (
    <AppShell session={session}>
      {/* Editorial Hero — Intelligent Playfulness */}
      <section className="border-b-2 border-[#171717] bg-[#F5F1E8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 border-2 border-[#171717] bg-[#FBE34D] text-[#171717] text-xs font-mono font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                Phase 6B Synthetic Sandbox · NZ Ages 8–13 Pilot Scope
              </div>

              <h1 className="font-editorial text-5xl sm:text-6xl lg:text-7xl tracking-tight text-[#171717] leading-[0.98]">
                Different brains.
                <br />
                <span className="italic">Different ways.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#171717]/80 leading-relaxed max-w-xl">
                A personal AI tutor for New Zealand Mathematics and English
                (Years 4–9) that respects how your teacher wants work shown,
                adapts to how you figure things out, and keeps private student
                records strictly separated in Vault 1.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={session ? "/dashboard" : "/auth"}
                  className="inline-flex items-center gap-2 px-6 py-3.5 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-sm font-graphic font-bold hover:bg-[#079CF5] hover:text-[#171717] transition-colors min-h-[48px]"
                >
                  {session ? "Open Student Home" : "Enter Synthetic Sandbox"}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {session?.role === "ADMIN" && (
                  <Link
                    href="/founder-demo"
                    className="inline-flex items-center gap-2 px-5 py-3.5 border-2 border-[#171717] bg-[#FBE34D] text-[#171717] text-sm font-graphic font-bold hover:bg-[#F5B9D3] transition-colors min-h-[48px]"
                  >
                    <Palette className="w-4 h-4" />
                    Founder Design Review
                  </Link>
                )}
              </div>

              {/* Provisional Brand Voice Strip */}
              <div className="pt-4 border-t border-[#171717]/20 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-mono text-[#4A4A46]">
                {PROVISIONAL_BRAND_LINES.slice(1).map((line) => (
                  <span key={line}>— {line}</span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <ConceptualStillLife
                concept="knotted-pencil"
                className="aspect-[4/3] w-full"
              />
              <p className="text-xs font-mono text-[#4A4A46]">
                Provisional Creative Direction: bold solid colour fields,
                tangible everyday objects, and calm reading surfaces inside
                active workspaces.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Equal Flagship Subject Identities: Mathematics & English */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#4A4A46]">
              Initial Pilot Subjects · Equal Product Craft
            </p>
            <h2 className="font-editorial text-4xl text-[#171717] mt-1">
              Mathematics &amp; English, built to think aloud.
            </h2>
          </div>
          <p className="text-xs text-[#4A4A46] max-w-sm">
            Architected to expand cleanly to Science, History, Geography, Art,
            and older students from primary through university.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="border-2 border-[#171717] bg-[#079CF5] text-[#171717] flex flex-col justify-between">
            <div className="p-6 space-y-3">
              <span className="inline-block px-2.5 py-0.5 bg-[#171717] text-[#F5F1E8] text-[11px] font-mono uppercase">
                Mathematics · NZ Years 4–9
              </span>
              <h3 className="font-editorial text-4xl leading-none">
                See the structure before the shortcut.
              </h3>
              <p className="text-sm leading-relaxed">
                Manipulable fraction bars, number lines, step-by-step long
                division, geometry, introductory algebra, and a digital working
                canvas — all schema-validated and faithful to your teacher&apos;s
                method.
              </p>
            </div>
            <div className="px-6 pb-6">
              <ConceptualStillLife
                concept="fraction-citrus"
                className="aspect-[16/10] w-full"
              />
            </div>
          </div>

          <div className="border-2 border-[#171717] bg-[#FF382C] text-[#F5F1E8] flex flex-col justify-between">
            <div className="p-6 space-y-3">
              <span className="inline-block px-2.5 py-0.5 bg-[#171717] text-[#F5F1E8] text-[11px] font-mono uppercase">
                English · NZ Years 4–9
              </span>
              <h3 className="font-editorial text-4xl leading-none">
                Evidence, voice, and room for real ideas.
              </h3>
              <p className="text-sm leading-relaxed text-[#F5F1E8]/95">
                Interactive reading-evidence highlighting, vocabulary in
                context, PEEL paragraph drafting, and constructive rubric
                feedback that respects multiple valid answers and never writes
                assessed work for the student.
              </p>
            </div>
            <div className="px-6 pb-6">
              <ConceptualStillLife
                concept="folded-book"
                className="aspect-[16/10] w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Three-Vault Trust Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="border-2 border-[#171717] bg-[#FFFDF8] p-6 sm:p-8 grid md:grid-cols-3 gap-6">
          {[
            {
              tag: "VAULT 1 · PRIVATE STUDENT",
              color: "#079CF5",
              body: "Private profiles, guardian links, encrypted schoolwork uploads, and longitudinal evidence. Strictly server-isolated per account.",
            },
            {
              tag: "VAULT 2 · RESEARCH (OFF)",
              color: "#FBE34D",
              body: "Production research ingestion is hard-disabled. Future minimised research requires separate guardian opt-in and independent PIA.",
            },
            {
              tag: "VAULT 3 · PROPRIETARY IP",
              color: "#C4D98B",
              body: "Pedagogy Library, Educational Visual Tool Registry, and experimental SLM prototypes — zero student PII dependencies.",
            },
          ].map((vault) => (
            <div key={vault.tag} className="space-y-2">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 border border-[#171717] inline-block"
                  style={{ backgroundColor: vault.color }}
                  aria-hidden="true"
                />
                <span className="text-xs font-mono font-bold text-[#171717]">
                  {vault.tag}
                </span>
                <Lock className="w-3.5 h-3.5 text-[#4A4A46] ml-auto" />
              </div>
              <p className="text-xs text-[#4A4A46] leading-relaxed">
                {vault.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
