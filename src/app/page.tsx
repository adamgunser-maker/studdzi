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
      <section className="w-full bg-[#079CF5] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-8 pb-14 sm:pt-12 sm:pb-20 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h1 className="font-editorial text-[3.5rem] sm:text-[5rem] lg:text-[6.25rem] text-[#111111] leading-[0.93] tracking-[-0.02em]">
                Different
                <br />
                brains.
                <br />
                <span className="italic">Different ways.</span>
              </h1>

              <p className="text-lg sm:text-xl text-[#111111]/90 leading-snug max-w-md font-normal">
                A personal AI tutor that learns how you learn.
              </p>

              <div className="pt-2">
                <Link
                  href={session ? "/dashboard" : "/auth"}
                  className="inline-flex items-center gap-3 px-7 py-4 bg-[#111111] text-[#F8F5ED] text-sm sm:text-base font-semibold hover:opacity-85 transition-opacity min-h-[52px]"
                >
                  Let&apos;s get learning
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <FounderPhotoSlot
                slotId="marketing-hero"
                className="aspect-[3/2]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. MATHEMATICS POSTER — Full-Width Lemon Yellow (#FBE34D) */}
      <section className="w-full bg-[#FBE34D] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-20 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]">
                01 / MATHS
              </p>
              <h2 className="font-graphic font-extrabold text-[3.25rem] sm:text-[4.5rem] lg:text-[5.5rem] text-[#111111] leading-[0.94] tracking-[-0.04em] uppercase">
                IT ALL
                <br />
                ADDS UP.
              </h2>
              <p className="text-base sm:text-xl text-[#111111]/90 max-w-md leading-snug">
                Find a way to make maths make sense.
              </p>
            </div>
            <div className="lg:col-span-6">
              <FounderPhotoSlot
                slotId="marketing-maths"
                className="aspect-[3/2]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. ENGLISH POSTER — Full-Width Bubblegum Pink (#F5B9D3) */}
      <section className="w-full bg-[#F5B9D3] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-20 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]">
                02 / ENGLISH
              </p>
              <h2 className="font-editorial text-[3.5rem] sm:text-[5rem] lg:text-[6rem] text-[#111111] leading-[0.94] tracking-[-0.02em]">
                Between
                <br />
                <span className="italic">the lines.</span>
              </h2>
              <p className="text-base sm:text-xl text-[#111111]/90 max-w-md leading-snug">
                Discover what words can do.
              </p>
            </div>
            <div className="lg:col-span-6">
              <FounderPhotoSlot
                slotId="marketing-english"
                className="aspect-[3/2]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. PHILOSOPHY POSTER — Full-Width Tomato Red (#FF382C) */}
      <section className="w-full bg-[#FF382C] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-20 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]">
                03 / OUR PHILOSOPHY
              </p>
              <h2 className="font-graphic font-extrabold text-[2.75rem] sm:text-[4rem] lg:text-[4.75rem] text-[#111111] leading-[0.94] tracking-[-0.04em] uppercase">
                NOT KNOWING
                <br />
                IS A GOOD START.
              </h2>
              <div className="pt-2 space-y-4">
                <Link
                  href={session ? "/dashboard" : "/auth"}
                  className="inline-flex items-center gap-3 px-7 py-4 bg-[#111111] text-[#F8F5ED] text-sm sm:text-base font-semibold hover:opacity-85 transition-opacity min-h-[52px]"
                >
                  Let&apos;s get learning
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <p className="text-xs sm:text-sm text-[#111111]/85 max-w-md leading-relaxed">
                  Studdzi is an AI tutor that adapts how it teaches to how each
                  student learns — designed for New Zealand Maths and English.
                  Currently a private development sandbox using fictional demo
                  profiles.
                </p>
              </div>
            </div>
            <div className="lg:col-span-6">
              <FounderPhotoSlot
                slotId="marketing-discovery"
                className="aspect-[3/2]"
              />
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
