import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { AppShell } from "@/components/AppShell";
import { FounderPhotoSlot } from "@/components/brand/FounderPhotoSlot";

export default async function HomePage() {
  const session = await getServerSession();

  return (
    <AppShell session={session} headerBg="#079CF5" minimalNav>
      {/* 1. HERO POSTER — Full-Width Electric Blue (#079CF5) */}
      <section className="w-full bg-[#079CF5] text-[#171717]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-8 pb-16 sm:pt-12 sm:pb-24 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-7">
              <h1 className="font-editorial text-[3.5rem] sm:text-[5rem] lg:text-[6.75rem] text-[#171717] leading-[0.92] tracking-[-0.025em]">
                Different brains.
                <br />
                <span className="italic">Different ways.</span>
              </h1>

              <p className="text-lg sm:text-2xl text-[#171717]/90 leading-snug max-w-lg font-normal">
                A personal AI tutor that learns how you learn.
              </p>

              <div className="pt-2">
                <Link
                  href={session ? "/dashboard" : "/auth"}
                  className="inline-flex items-center gap-3 px-8 py-4 rounded-full bg-[#171717] text-[#F5F1E8] text-base font-graphic font-bold hover:opacity-85 transition-opacity min-h-[54px]"
                >
                  Let&apos;s get learning.
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <FounderPhotoSlot
                slotId="marketing-hero"
                className="aspect-[4/4] sm:aspect-[4/4]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. MATHEMATICS POSTER — Full-Width Lemon Yellow (#FBE34D) */}
      <section className="w-full bg-[#FBE34D] text-[#171717]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 sm:py-24 lg:py-28">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6 order-2 lg:order-1">
              <FounderPhotoSlot
                slotId="marketing-maths"
                className="aspect-[4/3]"
              />
            </div>
            <div className="lg:col-span-6 space-y-6 order-1 lg:order-2">
              <h2 className="font-graphic font-extrabold text-[3.25rem] sm:text-[4.75rem] lg:text-[6rem] text-[#171717] leading-[0.93] tracking-[-0.04em] uppercase">
                IT ALL ADDS UP.
              </h2>
              <p className="text-lg sm:text-2xl text-[#171717]/85 max-w-md leading-snug">
                Find a way to make maths make sense.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. ENGLISH POSTER — Full-Width Bubblegum Pink (#F5B9D3) */}
      <section className="w-full bg-[#F5B9D3] text-[#171717]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 sm:py-24 lg:py-28">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h2 className="font-editorial text-[3.5rem] sm:text-[5rem] lg:text-[6.5rem] text-[#171717] leading-[0.94] tracking-[-0.02em]">
                Between the lines.
              </h2>
              <p className="text-lg sm:text-2xl text-[#171717]/85 max-w-md leading-snug">
                Discover what words can do.
              </p>
            </div>
            <div className="lg:col-span-6">
              <FounderPhotoSlot
                slotId="marketing-english"
                className="aspect-[4/3]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. BRAND STATEMENT POSTER — Full-Width Tomato Red (#FF382C) */}
      <section className="w-full bg-[#FF382C] text-[#171717]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-28 lg:py-36 space-y-10">
          <h2 className="font-graphic font-extrabold text-[3.25rem] sm:text-[5rem] lg:text-[6.75rem] text-[#171717] leading-[0.92] tracking-[-0.04em] uppercase max-w-5xl">
            NOT KNOWING IS A GOOD START.
          </h2>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-4">
            <Link
              href={session ? "/dashboard" : "/auth"}
              className="inline-flex items-center gap-3 px-8 py-4 rounded-full bg-[#171717] text-[#F5F1E8] text-base font-graphic font-bold hover:opacity-85 transition-opacity self-start min-h-[54px]"
            >
              Let&apos;s get learning.
              <ArrowRight className="w-4 h-4" />
            </Link>
            <p className="text-xs sm:text-sm text-[#171717]/80 max-w-sm">
              Studdzi is an AI tutor built with privacy and child safety at its
              core. Currently a private demo sandbox — not a live student
              service.
            </p>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
