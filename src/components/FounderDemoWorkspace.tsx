"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  FlaskConical,
  Palette,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import {
  getContrastRatio,
  HOMEPAGE_EXPLORATIONS,
  PROVISIONAL_BRAND_LINES,
  STUDDZI_PALETTE,
  TYPOGRAPHY_VOICES,
  type HomepageExplorationId,
} from "@/lib/design/tokens";
import {
  SIX_FICTIONAL_STUDENT_JOURNEYS,
  getFictionalJourneyById,
} from "@/modules/pilot/six-student-journeys";
import {
  TUTOR_IDENTITY_CONCEPTS,
  type TutorVisualApproach,
  type TutorVisualState,
} from "@/modules/tutor/identity-and-personality";
import { EXPERIMENTAL_PEDAGOGY_RESEARCH_REGISTER } from "@/modules/collective-intelligence/experimental-pedagogy-register";
import { StuddziWordmark } from "@/components/brand/StuddziWordmark";
import {
  ConceptualStillLife,
  TutorIdentityVisual,
} from "@/components/brand/ConceptualArtworks";
import { VoiceTutorConsole } from "@/components/workspaces/VoiceTutorConsole";
import { InteractiveMathsWorkspace } from "@/components/workspaces/InteractiveMathsWorkspace";
import { InteractiveEnglishWorkspace } from "@/components/workspaces/InteractiveEnglishWorkspace";

type PersonaPerspective = "student" | "guardian" | "admin";

