"use client";

import React, { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Camera,
  CheckCircle2,
  Crop,
  FileStack,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { TutorCharacter } from "@/components/brand/TutorCharacter";
import type { WorkingsReviewResult } from "@/modules/tutor/progressive-hint-engine";

type UploadWorkflow = "learn" | "workings" | null;

interface StagedPage {
  id: string;
  fileName: string;
  previewUrl: string | null;
  cropMode: "full" | "auto-margins" | "tight";
  qualityStatus: "clear" | "check-lighting";
  uncertainNote: string | null;
  confirmedByUser: boolean;
}

export function EditorialUploadClient() {
  const [workflow, setWorkflow] = useState<UploadWorkflow>(null);
  const [pages, setPages] = useState<StagedPage[]>([]);
  const [workingsNotes, setWorkingsNotes] = useState("");
  const [reviewResult, setReviewResult] = useState<WorkingsReviewResult | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function openWorkflow(next: "learn" | "workings") {
    setWorkflow(next);
    setReviewResult(null);
    setStatusMessage(null);
  }

  function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const newPages: StagedPage[] = files.map((file, i) => {
      const isImage = file.type.startsWith("image/");
      const smallFile = file.size < 18000;
      return {
        id: `${Date.now()}-${i}-${file.name}`,
        fileName: file.name,
        previewUrl: isImage ? URL.createObjectURL(file) : null,
        cropMode: "auto-margins",
        qualityStatus: smallFile ? "check-lighting" : "clear",
        uncertainNote: smallFile
          ? "Low image resolution detected — please confirm the text or retake in brighter light before we use it."
          : null,
        confirmedByUser: !smallFile,
      };
    });

    setPages((prev) => [...prev, ...newPages]);
    e.target.value = "";
  }

  function movePage(index: number, delta: -1 | 1) {
    setPages((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  }

  function cycleCrop(id: string) {
    setPages((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              cropMode:
                p.cropMode === "auto-margins"
                  ? "tight"
                  : p.cropMode === "tight"
                  ? "full"
                  : "auto-margins",
            }
          : p
      )
    );
  }

  function confirmPage(id: string) {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, confirmedByUser: true } : p))
    );
  }

  function removePage(id: string) {
    setPages((prev) => prev.filter((p) => p.id !== id));
  }

  const hasUnconfirmed = pages.some((p) => !p.confirmedByUser);

  async function handleSubmitWorkingsReview() {
    if (hasUnconfirmed) {
      setStatusMessage(
        "Please review and confirm any flagged pages before submitting — we never auto-approve uncertain pages."
      );
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/study/workings-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: "maths-3-8-decimal-pct",
          subject: "mathematics",
          submissionModality: "paper_photo",
          extractedWorkingsText: workingsNotes,
          imageConfidence: pages.some((p) => p.qualityStatus === "check-lighting")
            ? 0.65
            : 0.94,
        }),
      });
      const result: WorkingsReviewResult = await res.json();
      setReviewResult(result);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="w-full bg-[#F8F5ED] text-[#111111]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 sm:py-12 space-y-10">
        {/* Main 3-column editorial layout matching 08-upload.png */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Supporting Tutor Character */}
          <div className="lg:col-span-3 lg:border-r lg:border-[#111111]/25 lg:pr-6 flex flex-col items-center lg:items-start gap-3">
            <TutorCharacter
              state={
                reviewResult
                  ? reviewResult.category === "CORRECT_ANSWER_AND_METHOD"
                    ? "celebrating"
                    : "encouraging"
                  : workflow
                  ? "listening"
                  : "explaining"
              }
              size="md"
            />
            <p className="text-xs text-[#4A4A46] leading-relaxed text-center lg:text-left">
              Private sandbox upload. Uncertain handwriting or teacher methods
              always ask for your confirmation first.
            </p>
          </div>

          {/* TWO DIFFERENTIATED WORKFLOWS */}
          <div className="lg:col-span-9 grid md:grid-cols-2 gap-8">
            {/* Workflow 1: Upload something to learn. */}
            <div className="space-y-4 md:border-r md:border-[#111111]/25 md:pr-8 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="bg-[#EFEAE0] p-4 border border-[#111111]/15 text-xs space-y-1.5">
                  <p className="font-bold uppercase tracking-wider text-[#111111]/70">
                    Class materials
                  </p>
                  <p className="font-editorial text-xl text-[#111111]">
                    Year 6–8 Maths &amp; English Revision
                  </p>
                  <p className="text-[#4A4A46]">
                    Worksheets · Booklets · Assessment dates · Class notes
                  </p>
                </div>
                <h2 className="font-editorial text-3xl sm:text-4xl leading-[0.98] text-[#111111]">
                  Upload something to learn.
                </h2>
                <p className="text-sm text-[#111111]/80 leading-relaxed">
                  Revision booklets, worksheets, class notes or assessment
                  instructions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openWorkflow("learn")}
                className="w-full inline-flex items-center justify-between gap-4 px-6 py-4 bg-[#111111] text-[#F8F5ED] text-sm sm:text-base font-semibold hover:opacity-85 transition-opacity cursor-pointer"
              >
                <span>Upload to learn</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Workflow 2: Upload my workings. */}
            <div className="space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="bg-[#EFEAE0] p-4 border border-[#111111]/15 text-xs space-y-1.5">
                  <p className="font-bold uppercase tracking-wider text-[#111111]/70">
                    Handwritten workings
                  </p>
                  <p className="font-mono text-sm text-[#111111]">
                    3/8 = 0.375 · 0.375 × 100 = 37.5%
                  </p>
                  <p className="text-[#4A4A46]">
                    Paper exercises · Method check · Step-by-step feedback
                  </p>
                </div>
                <h2 className="font-editorial text-3xl sm:text-4xl leading-[0.98] text-[#111111]">
                  Upload my workings.
                </h2>
                <p className="text-sm text-[#111111]/80 leading-relaxed">
                  Show your working out so we can check your method, give
                  feedback and help you improve.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openWorkflow("workings")}
                className="w-full inline-flex items-center justify-between gap-4 px-6 py-4 bg-[#111111] text-[#F8F5ED] text-sm sm:text-base font-semibold hover:opacity-85 transition-opacity cursor-pointer"
              >
                <span>Upload my workings</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* ACTIVE MULTI-PAGE CAPTURE, REORDER, CROP & QUALITY REVIEW TRAY */}
        {workflow && (
          <div className="bg-[#FFFDF8] border border-[#111111] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#111111]/15 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#111111]/70">
                  {workflow === "learn"
                    ? "Workflow 1 · Upload something to learn"
                    : "Workflow 2 · Upload my workings"}
                </p>
                <h3 className="font-editorial text-2xl text-[#111111]">
                  {workflow === "learn"
                    ? "Add pages from your booklet or worksheet"
                    : "Photograph or select your handwritten workings"}
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf"
                  capture="environment"
                  multiple
                  onChange={handleFilesSelected}
                  className="sr-only"
                  aria-label="Take photos or select files"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-[#F8F5ED] text-xs font-semibold cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Take photo or choose files
                </button>
              </div>
            </div>

            {/* Staged pages list with reorder, crop, quality check, and confirmation */}
            {pages.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#111111]">
                  Staged pages ({pages.length}) — reorder or adjust crop any time:
                </p>
                <ul className="space-y-3">
                  {pages.map((page, index) => (
                    <li
                      key={page.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-[#F8F5ED] border border-[#111111]/20"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 bg-[#40C9C6] text-[#111111] text-xs font-bold flex items-center justify-center shrink-0">
                          {index + 1}
                        </span>
                        {page.previewUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={page.previewUrl}
                            alt={`Page ${index + 1} preview`}
                            className="w-12 h-12 object-cover border border-[#111111]/20 shrink-0"
                          />
                        )}
                        <div className="text-xs space-y-0.5">
                          <p className="font-semibold text-[#111111]">
                            {page.fileName}
                          </p>
                          <p className="text-[#4A4A46]">
                            Crop: {page.cropMode} · Quality:{" "}
                            {page.qualityStatus === "clear"
                              ? "Clear"
                              : "Check lighting / clarity"}
                          </p>
                          {page.uncertainNote && (
                            <p className="text-[#111111] font-medium">
                              {page.uncertainNote}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => movePage(index, -1)}
                          disabled={index === 0}
                          aria-label="Move page earlier"
                          className="p-1.5 border border-[#111111]/30 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePage(index, 1)}
                          disabled={index === pages.length - 1}
                          aria-label="Move page later"
                          className="p-1.5 border border-[#111111]/30 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => cycleCrop(page.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#111111]/30 cursor-pointer"
                        >
                          <Crop className="w-3.5 h-3.5" />
                          Crop
                        </button>
                        {!page.confirmedByUser && (
                          <button
                            type="button"
                            onClick={() => confirmPage(page.id)}
                            className="px-2.5 py-1.5 bg-[#FBE34D] text-[#111111] font-semibold cursor-pointer"
                          >
                            Confirm readable
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removePage(page.id)}
                          aria-label="Remove or retake page"
                          className="p-1.5 border border-[#111111]/30 text-[#111111] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {workflow === "workings" ? (
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-[#111111]">
                  Confirm what your handwritten workings show so we can review
                  your method accurately:
                </label>
                <textarea
                  rows={3}
                  value={workingsNotes}
                  onChange={(e) => setWorkingsNotes(e.target.value)}
                  placeholder="Example: 3 ÷ 8 = 0.375, 0.375 × 100 = 37.5%"
                  className="w-full border border-[#111111] bg-[#F8F5ED] p-3 text-sm"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitWorkingsReview}
                    className="px-5 py-3 bg-[#111111] text-[#F8F5ED] text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? "Checking workings..." : "Review my workings"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPages([]);
                      setWorkingsNotes("");
                      setReviewResult(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs underline cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>
                {reviewResult && (
                  <div className="p-4 bg-[#FBE34D] text-[#111111] text-sm space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {reviewResult.performanceMode === "INDEPENDENT"
                        ? "Independent method review"
                        : "Assisted method review"}
                    </p>
                    <p>{reviewResult.feedbackText}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#4A4A46]">
                Use the curriculum extraction &amp; teacher-method approval panel
                below to save uploaded revision booklets into your study plan.
                Uncertain extracted items always require your confirmation first.
              </p>
            )}

            {statusMessage && (
              <p className="text-xs font-semibold text-[#111111] bg-[#FBE34D] px-3 py-2">
                {statusMessage}
              </p>
            )}
          </div>
        )}

        {/* 5-ITEM CAPABILITY STRIP (Matches 08-upload.png) */}
        <div className="pt-6 border-t border-[#111111]/20 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 text-xs sm:text-sm font-medium text-[#111111]">
          <div className="flex items-center gap-3">
            <Camera className="w-5 h-5 shrink-0" />
            <span>Take photos or upload files</span>
          </div>
          <div className="flex items-center gap-3">
            <FileStack className="w-5 h-5 shrink-0" />
            <span>Add multiple pages</span>
          </div>
          <div className="flex items-center gap-3">
            <Crop className="w-5 h-5 shrink-0" />
            <span>Auto-crop and order</span>
          </div>
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 shrink-0" />
            <span>Reads and organises your work</span>
          </div>
          <div className="flex items-center gap-3">
            <Target className="w-5 h-5 shrink-0" />
            <span>Builds a personalised plan</span>
          </div>
        </div>
      </div>
    </section>
  );
}
