"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileUp,
  HelpCircle,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

const DEMO_STEPS = [
  { id: 1, label: "1. Upload Booklet" },
  { id: 2, label: "2. Topics & Methods" },
  { id: 3, label: "3. Study Plan" },
  { id: 4, label: "4. Study Relay" },
  { id: 5, label: "5. Hints & Switch" },
  { id: 6, label: "6. Session Review" },
  { id: 7, label: "7. Plan Adapts" },
  { id: 8, label: "8. Guardian View" },
] as const;

export function Phase4bDemoExperience() {
  const [step, setStep] = useState(1);
  const [bookletUploaded, setBookletUploaded] = useState(false);
  const [answerInput, setAnswerInput] = useState("3/4 + 1/8 = 4/12");
  const [relayStage, setRelayStage] = useState<
    "initial" | "hint" | "alternative" | "solved_assisted"
  >("initial");

  return (
    <div className="space-y-6">
      {/* Warm Stepper */}
      <div className="flex flex-wrap gap-2">
        {DEMO_STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(s.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors border ${
              step === s.id
                ? "bg-[#1E4D45] text-white border-[#1E4D45]"
                : step > s.id
                  ? "bg-[#EAF2EF] text-[#1E4D45] border-[#C7DDD4]"
                  : "bg-white text-[#575B58] border-[#E7E2D8] hover:bg-[#F3EFE7]"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Step Content */}
      <div className="bg-white border border-[#E7E2D8] rounded-2xl p-6 sm:p-8 space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#1E4D45] text-xs font-semibold uppercase tracking-wider">
              <FileUp className="w-4 h-4" />
              Step 1 · Upload Fictional Revision Materials
            </div>
            <h2 className="font-serif text-2xl text-[#181A19]">
              Aotearoa Year 7 Term 4 Mathematics Revision Booklet
            </h2>
            <p className="text-sm text-[#575B58] leading-relaxed">
              Load the fictional 6-topic booklet for synthetic student{" "}
              <strong>Tama Kauri</strong> (Decimals, Percentages, Fractions,
              Ratios, Coordinates, and Multi-Step Word Problems). No real
              student information or live AI calls are used.
            </p>
            <button
              type="button"
              onClick={() => {
                setBookletUploaded(true);
                setStep(2);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35]"
            >
              Load Fictional Revision Booklet
              <ArrowRight className="w-4 h-4" />
            </button>
            {bookletUploaded && (
              <p className="text-xs text-[#1E4D45]">
                Fictional booklet loaded for this walkthrough.
              </p>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#1E4D45] text-xs font-semibold uppercase tracking-wider">
              <BookOpen className="w-4 h-4" />
              Step 2 · Extracted Topics &amp; Teacher Methods
            </div>
            <h2 className="font-serif text-2xl text-[#181A19]">
              What Studdzi found in Ms. Aroha&apos;s booklet
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                ["Adding & Subtracting Fractions", "Common Denominator Table"],
                ["Percentages of Amounts", "10% + 5% Decomposition (No Calculator)"],
                ["Decimals Place Value", "Decimal-Point Alignment Column"],
                ["Sharing in a Ratio", "Unitary Parts Method (Total Parts First)"],
                ["Cartesian Coordinates", "Across x-axis first, then up y-axis"],
                ["Multi-Step Word Problems", "Underline Knowns -> Equation -> Units"],
              ].map(([topic, method]) => (
                <div
                  key={topic}
                  className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8]"
                >
                  <p className="text-sm font-medium text-[#181A19]">{topic}</p>
                  <p className="text-xs text-[#1E4D45] mt-1">
                    Class method: {method}
                  </p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35]"
            >
              See Personalised Study Plan
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#1E4D45] text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              Step 3 · Personalised 7-Day Study Plan
            </div>
            <h2 className="font-serif text-2xl text-[#181A19]">
              Recommended focus before the Term 4 assessment
            </h2>
            <p className="text-sm text-[#575B58]">
              After Tama&apos;s quick baseline check, Studdzi prioritises topics
              that still need practice and avoids wasting time re-teaching
              Decimals and Coordinates, which Tama solved on his own.
            </p>
            <div className="space-y-2.5">
              <div className="p-4 rounded-xl bg-[#EAF2EF] border border-[#C7DDD4]">
                <p className="text-sm font-semibold text-[#1E4D45]">
                  1. Adding &amp; Subtracting Fractions (15-min focused relay)
                </p>
                <p className="text-xs text-[#3A4742] mt-1">
                  Recommended first: denominators were added directly on the
                  baseline check.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8]">
                <p className="text-sm font-medium text-[#181A19]">
                  2. Multi-Step Word Problems (15-min focused relay)
                </p>
                <p className="text-xs text-[#575B58] mt-1">
                  Recommended next: needs practice turning word clues into
                  equations.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#E7E2D8]">
                <p className="text-xs text-[#575B58]">
                  <strong>Already demonstrated independently:</strong> Decimals
                  and Cartesian Coordinates — scheduled only for a quick memory
                  check later in the week.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35]"
            >
              Start Short Fractions Study Relay
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {(step === 4 || step === 5) && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#1E4D45] text-xs font-semibold uppercase tracking-wider">
              <Lightbulb className="w-4 h-4" />
              {step === 4
                ? "Step 4 · Complete a Short Study Relay"
                : "Step 5 · Hints & Alternative Explanations"}
            </div>
            <h2 className="font-serif text-2xl text-[#181A19]">
              Practice Question: Work out 3/4 + 1/8
            </h2>
            <p className="text-sm text-[#575B58]">
              Use Ms. Aroha&apos;s <strong>Common Denominator Table</strong>{" "}
              method. Try submitting Tama&apos;s initial attempt or asking for a
              hint or a different explanation.
            </p>
            <input
              type="text"
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#D8D1C4] text-sm text-[#181A19] bg-[#FAF8F4]"
            />
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setRelayStage("hint");
                  setStep(5);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FBF3E4] text-[#8A5A20] border border-[#EAD4AE] text-xs font-medium"
              >
                <HelpCircle className="w-4 h-4" />
                Ask for a Hint
              </button>
              <button
                type="button"
                onClick={() => {
                  setRelayStage("alternative");
                  setStep(5);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EAF2EF] text-[#1E4D45] border border-[#C7DDD4] text-xs font-medium"
              >
                Explain Another Way (Didn&apos;t Make Sense)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnswerInput("3/4 = 6/8, so 6/8 + 1/8 = 7/8");
                  setRelayStage("solved_assisted");
                  setStep(5);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E4D45] text-white text-xs font-medium"
              >
                Try Corrected Working With Hint
              </button>
            </div>

            {relayStage === "hint" && (
              <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] text-sm text-[#181A19]">
                <strong>Gentle Hint:</strong> Quarters and eighths are
                different-sized pieces, so we don&apos;t add 4 + 8. First, use
                the Common Denominator Table to turn 3/4 into eighths.
              </div>
            )}
            {relayStage === "alternative" && (
              <div className="p-4 rounded-xl bg-[#EAF2EF] border border-[#C7DDD4] text-sm text-[#181A19]">
                <strong>Visual Strip Explanation (New Approach):</strong>{" "}
                Imagine a chocolate bar cut into 4 equal quarters, with 3 shaded.
                If you cut every quarter in half, the whole bar now has 8 equal
                pieces—how many of those 8 pieces are shaded?
              </div>
            )}
            {relayStage === "solved_assisted" && (
              <div className="p-4 rounded-xl bg-[#EAF2EF] border border-[#1E4D45]/30 text-sm text-[#1E4D45] space-y-2">
                <p>
                  <strong>Nice work!</strong> Converting 3/4 to 6/8 gives 6/8 +
                  1/8 = 7/8.
                </p>
                <p className="text-xs text-[#3A4742]">
                  Because we used a hint on this question, Studdzi records this
                  as <em>understood with help</em> and will offer one fresh
                  question on your own next time to confirm independent mastery.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setStep(6)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35]"
            >
              Finish Relay &amp; View Session Review
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#1E4D45] text-xs font-semibold uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" />
              Step 6 · Structured Session Review
            </div>
            <h2 className="font-serif text-2xl text-[#181A19]">
              Calm wrap-up for today&apos;s Fractions relay
            </h2>
            <ul className="space-y-2 text-sm text-[#3A4742]">
              <li>
                <strong>What we practised:</strong> Adding fractions with unlike
                denominators using the Common Denominator Table.
              </li>
              <li>
                <strong>Where help was needed:</strong> Switched to a visual
                strip analogy after adding denominators directly.
              </li>
              <li>
                <strong>Current status:</strong> Understood with assistance
                (next relay will test one fresh question independently).
              </li>
              <li>
                <strong>Healthy boundary:</strong> Meaningful practice complete
                for today—you can stop and take a break.
              </li>
            </ul>
            <button
              type="button"
              onClick={() => setStep(7)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35]"
            >
              See How the Study Plan Adapts
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#1E4D45] text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              Step 7 · Study Plan Adapts Automatically
            </div>
            <h2 className="font-serif text-2xl text-[#181A19]">
              Updated plan after Day 5 independent retrieval
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-[#EAF2EF] border border-[#C7DDD4]">
                <p className="text-xs font-semibold text-[#1E4D45] uppercase">
                  Retained &amp; Independent
                </p>
                <p className="text-sm text-[#181A19] mt-1">
                  Decimals (retained), Fractions (independent), Coordinates
                  (independent) — no redundant re-teaching scheduled.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#FBF3E4] border border-[#EAD4AE]">
                <p className="text-xs font-semibold text-[#8A5A20] uppercase">
                  New Top Priorities
                </p>
                <p className="text-sm text-[#181A19] mt-1">
                  1. Multi-Step Word Problems (still developing)
                  <br />
                  2. Percentages (understood with hints — needs an unassisted
                  check)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep(8)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35]"
            >
              Preview Guardian-Facing Progress View
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 8 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#1E4D45] text-xs font-semibold uppercase tracking-wider">
              <Users className="w-4 h-4" />
              Step 8 · Guardian-Facing Progress Summary
            </div>
            <h2 className="font-serif text-2xl text-[#181A19]">
              Clear, honest progress without labels
            </h2>
            <div className="p-5 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] space-y-2 text-sm text-[#3A4742]">
              <p>
                <strong>Independently demonstrated:</strong> Decimals (retained
                after 3-day check), Cartesian Coordinates, Adding Fractions,
                Ratios.
              </p>
              <p>
                <strong>Understood with hints (needs independent check):</strong>{" "}
                Percentages of Amounts.
              </p>
              <p>
                <strong>Still practising:</strong> Multi-Step Word Problems.
              </p>
              <p className="text-xs text-[#575B58] pt-2 border-t border-[#E7E2D8]">
                <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-[#1E4D45]" />
                Observed practice evidence only. Studdzi does not diagnose
                learning differences, assign permanent learning styles, or
                enable unrestricted live AI on student routes.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E7E2D8] text-xs font-medium text-[#181A19] hover:bg-[#F3EFE7]"
              >
                Replay Walkthrough
              </button>
              <Link
                href="/guardian"
                className="px-4 py-2 rounded-xl bg-[#1E4D45] text-white text-xs font-medium hover:bg-[#163B35]"
              >
                Open Live Guardian Dashboard
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