export function FounderDemoWorkspace() {
  const [selectedJourneyId, setSelectedJourneyId] = useState(
    SIX_FICTIONAL_STUDENT_JOURNEYS[2].id
  );
  const [perspective, setPerspective] = useState<PersonaPerspective>("student");
  const [activeExploration, setActiveExploration] =
    useState<HomepageExplorationId>("editorial");
  const [tutorApproach, setTutorApproach] = useState<TutorVisualApproach>(
    "evolving_visual_identity"
  );
  const [previewTutorState, setPreviewTutorState] =
    useState<TutorVisualState>("listening");
  const [resettingEmail, setResettingEmail] = useState<string | null>(null);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  async function handleResetFictionalStudent(
    studentEmail: "maya.synthetic@studdzi.demo" | "leo.synthetic@studdzi.demo"
  ) {
    if (!window.confirm(
      "Reset this fictional student's uploads, plans, sessions, and recorded progress? This cannot be undone. Other profiles and spending ledgers will not change."
    )) return;
    setResettingEmail(studentEmail);
    setResetFeedback(null);
    try {
      const res = await fetch("/api/founder-demo/reset-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentEmail }),
      });
      const data = await res.json();
      setResetFeedback(
        res.ok
          ? `${data.message} (Cleared ${data.summary?.clearedResources ?? 0} resources, ${data.summary?.clearedPlans ?? 0} plans, ${data.summary?.clearedRelays ?? 0} relays; reset ${data.summary?.resetMasteryRows ?? 0} mastery estimates.)`
          : data.error ?? "Unable to reset fictional profile."
      );
    } finally {
      setResettingEmail(null);
    }
  }

  const journey = getFictionalJourneyById(selectedJourneyId);
  const exploration =
    HOMEPAGE_EXPLORATIONS.find((e) => e.id === activeExploration) ??
    HOMEPAGE_EXPLORATIONS[0];

  const paletteEntries = [
    { name: "Electric Blue", hex: STUDDZI_PALETTE.electricBlue, ink: "#171717" },
    { name: "Tomato Red", hex: STUDDZI_PALETTE.tomatoRed, ink: "#F5F1E8" },
    { name: "Lemon Yellow", hex: STUDDZI_PALETTE.lemonYellow, ink: "#171717" },
    { name: "Bubblegum Pink", hex: STUDDZI_PALETTE.bubblegumPink, ink: "#171717" },
    { name: "Turquoise", hex: STUDDZI_PALETTE.turquoise, ink: "#171717" },
    { name: "Apple Green", hex: STUDDZI_PALETTE.appleGreen, ink: "#171717" },
    { name: "Paper White", hex: STUDDZI_PALETTE.paperWhite, ink: "#171717" },
    { name: "Ink Black", hex: STUDDZI_PALETTE.inkBlack, ink: "#F5F1E8" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
      {/* Header & Provisional Status Banner */}
      <section className="border-2 border-[#171717] bg-[#FBE34D] p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="px-2.5 py-1 bg-[#171717] text-[#F5F1E8] text-xs font-mono uppercase">
            Private Admin-Only Founder Demonstration &amp; Design Review
          </span>
          <span className="text-xs font-mono text-[#171717] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Preview responses simulated · Reset controls change fictional Vault 1 records
          </span>
        </div>

        {/* Phase 6C.1 Resettable Fictional Student Profile & Sample Booklets */}
        <div className="border-t-2 border-[#171717] pt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#171717]">
              Phase 6C.1 — Resettable Fictional Founder Testing Profiles (Coral default voice)
            </p>
            <p className="text-xs text-[#171717]/80">
              Reset a fictional test student back to a clean baseline before starting the 15-step Maths or English journey.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={resettingEmail !== null}
              onClick={() => void handleResetFictionalStudent("maya.synthetic@studdzi.demo")}
              className="px-3 py-2 bg-[#171717] text-[#F5F1E8] text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {resettingEmail === "maya.synthetic@studdzi.demo"
                ? "Resetting Maya..."
                : "Reset Maya (Secondary)"}
            </button>
            <button
              type="button"
              disabled={resettingEmail !== null}
              onClick={() => void handleResetFictionalStudent("leo.synthetic@studdzi.demo")}
              className="px-3 py-2 bg-[#171717] text-[#F5F1E8] text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {resettingEmail === "leo.synthetic@studdzi.demo"
                ? "Resetting Leo..."
                : "Reset Leo (Primary)"}
            </button>
            <a
              href="/api/founder-demo/sample-booklet?subject=maths"
              className="px-3 py-2 border-2 border-[#171717] bg-[#FFFDF8] text-[#171717] text-xs font-bold"
            >
              Maths booklet (.txt)
            </a>
            <a
              href="/api/founder-demo/sample-booklet?subject=english"
              className="px-3 py-2 border-2 border-[#171717] bg-[#FFFDF8] text-[#171717] text-xs font-bold"
            >
              English booklet (.txt)
            </a>
          </div>
        </div>
        {resetFeedback && (
          <p className="text-xs font-mono bg-[#FFFDF8] border border-[#171717] px-3 py-2 text-[#171717]">
            {resetFeedback}
          </p>
        )}
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#171717] leading-none">
          Founder Design Review &amp; Six-Journey Sandbox
        </h1>
        <p className="text-sm text-[#171717]/90 max-w-3xl leading-relaxed">
          Compare all three homepage explorations, wordmarks, typography,
          colours, conceptual still-life placeholders, and tutor identity
          approaches, then switch across all six fictional New Zealand student
          profiles (ages 8–9, 10–11, 12–13 × Mathematics &amp; English) as a
          student, guardian, or administrator.
        </p>

        {/* Perspective Switcher */}
        <div className="flex flex-wrap gap-2 pt-2">
          {(
            [
              ["student", "Experience as Student", UserCheck],
              ["guardian", "Experience as Guardian", Users],
              ["admin", "Experience as Administrator", FlaskConical],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPerspective(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 border-2 border-[#171717] text-xs font-graphic font-bold cursor-pointer min-h-[42px] ${
                perspective === id
                  ? "bg-[#171717] text-[#F5F1E8]"
                  : "bg-[#FFFDF8] text-[#171717] hover:bg-[#079CF5]"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* 1. Three Homepage Design Explorations Comparison */}
      <section aria-label="Three homepage design explorations" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#4A4A46]">
              Section 6 · Provisional Creative Explorations
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#171717] flex items-center gap-2">
              <Palette className="w-6 h-6" />
              Three Homepage Design Explorations
            </h2>
          </div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Homepage explorations">
            {HOMEPAGE_EXPLORATIONS.map((exp) => (
              <button
                key={exp.id}
                type="button"
                role="tab"
                aria-selected={activeExploration === exp.id}
                onClick={() => setActiveExploration(exp.id)}
                className={`px-3.5 py-2 border-2 border-[#171717] text-xs font-graphic font-bold cursor-pointer min-h-[40px] ${
                  activeExploration === exp.id
                    ? "bg-[#171717] text-[#F5F1E8]"
                    : "bg-[#FFFDF8] text-[#171717] hover:bg-[#F5B9D3]"
                }`}
              >
                {exp.name}
              </button>
            ))}
          </div>
        </div>

        {/* Live Rendered Exploration Preview */}
        <div
          className="border-2 border-[#171717] p-6 sm:p-8 transition-colors"
          style={{ backgroundColor: exploration.dominantField }}
        >
          <div className="flex items-center justify-between flex-wrap gap-3 pb-4 border-b-2 border-[#171717]">
            <StuddziWordmark
              variant={exploration.wordmarkVariant}
              size="lg"
              inkColor="#171717"
              accentColor={
                exploration.id === "graphic" ? "#FF382C" : "#171717"
              }
            />
            <span className="px-2.5 py-1 bg-[#171717] text-[#F5F1E8] text-xs font-mono uppercase">
              {exploration.name} · Provisional
            </span>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 pt-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h3
                className={`leading-[1.02] text-[#171717] ${
                  exploration.id === "editorial"
                    ? "font-editorial text-5xl sm:text-6xl"
                    : exploration.id === "graphic"
                    ? "font-graphic font-extrabold text-4xl sm:text-5xl tracking-tight"
                    : "font-editorial text-4xl sm:text-5xl"
                }`}
              >
                {journey.homeGreeting}
              </h3>
              <p className="text-sm sm:text-base text-[#171717]/90 leading-relaxed max-w-xl">
                {journey.continuityLine}
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1.5 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-xs font-graphic font-bold">
                  Speak with {journey.tutorName} (Simulated)
                </span>
                <span className="px-3 py-1.5 border-2 border-[#171717] bg-[#FFFDF8] text-[#171717] text-xs font-graphic font-bold">
                  Open {journey.subjectDisplay} Studio
                </span>
              </div>
              <ul className="pt-2 grid sm:grid-cols-2 gap-1.5 text-xs text-[#171717]">
                {exploration.priorities.map((p) => (
                  <li key={p} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5">
              <ConceptualStillLife
                concept={
                  exploration.id === "editorial"
                    ? "fraction-citrus"
                    : exploration.id === "graphic"
                    ? "folded-book"
                    : "knotted-pencil"
                }
                className="aspect-[4/3] w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Wordmarks, Typography, Colour Palette & Tutor Identity Concepts */}
      <section className="grid lg:grid-cols-12 gap-6">
        {/* Wordmarks & Typography */}
        <div className="lg:col-span-6 border-2 border-[#171717] bg-[#FFFDF8] p-6 space-y-5">
          <h2 className="font-editorial text-3xl text-[#171717]">
            Proposed Wordmarks &amp; Type Voices
          </h2>
          <div className="grid sm:grid-cols-3 gap-3">
            {(
              [
                ["editorial-lowercase", "A · Editorial", "#F5F1E8"],
                ["graphic-bold", "B · Graphic", "#FBE34D"],
                ["conceptual-object", "C · Conceptual", "#43C8C6"],
              ] as const
            ).map(([variant, label, bg]) => (
              <div
                key={variant}
                className="p-4 border-2 border-[#171717] flex flex-col justify-between gap-3"
                style={{ backgroundColor: bg }}
              >
                <StuddziWordmark variant={variant} size="md" />
                <span className="text-[11px] font-mono text-[#171717]">
                  {label}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-2">
            {TYPOGRAPHY_VOICES.map((tv) => (
              <div
                key={tv.voice}
                className="p-3 border border-[#171717] bg-[#F5F1E8] text-xs space-y-1"
              >
                <div className="flex items-center justify-between font-bold">
                  <span>{tv.voice}</span>
                  <span className="font-mono text-[10px]">
                    {tv.candidates.join(" / ")}
                  </span>
                </div>
                <p className="text-[#4A4A46]">{tv.accessibilityNote}</p>
              </div>
            ))}
          </div>

          <div className="text-xs font-mono text-[#4A4A46] border-t border-[#DDD6C7] pt-3">
            Provisional Brand Lines: {PROVISIONAL_BRAND_LINES.join(" · ")}
          </div>
        </div>

        {/* Exploratory Colour Palette & Tutor Identity Concepts */}
        <div className="lg:col-span-6 border-2 border-[#171717] bg-[#FFFDF8] p-6 space-y-5">
          <h2 className="font-editorial text-3xl text-[#171717]">
            Exploratory Palette &amp; Tutor Identity Concepts
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {paletteEntries.map((c) => {
              const ratio = getContrastRatio(c.hex, c.ink);
              return (
                <div
                  key={c.name}
                  className="p-3 border-2 border-[#171717] space-y-1"
                  style={{ backgroundColor: c.hex, color: c.ink }}
                >
                  <p className="text-xs font-graphic font-bold leading-tight">
                    {c.name}
                  </p>
                  <p className="text-[10px] font-mono">{c.hex}</p>
                  <p className="text-[10px] font-mono">Contrast {ratio}:1</p>
                </div>
              );
            })}
          </div>

          {/* Tutor Identity Interactive Comparison */}
          <div className="space-y-3 pt-2 border-t border-[#DDD6C7]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-graphic font-bold uppercase tracking-wider">
                Tutor Identity Concepts (Approach A vs B)
              </span>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    "waiting",
                    "listening",
                    "thinking",
                    "speaking",
                    "paused",
                    "interrupted",
                  ] as TutorVisualState[]
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPreviewTutorState(st)}
                    className={`px-2 py-0.5 border border-[#171717] text-[10px] font-mono cursor-pointer ${
                      previewTutorState === st
                        ? "bg-[#171717] text-[#F5F1E8]"
                        : "bg-[#F5F1E8]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {TUTOR_IDENTITY_CONCEPTS.map((concept) => (
                <button
                  key={concept.id}
                  type="button"
                  onClick={() => setTutorApproach(concept.id)}
                  className={`text-left space-y-2 p-2 border-2 cursor-pointer ${
                    tutorApproach === concept.id
                      ? "border-[#171717] bg-[#F5F1E8]"
                      : "border-transparent hover:border-[#171717]/40"
                  }`}
                >
                  <TutorIdentityVisual
                    approach={concept.id}
                    state={previewTutorState}
                    subject={journey.subject}
                    tutorName="Pip"
                  />
                  <p className="text-[11px] text-[#4A4A46] px-1">
                    {concept.creativeDescription}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Six Reproducible Fictional NZ Student Journeys Switcher */}
      <section aria-label="Six fictional student journeys" className="space-y-5">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#4A4A46]">
            Section 19 · Six Reproducible Fictional NZ Journeys (Ages 8–13 · Years 4–9)
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl text-[#171717]">
            Switch Fictional Student Profile
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SIX_FICTIONAL_STUDENT_JOURNEYS.map((j) => {
            const active = j.id === journey.id;
            return (
              <button
                key={j.id}
                type="button"
                onClick={() => setSelectedJourneyId(j.id)}
                className={`text-left p-4 border-2 border-[#171717] cursor-pointer transition-colors ${
                  active
                    ? j.subject === "mathematics"
                      ? "bg-[#079CF5] text-[#171717]"
                      : "bg-[#FF382C] text-[#F5F1E8]"
                    : "bg-[#FFFDF8] text-[#171717] hover:bg-[#F5F1E8]"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono uppercase">
                  <span>
                    Ages {j.ageBand} · {j.nzYear}
                  </span>
                  <span>{j.subjectDisplay}</span>
                </div>
                <p className="font-editorial text-2xl mt-1">{j.studentName}</p>
                <p className="text-xs opacity-90 mt-0.5 line-clamp-2">
                  {j.uploadedMaterial.extractedTeacherMethodOrRubric}
                </p>
              </button>
            );
          })}
        </div>

        {/* Selected Perspective View */}
        {perspective === "student" && (
          <div className="space-y-6">
            <div className="border-2 border-[#171717] bg-[#FFFDF8] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDD6C7] pb-3">
                <div>
                  <span className="text-xs font-mono uppercase text-[#4A4A46]">
                    {journey.studentName} · Age {journey.age} ({journey.nzYear}) ·{" "}
                    {journey.subjectDisplay}
                  </span>
                  <h3 className="font-editorial text-3xl text-[#171717]">
                    {journey.homeGreeting}
                  </h3>
                </div>
                <span className="px-2.5 py-1 border border-[#171717] bg-[#C4D98B] text-xs font-mono font-bold">
                  {journey.tutorInteraction.independentOutcome}
                </span>
              </div>

              <div className="grid md:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 border border-[#171717] bg-[#F5F1E8] space-y-1.5">
                  <p className="font-graphic font-bold uppercase">
                    1. Schoolwork Upload &amp; Extraction
                  </p>
                  <p className="font-mono text-[11px]">
                    {journey.uploadedMaterial.filename} ({journey.uploadedMaterial.pageCount} pages · Due {journey.uploadedMaterial.assessmentDate})
                  </p>
                  <p>
                    <strong>Method/Rubric:</strong>{" "}
                    {journey.uploadedMaterial.extractedTeacherMethodOrRubric}
                  </p>
                  <p className="text-[#4A4A46]">
                    {journey.uploadedMaterial.uncertaintyConfirmed}
                  </p>
                </div>

                <div className="p-3.5 border border-[#171717] bg-[#F5F1E8] space-y-1.5">
                  <p className="font-graphic font-bold uppercase">
                    2. Misconception &amp; Alternative Explanation
                  </p>
                  <p>
                    <strong>Student attempt:</strong> &ldquo;
                    {journey.tutorInteraction.studentReasoningAttempt}&rdquo;
                  </p>
                  <p>
                    <strong>Identified:</strong>{" "}
                    {journey.tutorInteraction.misconceptionIdentified}
                  </p>
                  <p>
                    <strong>New angle:</strong>{" "}
                    {journey.tutorInteraction.alternativeExplanation}
                  </p>
                </div>

                <div className="p-3.5 border border-[#171717] bg-[#F5F1E8] space-y-1.5">
                  <p className="font-graphic font-bold uppercase">
                    3. Independent Check &amp; Session Review
                  </p>
                  <p>
                    <strong>Independent answer:</strong> &ldquo;
                    {journey.tutorInteraction.independentStudentResponse}&rdquo;
                  </p>
                  <p>
                    <strong>What clicked:</strong> {journey.sessionReview.whatClicked}
                  </p>
                  <p>
                    <strong>Student feedback:</strong> &ldquo;
                    {journey.sessionReview.studentFeedback}&rdquo;
                  </p>
                </div>
              </div>
            </div>

            <VoiceTutorConsole
              tutorName={journey.tutorName}
              subject={journey.subject}
              initialPrompt={journey.tutorInteraction.tutorOpening}
              visualApproach={tutorApproach}
            />

            {journey.subject === "mathematics" ? (
              <InteractiveMathsWorkspace
                ageBand={journey.ageBand}
                teacherMethodNote={
                  journey.uploadedMaterial.extractedTeacherMethodOrRubric
                }
              />
            ) : (
              <InteractiveEnglishWorkspace ageBand={journey.ageBand} />
            )}
          </div>
        )}

        {perspective === "guardian" && (
          <div className="border-2 border-[#171717] bg-[#FFFDF8] p-6 space-y-4">
            <p className="text-xs font-mono uppercase text-[#4A4A46]">
              Guardian View · {journey.guardianName} → {journey.studentName} ({journey.nzYear})
            </p>
            <h3 className="font-editorial text-3xl text-[#171717]">
              Guardian Summary for {journey.studentName}
            </h3>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 border border-[#171717] bg-[#F5F1E8]">
                <p className="font-graphic font-bold text-xs uppercase mb-1">
                  Learning Overview
                </p>
                <p>{journey.guardianProgressSummary.overview}</p>
              </div>
              <div className="p-4 border border-[#171717] bg-[#C4D98B]">
                <p className="font-graphic font-bold text-xs uppercase mb-1">
                  Independent vs Assisted Understanding
                </p>
                <p>{journey.guardianProgressSummary.independentVsAssisted}</p>
              </div>
              <div className="p-4 border border-[#171717] bg-[#F5F1E8]">
                <p className="font-graphic font-bold text-xs uppercase mb-1">
                  Retention Progress
                </p>
                <p>{journey.guardianProgressSummary.retentionNote}</p>
              </div>
              <div className="p-4 border border-[#171717] bg-[#FBE34D]">
                <p className="font-graphic font-bold text-xs uppercase mb-1">
                  Optional Home Support
                </p>
                <p>{journey.guardianProgressSummary.suggestedHomeSupport}</p>
              </div>
            </div>
          </div>
        )}

        {perspective === "admin" && (
          <div className="border-2 border-[#171717] bg-[#FFFDF8] p-6 space-y-4">
            <h3 className="font-editorial text-3xl text-[#171717]">
              Experimental Pedagogy Research Register (Proposed Only — Inactive in Tutoring)
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              {EXPERIMENTAL_PEDAGOGY_RESEARCH_REGISTER.map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 border border-[#171717] bg-[#F5F1E8] space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="font-graphic text-sm">
                      {entry.title}
                    </strong>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#171717] text-[#F5F1E8]">
                      {entry.evidenceTier}
                    </span>
                  </div>
                  <p>{entry.researchHypothesis}</p>
                  <p className="text-[#4A4A46]">
                    <strong>Limitations:</strong> {entry.evidenceLimitations}
                  </p>
                  <p className="font-mono text-[10px] text-[#FF382C]">
                    Status: {entry.currentResearchStatus} (Active tutoring: FALSE)
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
