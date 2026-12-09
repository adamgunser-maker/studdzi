"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, FileUp, Lock, ShieldAlert } from "lucide-react";

interface ResourceItem {
  id: string;
  title: string;
  resourceType: string;
  mimeType: string;
  byteSize: number;
  trustLevel: string;
  provenance: string;
  createdAt: string;
  subject: { id: string; name: string; code: string };
}

interface SubjectOption {
  id: string;
  name: string;
  code: string;
}

export function ResourcesClient({
  studentProfileId,
  subjects,
  initialResources,
}: {
  studentProfileId: string;
  subjects: SubjectOption[];
  initialResources: ResourceItem[];
}) {
  const router = useRouter();
  const [resources, setResources] = useState(initialResources);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [resourceType, setResourceType] = useState("WORKSHEET");
  const [mimeType, setMimeType] = useState("text/plain");
  const [sampleContent, setSampleContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "warn" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId,
          subjectId,
          title,
          resourceType,
          mimeType,
          sampleContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error ?? "Upload failed." });
        return;
      }
      setResources([data.resource, ...resources]);
      setTitle("");
      setSampleContent("");
      if (data.safetyScreening?.quarantined) {
        setFeedback({
          type: "warn",
          text: `Stored in private Vault 1 storage and QUARANTINED by Safety Engine: ${data.safetyScreening.reason}`,
        });
      } else {
        setFeedback({
          type: "ok",
          text: "Synthetic resource stored privately in Vault 1 (marked UNTRUSTED_PENDING_SCAN until Phase 2 document ingestion).",
        });
      }
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error during upload." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Upload Placeholder Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-6 bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#1E4D45]">
          <FileUp className="w-4 h-4" />
          Private Vault 1 Upload Placeholder
        </div>
        <h2 className="font-serif text-xl font-medium text-[#181A19]">
          Add Synthetic Educational Resource
        </h2>

        <div className="p-3.5 rounded-xl bg-[#FBF3E4] border border-[#E7D3B0] text-xs text-[#6E4719] flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#8A5A20]" />
          <span>
            <strong>Untrusted Input Policy:</strong> All uploaded resources are
            treated as untrusted input, stored outside public web roots,
            checksummed, and screened for embedded prompt-injection patterns.
            OCR/PDF parsing is scheduled for Phase 2.
          </span>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#181A19] mb-1">
            Subject
          </label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            required
            className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#181A19] mb-1">
              Resource Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Synthetic Algebra Sheet"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#181A19] mb-1">
              Resource Type
            </label>
            <select
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
            >
              <option value="WORKSHEET">Worksheet</option>
              <option value="SYLLABUS">Syllabus</option>
              <option value="TEACHER_NOTES">Teacher Notes</option>
              <option value="PAST_PAPER">Past Paper</option>
              <option value="STUDY_GUIDE">Study Guide</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#181A19] mb-1">
            Synthetic Resource Content (Text Placeholder)
          </label>
          <textarea
            rows={4}
            required
            placeholder="Paste synthetic worksheet text or curriculum notes (do not paste real student PII)..."
            value={sampleContent}
            onChange={(e) => setSampleContent(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
          />
        </div>

        <input type="hidden" value={mimeType} onChange={(e) => setMimeType(e.target.value)} />

        {feedback && (
          <div
            className={`p-3.5 rounded-xl text-xs flex items-start gap-2 ${
              feedback.type === "ok"
                ? "bg-[#EAF2EF] text-[#1E4D45]"
                : feedback.type === "warn"
                  ? "bg-[#FBF3E4] text-[#8A5A20]"
                  : "bg-red-50 text-red-800"
            }`}
          >
            {feedback.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !subjectId}
          className="w-full py-2.5 px-4 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {submitting ? "Screening & Storing Privately..." : "Store in Private Vault 1"}
        </button>
      </form>

      {/* Existing Private Resources */}
      <div className="lg:col-span-6 bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-medium text-[#181A19] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#1E4D45]" />
            Private Resource Vault
          </h2>
          <span className="text-xs font-mono text-[#575B58]">
            {resources.length} items
          </span>
        </div>

        {resources.length === 0 ? (
          <p className="text-xs text-[#575B58]">
            No synthetic resources uploaded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {resources.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#181A19]">
                    {item.title}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                      item.trustLevel === "QUARANTINED"
                        ? "bg-red-100 text-red-800"
                        : item.trustLevel === "SCANNED_CURRICULUM_ALIGNED"
                          ? "bg-[#EAF2EF] text-[#1E4D45]"
                          : "bg-[#FBF3E4] text-[#8A5A20]"
                    }`}
                  >
                    {item.trustLevel}
                  </span>
                </div>
                <p className="text-xs text-[#575B58]">
                  {item.subject.name} · {item.resourceType} · {item.byteSize} bytes
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
