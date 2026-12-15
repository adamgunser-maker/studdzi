"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  HelpCircle,
  Sparkles,
  Trash2,
} from "lucide-react";

interface SubjectOption {
  id: string;
  name: string;
  code: string;
}

interface OverviewData {
  resources: Array<{
    id: string;
    title: string;
    resourceType: string;
    processingStatus: string;
    trustLevel: string;
    pageCount: number;
    quarantineReason: string | null;
    pages: Array<{
      id: string;
      pageNumber: number;
      label: string | null;
      extractedContents: Array<{
        id: string;
        extractionMethod: string;
        rawExtractedText: string;
        correctedText: string | null;
        isManuallyCorrected: boolean;
        confidenceScore: number;
        flaggedItemsJson: Array<{ kind: string; message: string }>;
      }>;
    }>;
  }>;
  objectives: Array<{ id: string; code: string; title: string; strand: string }>;
  methods: Array<{
    id: string;
    topicName: string;
    methodName: string;
    methodDescription: string;
    requiredWorkingStepsJson: string[];
    prohibitedAlternativesJson: string[];
    origin: string;
    confirmedByKind: string;
    sourcePageNumber: number | null;
  }>;
  terminology: Array<{
    id: string;
    term: string;
    expectedDefinition: string;
    sourcePageNumber: number | null;
  }>;
  rubrics: Array<{
    id: string;
    title: string;
    totalMarks: number | null;
    criteriaJson: Array<{ criterion: string; marks: string; workingRequired: string }>;
  }>;
  unresolvedQuestions: Array<{
    id: string;
    category: string;
    questionText: string;
    conflictingOptionsJson: string[];
    status: string;
    resolutionText: string | null;
    resolvedByKind: string;
    sourcePageNumber: number | null;
  }>;
  scopes: Array<{
    id: string;
    versionNumber: number;
    status: string;
    approvedAt: string | null;
    invalidatedReason: string | null;
  }>;
  assessments: Array<{
    id: string;
    title: string;
    dueDate: string;
    assessmentType: string;
  }>;
  plans: Array<{
    id: string;
    assessmentId: string;
    assessmentDate: string;
    availableStudyDays: number;
    rationaleSummary: string;
    sessions: Array<{
      id: string;
      scheduledDate: string;
      durationMinutes: number;
      sessionType: string;
      topicTitle: string;
      requiredMethodName: string | null;
      priorityRank: number;
      priorityReason: string;
      estimatedMastery: number;
      masteryKind: string;
    }>;
  }>;
}

