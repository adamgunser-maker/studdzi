"use client";

import React, { useState } from "react";
import { BookOpen, CheckCircle2, Highlighter, PenLine, Sparkles } from "lucide-react";
import { DETERMINISTIC_VISUAL_EXAMPLES } from "@/modules/visual-tools/tool-registry";
import {
  evaluateEnglishRubricResponse,
  type EnglishRubricEvaluationResult,
} from "@/modules/english-intelligence/rubric-evaluator";

type EnglishTab = "reading" | "writing" | "vocabulary";

interface InteractiveEnglishWorkspaceProps {
  initialTab?: EnglishTab;
  ageBand?: "8-9" | "10-11" | "12-13";
}

export function InteractiveEnglishWorkspace({
  initialTab = "reading",
  ageBand = "10-11",
}: InteractiveEnglishWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<EnglishTab>(initialTab);
  const reading = DETERMINISTIC_VISUAL_EXAMPLES.englishReading;
  const writing = DETERMINISTIC_VISUAL_EXAMPLES.englishWriting;

  const [highlightedIndices, setHighlightedIndices] = useState<number[]>([3]);
  const [inferenceAnswer, setInferenceAnswer] = useState(
    "Tane knows the jetty well because he can count fourteen paces to the mooring post even without a torch."
  );
  const [readingResult, setReadingResult] = useState<EnglishRubricEvaluationResult | null>(null);

  const [draftText, setDraftText] = useState(
    ageBand === "8-9"
      ? "Our school should plant native flax because it shelters birds from the wind."
      : "Planting native harakeke along the southern fence would shelter students from winter southerlies while giving tūī a reliable nectar source. Because the field is exposed every term, this natural windbreak benefits both classes and local wildlife."
  );
  const [writingResult, setWritingResult] = useState<EnglishRubricEvaluationResult | null>(null);

  function toggleHighlight(idx: number) {
    setHighlightedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  }

  function runReadingRubricCheck() {
    const selectedQuotes = highlightedIndices
      .map((i) => reading.sentences[i])
      .filter(Boolean);
    const res = evaluateEnglishRubricResponse({
      domain: "READING_COMPREHENSION",
      ageSubBand: ageBand,
      taskPrompt: reading.prompt,
      teacherMethodOrCriteria:
        "Accept any logical interpretation supported by specific text clues.",
      studentResponse: `${inferenceAnswer}\nEvidence: ${selectedQuotes.join(" ")}`,
      rubric: [
        {
          criterionKey: "clarity",
          label: "Clear inference in student's own words",
          maxPoints: 3,
          teacherGuidance: "Student explains inference clearly.",
          acceptedEvidenceKeywords: ["jetty", "knows", "habit", "paces", "torch", "latch"],
          allowsMultipleValidAnswers: true,
        },
        {
          criterionKey: "evidence",
          label: "Grounded in specific passage evidence",
          maxPoints: 3,
          teacherGuidance: "Cites a concrete detail from the passage.",
          acceptedEvidenceKeywords: ["fourteen", "latch", "tide chart", "dark", "mooring"],
          allowsMultipleValidAnswers: true,
        },
      ],
    });
    setReadingResult(res);
  }

  function runWritingRubricCheck() {
    const res = evaluateEnglishRubricResponse({
      domain: "SENTENCE_AND_PARAGRAPH_STRUCTURE",
      ageSubBand: ageBand,
      taskPrompt: writing.prompt,
      teacherMethodOrCriteria:
        "PEEL rubric — encourage student-authored revision; never rewrite assessed work for the student.",
      studentResponse: draftText,
      rubric: [
        {
          criterionKey: "point",
          label: "Clear Point stating your position",
          maxPoints: 3,
          teacherGuidance: "States a clear position.",
          acceptedEvidenceKeywords: ["flax", "harakeke", "plant", "school"],
          allowsMultipleValidAnswers: true,
        },
        {
          criterionKey: "evidence",
          label: "Specific Evidence & explanation",
          maxPoints: 4,
          teacherGuidance: "Connects concrete benefit to students or wildlife.",
          acceptedEvidenceKeywords: ["shelter", "wind", "birds", "tūī", "southerlies", "wildlife"],
          allowsMultipleValidAnswers: true,
        },
        {
          criterionKey: "punctuation_and_sentences",
          label: "Accurate sentence boundaries & punctuation",
          maxPoints: 3,
          teacherGuidance: "Clear full stops and capitals.",
          acceptedEvidenceKeywords: ["because", "while", "therefore"],
          allowsMultipleValidAnswers: true,
        },
      ],
    });
    setWritingResult(res);
  }

  return (
    <section
      aria-label="Interactive English Workspace"
      className="border-2 border-[#171717] bg-[#FFFDF8]"
    >
      {/* Subject Band Header — Tomato Red dominant field */}
      <div className="bg-[#FF382C] text-[#F5F1E8] border-b-2 border-[#171717] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider font-semibold">
            English Workspace · Rubric-Based Multi-Interpretation Engine · Age Band {ageBand}
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl leading-tight mt-0.5">
            Reading, Evidence & Writing Studio
          </h2>
        </div>
        <span className="px-3 py-1.5 border-2 border-[#171717] bg-[#F5B9D3] text-[#171717] text-xs font-graphic font-bold self-start sm:self-center">
          Student-Authored Only
        </span>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="English learning tools"
        className="px-5 pt-4 flex flex-wrap gap-2 border-b border-[#DDD6C7] pb-3"
      >
        {(
          [
            ["reading", "Reading & Evidence"],
            ["writing", "Draft & PEEL Rubric"],
            ["vocabulary", "Vocabulary & Sentences"],
          ] as [EnglishTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`px-3.5 py-2 text-xs font-graphic font-semibold border-2 cursor-pointer min-h-[40px] ${
              activeTab === id
                ? "bg-[#171717] text-[#F5F1E8] border-[#171717]"
                : "bg-[#FFFDF8] text-[#171717] border-[#171717]/30 hover:border-[#171717]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {activeTab === "reading" && (
          <div className="space-y-5">
            <div className="p-5 border-2 border-[#171717] bg-[#F5F1E8] space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-editorial text-2xl text-[#171717] flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  {reading.passageTitle}
                </h3>
                <span className="text-xs font-mono text-[#4A4A46] inline-flex items-center gap-1">
                  <Highlighter className="w-3.5 h-3.5" />
                  Click or press Enter on any sentence to highlight evidence
                </span>
              </div>
              <div className="space-y-2 text-base leading-relaxed">
                {reading.sentences.map((sentence, idx) => {
                  const selected = highlightedIndices.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleHighlight(idx)}
                      aria-pressed={selected}
                      className={`block w-full text-left px-3 py-2 border transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#FBE34D] border-[#171717] font-medium"
                          : "bg-[#FFFDF8] border-transparent hover:border-[#171717]/40"
                      }`}
                    >
                      <span className="font-mono text-xs mr-2 text-[#4A4A46]">
                        [{idx + 1}]
                      </span>
                      {sentence}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="english-inference-input"
                className="block text-sm font-graphic font-bold"
              >
                {reading.prompt}
              </label>
              <p className="text-xs text-[#4A4A46]">
                {reading.multipleValidAnswersNote}
              </p>
              <textarea
                id="english-inference-input"
                rows={3}
                value={inferenceAnswer}
                onChange={(e) => setInferenceAnswer(e.target.value)}
                className="w-full p-3 border-2 border-[#171717] bg-[#FFFDF8] text-sm leading-relaxed"
              />
              <button
                type="button"
                onClick={runReadingRubricCheck}
                className="inline-flex items-center gap-2 px-4 py-2.5 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-xs font-graphic font-bold hover:bg-[#FF382C] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Check Against Teacher Rubric
              </button>
            </div>

            {readingResult && (
              <div className="p-4 border-2 border-[#171717] bg-[#F5F1E8] space-y-2 text-sm">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <strong className="font-graphic">
                    Constructive Rubric Feedback ({readingResult.overallBand})
                  </strong>
                  <span className="text-xs font-mono px-2 py-0.5 bg-[#FFFDF8] border border-[#171717]">
                    Multiple valid interpretations honoured
                  </span>
                </div>
                <p className="text-xs text-[#171717]">
                  <strong>Feedback:</strong> {readingResult.constructiveFeedback}
                </p>
                <p className="text-xs text-[#4A4A46]">
                  <strong>Next step:</strong> {readingResult.nextStepSuggestion}
                </p>
                {readingResult.uncertaintyFlagged && (
                  <p className="text-xs font-mono text-[#FF382C]">
                    Uncertainty noted — recommended for teacher or guardian review rather than automated grading.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "writing" && (
          <div className="space-y-5">
            <div className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-2.5">
                <label
                  htmlFor="english-draft-box"
                  className="block text-sm font-graphic font-bold flex items-center gap-1.5"
                >
                  <PenLine className="w-4 h-4" />
                  Your Draft ({writing.title})
                </label>
                <p className="text-xs text-[#4A4A46]">{writing.prompt}</p>
                <textarea
                  id="english-draft-box"
                  rows={6}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  className="w-full p-4 border-2 border-[#171717] bg-[#FFFDF8] text-base leading-relaxed"
                />
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-mono text-[#4A4A46]">
                    {draftText.trim().split(/\s+/).filter(Boolean).length} words · Studdzi gives revision feedback and never writes assessed work for you.
                  </span>
                  <button
                    type="button"
                    onClick={runWritingRubricCheck}
                    className="px-4 py-2 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-xs font-graphic font-bold hover:bg-[#FF382C] cursor-pointer"
                  >
                    Get Constructive Feedback
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 p-4 border-2 border-[#171717] bg-[#F5F1E8] space-y-3">
                <h3 className="font-graphic font-bold text-sm uppercase tracking-wider">
                  Teacher Marking Criteria
                </h3>
                <ul className="space-y-2 text-xs">
                  {writing.rubricCriteria.map((c) => (
                    <li key={c} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#171717]" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {writingResult && (
              <div className="p-4 border-2 border-[#171717] bg-[#F5B9D3]/45 space-y-2 text-sm">
                <strong className="font-graphic">
                  Revision Feedback ({writingResult.overallBand})
                </strong>
                <p className="text-xs">
                  <strong>Feedback:</strong> {writingResult.constructiveFeedback}
                </p>
                <p className="text-xs">
                  <strong>Try next:</strong> {writingResult.nextStepSuggestion}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === "vocabulary" && (
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              {
                word: "southerly",
                context: "before the southerly gust rattled the boatshed roof",
                question: "Why does the author choose 'rattled' instead of 'hit'?",
              },
              {
                word: "harakeke",
                context: "Planting native harakeke along the southern fence",
                question: "How does naming a specific NZ plant strengthen persuasive writing?",
              },
            ].map((item) => (
              <div
                key={item.word}
                className="p-4 border-2 border-[#171717] bg-[#F5F1E8] space-y-2"
              >
                <span className="font-editorial text-2xl text-[#171717]">
                  {item.word}
                </span>
                <p className="text-xs italic text-[#4A4A46]">&ldquo;{item.context}&rdquo;</p>
                <p className="text-xs font-medium text-[#171717]">{item.question}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
