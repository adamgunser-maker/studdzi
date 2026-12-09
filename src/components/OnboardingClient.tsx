"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Info, ShieldCheck } from "lucide-react";

interface OnboardingInitialData {
  studentProfileId: string;
  educationalStage: "PRIMARY" | "SECONDARY" | "UNIVERSITY";
  ageBand: "AGE_6_8" | "AGE_9_11" | "AGE_12_14" | "AGE_15_17" | "AGE_18_PLUS";
  country: string;
  curriculumFramework: string;
  subjects: Array<{ name: string; code: string; targetLevel: string }>;
  learningGoals: string[];
  preferredInteractionMethods: string[];
  optionalSupportPreferences: string[];
}

const INTERACTION_METHOD_OPTIONS = [
  "Step-by-step worked examples",
  "Socratic questioning",
  "Short diagnostic check-ins",
  "Written explanations with clear headings",
  "Contrasting cases and misconception checks",
  "Quick retrieval practice prompts",
];

const OPTIONAL_SUPPORT_OPTIONS = [
  "Break multi-part questions into smaller checkpoints",
  "Highlight key vocabulary definitions inline",
  "Use shorter sentences and clear numbered steps",
  "Include a brief summary recap at the end of each topic",
];

export function OnboardingClient({
  initial,
}: {
  initial: OnboardingInitialData;
}) {
  const router = useRouter();
  const [stage, setStage] = useState(initial.educationalStage);
  const [ageBand, setAgeBand] = useState(initial.ageBand);
  const [country, setCountry] = useState(initial.country);
  const [curriculumFramework, setCurriculumFramework] = useState(
    initial.curriculumFramework
  );
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectCode, setNewSubjectCode] = useState("");
  const [subjects, setSubjects] = useState(initial.subjects);
  const [goalsText, setGoalsText] = useState(initial.learningGoals.join("\n"));
  const [assessmentTitle, setAssessmentTitle] = useState("");
  const [assessmentSubject, setAssessmentSubject] = useState(
    initial.subjects[0]?.name ?? ""
  );
  const [assessmentDue, setAssessmentDue] = useState("2027-02-15");
  const [methods, setMethods] = useState<string[]>(
    initial.preferredInteractionMethods
  );
  const [supports, setSupports] = useState<string[]>(
    initial.optionalSupportPreferences
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const guardianRequired = ageBand !== "AGE_18_PLUS";

  function toggleItem(list: string[], value: string, setter: (v: string[]) => void) {
    if (list.includes(value)) {
      setter(list.filter((i) => i !== value));
    } else {
      setter([...list, value]);
    }
  }

  function addSubject() {
    if (!newSubjectName.trim() || !newSubjectCode.trim()) return;
    setSubjects([
      ...subjects,
      {
        name: newSubjectName.trim(),
        code: newSubjectCode.trim().toUpperCase(),
        targetLevel: "Curriculum Standard",
      },
    ]);
    setNewSubjectName("");
    setNewSubjectCode("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const learningGoals = goalsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const upcomingAssessments = assessmentTitle.trim()
      ? [
          {
            subjectName: assessmentSubject || subjects[0]?.name || "General",
            title: assessmentTitle.trim(),
            assessmentType: "Curriculum Checkpoint",
            dueDate: assessmentDue,
          },
        ]
      : [];

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId: initial.studentProfileId,
          educationalStage: stage,
          ageBand,
          country,
          curriculumFramework,
          subjects,
          learningGoals:
            learningGoals.length > 0
              ? learningGoals
              : ["Build steady curriculum mastery"],
          upcomingAssessments,
          preferredInteractionMethods:
            methods.length > 0 ? methods : [INTERACTION_METHOD_OPTIONS[0]],
          optionalSupportPreferences: supports,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to save synthetic onboarding.");
        return;
      }
      setStatusMsg("Synthetic learning profile updated in Vault 1.");
      router.refresh();
    } catch {
      setErrorMsg("Network error saving onboarding.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="p-4 rounded-xl bg-[#EAF2EF] border border-[#1E4D45]/20 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#1E4D45] shrink-0 mt-0.5" />
        <div className="text-xs text-[#181A19] leading-relaxed">
          <strong className="font-semibold">
            Synthetic Demonstration Onboarding (Non-Diagnostic):
          </strong>{" "}
          Studdzi captures practical curriculum context and optional workflow
          preferences. It never diagnoses students, never collects medical
          labels, and never assigns fixed learning-style categories.
        </div>
      </div>

      {/* Section 1: Stage, Age Band, Country & Curriculum */}
      <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-5">
        <h2 className="font-serif text-xl font-medium text-[#181A19]">
          1. Educational Stage & Curriculum Context
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#181A19] mb-1.5">
              Educational Stage
            </label>
            <select
              value={stage}
              onChange={(e) =>
                setStage(e.target.value as OnboardingInitialData["educationalStage"])
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
            >
              <option value="PRIMARY">Primary School</option>
              <option value="SECONDARY">Secondary School</option>
              <option value="UNIVERSITY">University / Higher Education</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181A19] mb-1.5">
              Age Band
            </label>
            <select
              value={ageBand}
              onChange={(e) =>
                setAgeBand(e.target.value as OnboardingInitialData["ageBand"])
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
            >
              <option value="AGE_6_8">6–8 years</option>
              <option value="AGE_9_11">9–11 years</option>
              <option value="AGE_12_14">12–14 years</option>
              <option value="AGE_15_17">15–17 years</option>
              <option value="AGE_18_PLUS">18+ years</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181A19] mb-1.5">
              Country
            </label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181A19] mb-1.5">
              Curriculum Framework
            </label>
            <input
              type="text"
              value={curriculumFramework}
              onChange={(e) => setCurriculumFramework(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
            />
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] flex items-center gap-2.5 text-xs">
          <ShieldCheck className="w-4 h-4 text-[#1E4D45] shrink-0" />
          <span>
            <strong>Age-Appropriate Guardian Permission Rule:</strong>{" "}
            {guardianRequired
              ? "Verified guardian oversight is REQUIRED for this age band (consent management and optional research co-signature enforced server-side)."
              : "Adult learner (18+): self-managed privacy and consent controls apply."}
          </span>
        </div>
      </section>

      {/* Section 2: Subjects & Upcoming Assessment */}
      <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-5">
        <h2 className="font-serif text-xl font-medium text-[#181A19]">
          2. Subjects, Learning Goals & Upcoming Assessments
        </h2>

        <div className="flex flex-wrap gap-2">
          {subjects.map((s) => (
            <span
              key={s.code}
              className="px-3 py-1.5 rounded-lg bg-[#EAF2EF] text-[#1E4D45] text-xs font-medium"
            >
              {s.name}{" "}
              <span className="font-mono opacity-75">({s.code})</span>
            </span>
          ))}
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Add subject name (e.g. Biology)"
            value={newSubjectName}
            onChange={(e) => setNewSubjectName(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
          />
          <input
            type="text"
            placeholder="Curriculum code (e.g. NCEA-L1-BIO)"
            value={newSubjectCode}
            onChange={(e) => setNewSubjectCode(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
          />
          <button
            type="button"
            onClick={addSubject}
            className="px-4 py-2 rounded-xl border border-[#1E4D45] text-[#1E4D45] text-sm font-medium hover:bg-[#EAF2EF] transition-colors cursor-pointer"
          >
            Add Subject
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#181A19] mb-1.5">
            Learning Goals (one per line)
          </label>
          <textarea
            rows={3}
            value={goalsText}
            onChange={(e) => setGoalsText(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-[#E7E2D8]">
          <div>
            <label className="block text-xs font-medium text-[#181A19] mb-1">
              Optional Upcoming Assessment
            </label>
            <input
              type="text"
              placeholder="e.g. Term 1 Algebra Checkpoint"
              value={assessmentTitle}
              onChange={(e) => setAssessmentTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#181A19] mb-1">
              Subject
            </label>
            <select
              value={assessmentSubject}
              onChange={(e) => setAssessmentSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
            >
              {subjects.map((s) => (
                <option key={s.code} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#181A19] mb-1">
              Target Date
            </label>
            <input
              type="date"
              value={assessmentDue}
              onChange={(e) => setAssessmentDue(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] text-sm"
            />
          </div>
        </div>
      </section>

      {/* Section 3: Interaction & Optional Support Preferences */}
      <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-5">
        <h2 className="font-serif text-xl font-medium text-[#181A19]">
          3. Preferred Interaction Methods & Optional Support Preferences
        </h2>

        <div>
          <p className="text-xs font-medium text-[#181A19] mb-2">
            How do you prefer study guidance to be structured? (Editable anytime)
          </p>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {INTERACTION_METHOD_OPTIONS.map((opt) => {
              const active = methods.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleItem(methods, opt, setMethods)}
                  className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#EAF2EF] border-[#1E4D45] text-[#1E4D45]"
                      : "bg-[#FAF8F4] border-[#E7E2D8] text-[#575B58]"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[#181A19] mb-2">
            Optional Learning Support Preferences (non-diagnostic, practical study aids)
          </p>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {OPTIONAL_SUPPORT_OPTIONS.map((opt) => {
              const active = supports.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleItem(supports, opt, setSupports)}
                  className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#FBF3E4] border-[#B87A3D] text-[#8A5A20]"
                      : "bg-[#FAF8F4] border-[#E7E2D8] text-[#575B58]"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {statusMsg && (
        <div className="p-4 rounded-xl bg-[#EAF2EF] border border-[#1E4D45]/30 text-[#1E4D45] text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {errorMsg}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {saving ? "Saving Synthetic Profile..." : "Save Synthetic Onboarding"}
        </button>
      </div>
    </form>
  );
}