export function ClassroomWorkspaceClient({
  studentProfileId,
  subjects,
}: {
  studentProfileId: string;
  subjects: SubjectOption[];
}) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [tab, setTab] = useState<"upload" | "review" | "plan">("upload");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    kind: "ok" | "warn" | "error";
    text: string;
  } | null>(null);

  // Upload states
  const [title, setTitle] = useState("");
  const [resourceType, setResourceType] = useState("REVISION_BOOKLET");
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [manualNotes, setManualNotes] = useState("");

  // Correction & clarification states
  const [editingContentId, setEditingContentId] = useState<string | null>(null);
  const [editedText, setEditedText] = useState("");
  const [resolutionDrafts, setResolutionDrafts] = useState<Record<string, string>>({});
  const [selectedAssessmentId, setSelectedAssessmentId] = useState("");
  const [customDueDate, setCustomDueDate] = useState("");

  const loadOverview = useCallback(async () => {
    if (!subjectId) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/classroom/resources?studentProfileId=${encodeURIComponent(
          studentProfileId
        )}&subjectId=${encodeURIComponent(subjectId)}`
      );
      if (res.ok) {
        const data = (await res.json()) as OverviewData;
        setOverview(data);
        if (data.assessments.length > 0 && !selectedAssessmentId) {
          setSelectedAssessmentId(data.assessments[0].id);
          setCustomDueDate(data.assessments[0].dueDate.slice(0, 10));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [studentProfileId, subjectId, selectedAssessmentId]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handleFileUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFiles || selectedFiles.length === 0) return;
    setBusy(true);
    setNotice(null);
    try {
      const form = new FormData();
      form.append("studentProfileId", studentProfileId);
      form.append("subjectId", subjectId);
      form.append("title", title.trim() || selectedFiles[0].name);
      form.append("resourceType", resourceType);
      for (let i = 0; i < selectedFiles.length; i++) {
        form.append("files", selectedFiles[i]);
      }
      const res = await fetch("/api/classroom/resources", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ kind: "error", text: data.error ?? "Upload failed." });
        return;
      }
      setTitle("");
      setSelectedFiles(null);
      setNotice({
        kind: data.quarantined ? "warn" : "ok",
        text: data.quarantined
          ? `File was held back for safety: ${data.quarantineReason}`
          : `Processed ${data.extractionSummary?.pageCount ?? 1} page(s) and found ${data.analysisSummary?.objectives ?? 0} topic(s) and ${data.analysisSummary?.methods ?? 0} teacher method(s).`,
      });
      await loadOverview();
    } finally {
      setBusy(false);
    }
  }

  async function handleManualNotesSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualNotes.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/classroom/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "MANUAL_TEXT",
          studentProfileId,
          subjectId,
          title: title.trim() || "Teacher Class Notes",
          resourceType: "TEACHER_NOTES",
          textContent: manualNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ kind: "error", text: data.error ?? "Could not save notes." });
        return;
      }
      setManualNotes("");
      setTitle("");
      setNotice({
        kind: data.quarantined ? "warn" : "ok",
        text: data.quarantined
          ? `Notes held back for safety: ${data.quarantineReason}`
          : "Teacher notes saved and reviewed for key methods.",
      });
      await loadOverview();
    } finally {
      setBusy(false);
    }
  }

  async function handleLoadDemoBooklet() {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/classroom/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "DEMO_NZ_YEAR7_BOOKLET",
          studentProfileId,
          subjectId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({
          kind: "warn",
          text: data.error ?? "Could not load the sample booklet.",
        });
        return;
      }
      setNotice({
        kind: "ok",
        text: `Loaded the 12-page fictional NZ Year 7 Mathematics booklet! Found ${data.analysisSummary?.objectives ?? 0} learning objectives, ${data.analysisSummary?.methods ?? 0} teacher methods, and ${data.analysisSummary?.unresolvedQuestions ?? 0} question to clarify.`,
      });
      setTab("review");
      await loadOverview();
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteResource(resourceId: string) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/classroom/resources", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentProfileId, resourceId }),
      });
      if (res.ok) {
        setNotice({
          kind: "ok",
          text: "Resource removed along with its extracted notes. Any study scope that used it has been paused for re-approval.",
        });
        await loadOverview();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveCorrection(extractedContentId: string) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/classroom/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId,
          extractedContentId,
          correctedText: editedText,
          note: "Updated by learner/guardian in Classroom Workspace",
        }),
      });
      if (res.ok) {
        setEditingContentId(null);
        setNotice({
          kind: "ok",
          text: "Saved your correction while keeping the original text on record.",
        });
        await loadOverview();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleResolveQuestion(questionId: string, fallbackOption?: string) {
    const resolutionText = (resolutionDrafts[questionId] ?? fallbackOption ?? "").trim();
    if (resolutionText.length < 3) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/classroom/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId,
          questionId,
          resolutionText,
          createMethodName: resolutionText.slice(0, 80),
        }),
      });
      if (res.ok) {
        setNotice({
          kind: "ok",
          text: "Clarification saved! You can now approve your study scope.",
        });
        await loadOverview();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleApproveScope() {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/classroom/scope", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId,
          subjectId,
          assessmentId: selectedAssessmentId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ kind: "warn", text: data.error ?? "Scope could not be approved yet." });
        return;
      }
      setNotice({
        kind: "ok",
        text: `Study scope Version ${data.scope.versionNumber} approved! Now build your assessment preparation plan below.`,
      });
      await loadOverview();
    } finally {
      setBusy(false);
    }
  }

  async function handleGeneratePlan() {
    if (!selectedAssessmentId) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/classroom/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId,
          assessmentId: selectedAssessmentId,
          newAssessmentDate: customDueDate || undefined,
          maxSessionMinutes: 25,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ kind: "error", text: data.error ?? "Could not build study plan." });
        return;
      }
      setNotice({
        kind: "ok",
        text: `Created your study schedule with ${data.plan.sessions.length} short sessions tailored to your upcoming assessment date.`,
      });
      await loadOverview();
    } finally {
      setBusy(false);
    }
  }

  const openQuestionsCount =
    overview?.unresolvedQuestions.filter((q) => q.status === "OPEN").length ?? 0;
  const latestScope = overview?.scopes[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Subject Selector + Clean Step Tabs */}
      <div className="bg-white border border-[#E7E2D8] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-[#575B58] shrink-0">
            Subject:
          </label>
          <select
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setSelectedAssessmentId("");
            }}
            className="px-3.5 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm font-medium text-[#181A19]"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "upload", label: "1. Add Materials", icon: FileUp },
            {
              id: "review",
              label: `2. Topics & Methods${openQuestionsCount > 0 ? ` (${openQuestionsCount})` : ""}`,
              icon: BookOpen,
            },
            { id: "plan", label: "3. Scope & Study Plan", icon: Calendar },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as "upload" | "review" | "plan")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1E4D45] text-white"
                    : "bg-[#FAF8F4] text-[#575B58] border border-[#E7E2D8] hover:bg-[#EAF2EF]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div
          className={`p-4 rounded-xl text-sm flex items-start gap-2.5 ${
            notice.kind === "ok"
              ? "bg-[#EAF2EF] border border-[#1E4D45]/25 text-[#1E4D45]"
              : notice.kind === "warn"
                ? "bg-[#FBF3E4] border border-[#E7D3B0] text-[#8A5A20]"
                : "bg-red-50 border border-red-200 text-red-800"
          }`}
        >
          {notice.kind === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* TAB 1: UPLOAD & PAGES */}
      {tab === "upload" && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-5">
            {/* One-Click Reproducible NZ Year 7 Demo */}
            <div className="bg-[#EAF2EF] border border-[#1E4D45]/20 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1E4D45]">
                <Sparkles className="w-4 h-4" />
                Try the Sample 12-Page Revision Booklet
              </div>
              <p className="text-xs text-[#2B4742] leading-relaxed">
                Load our original, fictional New Zealand Year 7 Mathematics
                revision booklet (12 pages) to try the full workflow: extract
                pages, spot teacher methods, clarify one unclear instruction,
                approve your study scope, and build a revision schedule.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleLoadDemoBooklet}
                className="px-4 py-2 rounded-xl bg-[#1E4D45] text-white text-xs font-medium hover:bg-[#163B35] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {busy ? "Processing booklet..." : "Load 12-Page Maths Demo Booklet"}
              </button>
            </div>

            {/* File / Multi-Page Photo Upload */}
            <form
              onSubmit={handleFileUpload}
              className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-serif text-xl font-medium text-[#181A19]">
                Upload Files or Workbook Pages
              </h2>
              <p className="text-xs text-[#575B58]">
                Supports PDFs, plain text notes, and JPEG/PNG page photos. Keep
                uploads synthetic—do not upload real personal schoolwork.
              </p>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Material title (e.g. Term 4 Revision)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
                />
                <select
                  value={resourceType}
                  onChange={(e) => setResourceType(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
                >
                  <option value="REVISION_BOOKLET">Revision Booklet</option>
                  <option value="WORKSHEET">Worksheet / Workbook Pages</option>
                  <option value="TEACHER_NOTES">Teacher Instructions</option>
                  <option value="SYLLABUS">Assessment Outline</option>
                </select>
              </div>

              <input
                type="file"
                multiple
                accept=".pdf,.txt,.png,.jpg,.jpeg"
                onChange={(e) => setSelectedFiles(e.target.files)}
                className="block w-full text-xs text-[#575B58] file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-[#EAF2EF] file:text-[#1E4D45] file:font-medium cursor-pointer"
              />

              <button
                type="submit"
                disabled={busy || !selectedFiles || selectedFiles.length === 0}
                className="w-full py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35] disabled:opacity-50 transition-colors cursor-pointer"
              >
                Upload & Extract Materials
              </button>
            </form>

            {/* Manual Teacher Instructions */}
            <form
              onSubmit={handleManualNotesSubmit}
              className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-3"
            >
              <h2 className="font-serif text-lg font-medium text-[#181A19]">
                Or Type Teacher Instructions
              </h2>
              <textarea
                rows={4}
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                placeholder="Example:&#10;Teacher Method: Standard Long Division&#10;Required Working: Show every subtraction step&#10;Do Not Use: Calculator shortcut"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
              />
              <button
                type="submit"
                disabled={busy || !manualNotes.trim()}
                className="px-4 py-2 rounded-xl border border-[#1E4D45] text-[#1E4D45] text-xs font-medium hover:bg-[#EAF2EF] disabled:opacity-50 cursor-pointer"
              >
                Save Teacher Notes
              </button>
            </form>
          </div>

          {/* Uploaded Materials & Page Extraction Status */}
          <div className="lg:col-span-6 bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-[#181A19]">
              Your Classroom Materials ({overview?.resources.length ?? 0})
            </h2>
            {loading && !overview ? (
              <p className="text-xs text-[#575B58]">Loading materials...</p>
            ) : !overview || overview.resources.length === 0 ? (
              <p className="text-xs text-[#575B58]">
                No materials added yet. Upload a file or try the 12-page Maths
                Demo Booklet on the left.
              </p>
            ) : (
              <div className="space-y-4">
                {overview.resources.map((res) => (
                  <div
                    key={res.id}
                    className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#181A19]">
                          {res.title}
                        </p>
                        <p className="text-xs text-[#575B58]">
                          {res.pageCount} page(s) · Status: {res.processingStatus}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteResource(res.id)}
                        className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                        title="Delete resource and clear extracted notes"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {res.quarantineReason && (
                      <p className="text-xs text-red-700 bg-red-50 p-2.5 rounded-lg">
                        Held for safety: {res.quarantineReason}
                      </p>
                    )}

                    {res.pages.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-[#E7E2D8]">
                        {res.pages.slice(0, 4).map((p) => {
                          const content = p.extractedContents[0];
                          const isEditing =
                            content && editingContentId === content.id;
                          return (
                            <div
                              key={p.id}
                              className="p-2.5 rounded-lg bg-white border border-[#E7E2D8] space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-medium text-[#181A19]">
                                  Page {p.pageNumber}
                                </span>
                                {content && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingContentId(content.id);
                                      setEditedText(
                                        content.correctedText ??
                                          content.rawExtractedText
                                      );
                                    }}
                                    className="text-[11px] text-[#1E4D45] hover:underline cursor-pointer"
                                  >
                                    {content.isManuallyCorrected
                                      ? "Corrected · Edit"
                                      : "Edit text"}
                                  </button>
                                )}
                              </div>
                              {isEditing ? (
                                <div className="space-y-2">
                                  <textarea
                                    rows={3}
                                    value={editedText}
                                    onChange={(e) =>
                                      setEditedText(e.target.value)
                                    }
                                    className="w-full p-2 text-xs rounded-lg border border-[#E7E2D8]"
                                  />
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSaveCorrection(content.id)
                                      }
                                      className="px-3 py-1 rounded-lg bg-[#1E4D45] text-white text-xs cursor-pointer"
                                    >
                                      Save Correction
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingContentId(null)}
                                      className="px-3 py-1 rounded-lg border border-[#E7E2D8] text-xs cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-[11px] text-[#575B58] line-clamp-2">
                                  {content?.correctedText ??
                                    content?.rawExtractedText ??
                                    "Waiting for extraction..."}
                                </p>
                              )}
                            </div>
                          );
                        })}
                        {res.pages.length > 4 && (
                          <p className="text-[11px] text-[#575B58]">
                            + {res.pages.length - 4} more page(s) extracted
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TOPICS, TEACHER METHODS & CLARIFICATIONS */}
      {tab === "review" && overview && (
        <div className="space-y-6">
          {/* Open Clarification Questions */}
          {overview.unresolvedQuestions.length > 0 && (
            <section className="bg-[#FBF3E4] border border-[#E7D3B0] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#8A5A20]">
                <HelpCircle className="w-4 h-4" />
                Quick Check: Clarify Unclear Class Instructions
              </div>
              <div className="space-y-3">
                {overview.unresolvedQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="bg-white border border-[#E7D3B0] rounded-xl p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-[#181A19]">{q.questionText}</p>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-[#FAF8F4] text-[#575B58] shrink-0">
                        {q.status}
                      </span>
                    </div>
                    {q.status === "OPEN" ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          {(q.conflictingOptionsJson ?? []).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              disabled={busy}
                              onClick={() => handleResolveQuestion(q.id, opt)}
                              className="px-3 py-1.5 rounded-lg bg-[#EAF2EF] text-[#1E4D45] text-xs font-medium hover:bg-[#1E4D45] hover:text-white transition-colors cursor-pointer"
                            >
                              Use: {opt}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Or type what your teacher asked for..."
                            value={resolutionDrafts[q.id] ?? ""}
                            onChange={(e) =>
                              setResolutionDrafts({
                                ...resolutionDrafts,
                                [q.id]: e.target.value,
                              })
                            }
                            className="flex-1 px-3 py-1.5 rounded-lg border border-[#E7E2D8] text-xs"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleResolveQuestion(q.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#1E4D45] text-white text-xs font-medium cursor-pointer"
                          >
                            Confirm
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#1E4D45]">
                        Confirmed ({q.resolvedByKind.toLowerCase()}):{" "}
                        {q.resolutionText}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Teacher-Specified Methods */}
            <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
              <h2 className="font-serif text-xl font-medium text-[#181A19]">
                Teacher-Required Methods ({overview.methods.length})
              </h2>
              {overview.methods.length === 0 ? (
                <p className="text-xs text-[#575B58]">
                  No specific teacher methods extracted yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {overview.methods.map((m) => (
                    <div
                      key={m.id}
                      className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1E4D45]">
                          {m.topicName}
                        </span>
                        {m.sourcePageNumber && (
                          <span className="text-[11px] text-[#575B58]">
                            Page {m.sourcePageNumber}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[#181A19]">
                        {m.methodName}
                      </p>
                      {(m.requiredWorkingStepsJson ?? []).map((step) => (
                        <p key={step} className="text-xs text-[#575B58]">
                          Working required: {step}
                        </p>
                      ))}
                      {(m.prohibitedAlternativesJson ?? []).length > 0 && (
                        <p className="text-xs text-[#8A5A20]">
                          Avoid: {m.prohibitedAlternativesJson.join(", ")}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Learning Objectives & Marking Rubric */}
            <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
              <h2 className="font-serif text-xl font-medium text-[#181A19]">
                Topics to Revise ({overview.objectives.length})
              </h2>
              <div className="space-y-2.5 max-h-96 overflow-y-auto">
                {overview.objectives.map((o) => (
                  <div
                    key={o.id}
                    className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8]"
                  >
                    <p className="text-xs font-medium text-[#1E4D45]">
                      {o.strand}
                    </p>
                    <p className="text-sm text-[#181A19] mt-0.5">{o.title}</p>
                  </div>
                ))}
              </div>

              {overview.rubrics.length > 0 && (
                <div className="pt-4 border-t border-[#E7E2D8] space-y-2">
                  <h3 className="font-serif text-lg font-medium text-[#181A19]">
                    How Work Is Marked
                  </h3>
                  {overview.rubrics.map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 rounded-xl bg-[#EAF2EF]/60 border border-[#1E4D45]/15 space-y-1.5"
                    >
                      <p className="text-xs font-semibold text-[#1E4D45]">
                        {r.title}
                        {r.totalMarks ? ` (${r.totalMarks} marks)` : ""}
                      </p>
                      {(r.criteriaJson ?? []).map((c) => (
                        <p key={c.criterion} className="text-xs text-[#181A19]">
                          • {c.criterion} ({c.marks}) — {c.workingRequired}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: SCOPE APPROVAL & ASSESSMENT PREPARATION PLAN */}
      {tab === "plan" && overview && (
        <div className="space-y-6">
          {/* Scope Approval Card */}
          <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1E4D45]">
                <ClipboardCheck className="w-4 h-4" />
                Assessment Study Scope
              </div>
              <h2 className="font-serif text-xl font-medium text-[#181A19]">
                {latestScope
                  ? `Scope Version ${latestScope.versionNumber} — ${latestScope.status}`
                  : "Not Yet Approved"}
              </h2>
              <p className="text-xs text-[#575B58]">
                {openQuestionsCount > 0
                  ? `Please answer ${openQuestionsCount} open clarification question(s) in Step 2 before approving.`
                  : "Approving locks in your topics and teacher-required methods for guided study."}
              </p>
            </div>
            <button
              type="button"
              disabled={busy || openQuestionsCount > 0}
              onClick={handleApproveScope}
              className="px-5 py-2.5 rounded-xl bg-[#1E4D45] text-white text-xs font-medium hover:bg-[#163B35] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
            >
              Approve Study Scope
            </button>
          </section>

          {/* Assessment Planner Controls */}
          <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-medium text-[#181A19]">
                  Build Your Revision Schedule
                </h2>
                <p className="text-xs text-[#575B58] mt-0.5">
                  Short 25-minute sessions that prioritise weaker topics first,
                  keep your teacher&apos;s methods intact, and add later memory
                  checks.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {overview.assessments.length > 0 && (
                  <select
                    value={selectedAssessmentId}
                    onChange={(e) => {
                      setSelectedAssessmentId(e.target.value);
                      const found = overview.assessments.find(
                        (a) => a.id === e.target.value
                      );
                      if (found) setCustomDueDate(found.dueDate.slice(0, 10));
                    }}
                    className="px-3 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-xs"
                  >
                    {overview.assessments.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="date"
                  value={customDueDate}
                  onChange={(e) => setCustomDueDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-xs"
                />
                <button
                  type="button"
                  disabled={busy || !selectedAssessmentId}
                  onClick={handleGeneratePlan}
                  className="px-4 py-2 rounded-xl bg-[#1E4D45] text-white text-xs font-medium hover:bg-[#163B35] disabled:opacity-50 cursor-pointer"
                >
                  Generate / Update Plan
                </button>
              </div>
            </div>

            {overview.plans.length === 0 ? (
              <p className="text-xs text-[#575B58]">
                No revision schedule generated yet. Choose an assessment above
                and click Generate / Update Plan.
              </p>
            ) : (
              overview.plans.slice(0, 1).map((plan) => (
                <div key={plan.id} className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#EAF2EF] text-xs text-[#1E4D45] leading-relaxed">
                    {plan.rationaleSummary}
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {plan.sessions.slice(0, 12).map((s) => (
                      <div
                        key={s.id}
                        className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[#1E4D45]">
                            {s.sessionType.replace(/_/g, " ")}
                          </span>
                          <span className="text-[#575B58]">
                            {new Date(s.scheduledDate).toLocaleDateString(
                              "en-GB",
                              { day: "numeric", month: "short" }
                            )}{" "}
                            · {s.durationMinutes} min
                          </span>
                        </div>
                        <p className="text-sm font-medium text-[#181A19]">
                          {s.topicTitle}
                        </p>
                        {s.requiredMethodName && (
                          <p className="text-[11px] text-[#1E4D45]">
                            Method: {s.requiredMethodName}
                          </p>
                        )}
                        <p className="text-[11px] text-[#575B58] leading-relaxed">
                          {s.priorityReason}
                        </p>
                        <a
                          href={`/study?subject=${subjects.find((subject) => subject.id === subjectId)?.name.toLowerCase().includes("english") ? "english" : "mathematics"}`}
                          className="inline-block pt-2 text-xs font-semibold underline"
                        >
                          Start learning
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
}
