"use client";

import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  PauseCircle,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";

interface SubjectSummary {
  id: string;
  name: string;
  code: string;
  objectives: Array<{ id: string; title: string; code: string }>;
}

interface QuestionSummary {
  id: string;
  stage: "PRIMARY" | "SECONDARY" | "UNIVERSITY";
  topicTitle: string;
  prompt: string;
  requiredTeacherMethod: string;
}

interface ChatMessage {
  id: string;
  role: "STUDENT" | "TUTOR";
  text: string;
  steps?: string[];
  badge?: string;
}

interface ReviewData {
  sessionId: string;
  status: string;
  objectivesPractised: string[];
  demonstratedUnderstanding: string[];
  areasRequiringPractice: string[];
  misconceptionsIdentified: string[];
  independentCorrectCount: number;
  assistedCorrectCount: number;
  totalAttempts: number;
  recommendedNextSession: string;
  scheduledRetrievalCheckDate: string;
  studentFriendlySummary: string;
}

interface Props {
  studentProfileId: string;
  studentName: string;
  educationalStage: "PRIMARY" | "SECONDARY" | "UNIVERSITY";
  ageBand: string;
  subjects: SubjectSummary[];
  questions: QuestionSummary[];
}

function formatMathLine(text: string): string {
  return text
    .replace(/\^2/g, "²")
    .replace(/\^3/g, "³")
    .replace(/\blambda\b/gi, "λ");
}

export function TutorWorkspaceClient({
  studentProfileId,
  studentName,
  educationalStage,
  ageBand,
  subjects,
  questions,
}: Props) {
  const isPrimary = educationalStage === "PRIMARY";
  const stageQuestions =
    questions.filter((q) => q.stage === educationalStage).length > 0
      ? questions.filter((q) => q.stage === educationalStage)
      : questions;

  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [questionId, setQuestionId] = useState(
    stageQuestions[0]?.id ?? questions[0]?.id ?? ""
  );
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [answerInput, setAnswerInput] = useState("");
  const [feedback, setFeedback] = useState<
    "TOO_HARD" | "JUST_RIGHT" | "TOO_EASY" | null
  >(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stepsCompleted, setStepsCompleted] = useState(0);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [review, setReview] = useState<ReviewData | null>(null);

  const activeSubject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  const activeQuestion =
    questions.find((q) => q.id === questionId) ?? stageQuestions[0];

  async function runAction(
    action:
      | "START"
      | "ANSWER"
      | "HINT"
      | "EXPLAIN_ANOTHER_WAY"
      | "WORKED_EXAMPLE"
      | "PRACTICE_QUESTION"
      | "PAUSE"
      | "FINISH",
    customMessage?: string
  ) {
    if (!subjectId) return;
    setBusy(true);
    setErrorMsg(null);

    const textToSend =
      action === "ANSWER" ? (customMessage ?? answerInput.trim()) : customMessage;
    if (action === "ANSWER" && !textToSend) {
      setBusy(false);
      return;
    }

    if (action === "ANSWER" && textToSend) {
      setMessages((prev) => [
        ...prev,
        { id: `stu-${Date.now()}`, role: "STUDENT", text: textToSend },
      ]);
      setAnswerInput("");
    }

    try {
      const res = await fetch("/api/tutor/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId,
          subjectId,
          sessionId,
          objectiveId: activeSubject?.objectives[0]?.id,
          questionId,
          submissionId:
            action === "ANSWER"
              ? `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
              : undefined,
          action,
          message: textToSend,
          studentFeedback: feedback,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Something went wrong.");
        return;
      }

      setSessionId(data.sessionId);
      if (data.review) {
        setReview(data.review);
      } else {
        setReview(null);
        setStepsCompleted((c) => c + 1);
        const badge = data.evaluation
          ? data.evaluation.verdict === "CORRECT"
            ? data.evaluation.performanceMode === "INDEPENDENT"
              ? "Solved independently"
              : "Completed with a hint"
            : data.evaluation.verdict === "PROHIBITED_METHOD"
              ? "Check class method"
              : "Keep going"
          : undefined;

        setMessages((prev) => [
          ...prev,
          {
            id: `tut-${Date.now()}`,
            role: "TUTOR",
            text: data.responseText,
            steps: data.pedagogicalSteps ?? [],
            badge,
          },
        ]);
      }
    } catch {
      setErrorMsg("Could not reach the study session service.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Session Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            {isPrimary
              ? "Guided Study Session · 15 min suggested"
              : `${educationalStage} Study Workspace · Synthetic Mock Tutor`}
          </p>
          <h1 className="mt-1 font-serif text-3xl text-stone-900">
            {isPrimary ? `Ready to practise, ${studentName}?` : "Guided Study Session"}
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            {isPrimary
              ? "One question at a time. Ask for a hint or stop whenever you want."
              : "Curriculum-bound practice aligned with your teacher's required methods. Live external AI is disabled in this sandbox."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => runAction("PAUSE")}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            <PauseCircle className="h-4 w-4" />
            Pause
          </button>
          <button
            type="button"
            onClick={() => runAction("FINISH")}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C4532] px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4" />
            Finish & Review
          </button>
        </div>
      </div>

      {/* Topic & Scenario Selector */}
      <div className="grid gap-4 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium text-stone-700">Subject</span>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          <span className="font-medium text-stone-700">
            Practice Topic ({ageBand})
          </span>
          <select
            value={questionId}
            onChange={(e) => {
              setQuestionId(e.target.value);
              setReview(null);
            }}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          >
            {questions.map((q) => (
              <option key={q.id} value={q.id}>
                [{q.stage}] {q.topicTitle}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Session Progress Bar */}
      <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
        <div className="flex items-center justify-between text-xs font-medium text-stone-600">
          <span>
            Current focus: {activeQuestion?.topicTitle ?? "Approved objective"}
          </span>
          <span>{Math.min(stepsCompleted, 6)} / 6 steps</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-200">
          <div
            className="h-full rounded-full bg-[#1C4532] transition-all"
            style={{ width: `${Math.min(100, (stepsCompleted / 6) * 100)}%` }}
          />
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {errorMsg}
        </div>
      )}

      {/* Session Review Screen */}
      {review ? (
        <div className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-emerald-900">
            <CheckCircle2 className="h-5 w-5" />
            <h2 className="font-serif text-2xl">Session Review</h2>
          </div>
          <p className="text-sm text-stone-700">{review.studentFriendlySummary}</p>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-xs font-semibold uppercase text-emerald-800">
                Solved Independently
              </p>
              <p className="mt-1 text-2xl font-semibold text-emerald-950">
                {review.independentCorrectCount}
              </p>
            </div>
            <div className="rounded-xl bg-stone-100 p-4">
              <p className="text-xs font-semibold uppercase text-stone-600">
                Completed With Hints
              </p>
              <p className="mt-1 text-2xl font-semibold text-stone-900">
                {review.assistedCorrectCount}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-4">
              <p className="text-xs font-semibold uppercase text-amber-800">
                Next Check-In
              </p>
              <p className="mt-1 text-sm font-medium text-amber-950">
                {new Date(review.scheduledRetrievalCheckDate).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-700">
            <p className="font-medium text-stone-900">Recommended Next Step</p>
            <p className="mt-1">{review.recommendedNextSession}</p>
          </div>

          <button
            type="button"
            onClick={() => {
              setReview(null);
              setMessages([]);
              setStepsCompleted(0);
              setSessionId(undefined);
            }}
            className="rounded-lg bg-[#1C4532] px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            Start Another Short Session
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Active Question & Conversation */}
          <div className="space-y-4 lg:col-span-2">
            {activeQuestion && (
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-800">
                  <BookOpen className="h-4 w-4" />
                  <span>Class Method: {activeQuestion.requiredTeacherMethod}</span>
                </div>
                <p className="mt-3 font-mono text-base leading-relaxed text-stone-900">
                  {formatMathLine(activeQuestion.prompt)}
                </p>
              </div>
            )}

            {/* Conversation Transcript */}
            <div className="min-h-[240px] space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
              {messages.length === 0 ? (
                <div className="py-8 text-center text-sm text-stone-500">
                  <p>
                    {isPrimary
                      ? "Type your working below, or click Hint if you want a little help starting."
                      : "Enter your working and answer below, or request a hint or worked example."}
                  </p>
                  <button
                    type="button"
                    onClick={() => runAction("START")}
                    disabled={busy}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1C4532] px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
                  >
                    <Sparkles className="h-4 w-4" />
                    Begin Guided Practice
                  </button>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl p-4 text-sm ${
                      m.role === "STUDENT"
                        ? "ml-8 bg-[#1C4532] text-white"
                        : "mr-8 border border-stone-200 bg-[#FAFAF7] text-stone-900"
                    }`}
                  >
                    {m.badge && (
                      <span className="mb-1.5 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-900">
                        {m.badge}
                      </span>
                    )}
                    <p className="leading-relaxed">{formatMathLine(m.text)}</p>
                    {m.steps && m.steps.length > 0 && (
                      <ul className="mt-2 list-disc space-y-1 pl-5 font-mono text-xs text-stone-700">
                        {m.steps.map((s, idx) => (
                          <li key={idx}>{formatMathLine(s)}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Answer Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction("ANSWER");
              }}
              className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4"
            >
              <label htmlFor="tutor-answer" className="text-xs font-medium text-stone-600">
                Show your working and final answer
              </label>
              <textarea
                id="tutor-answer"
                rows={isPrimary ? 2 : 3}
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                placeholder={
                  isPrimary
                    ? "Example: 3/4 = 6/8, so 6/8 + 1/8 = 7/8"
                    : "Write your steps clearly using your class method..."
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-[#1C4532] focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => runAction("HINT")}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                    Hint
                  </button>
                  <button
                    type="button"
                    onClick={() => runAction("EXPLAIN_ANOTHER_WAY")}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-emerald-700" />
                    Explain Another Way
                  </button>
                  <button
                    type="button"
                    onClick={() => runAction("WORKED_EXAMPLE")}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-stone-600" />
                    Worked Example
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={busy || !answerInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C4532] px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {busy ? "Checking..." : "Check Answer"}
                </button>
              </div>
            </form>
          </div>

          {/* Calm Student Feedback & Support Panel */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-stone-900">
                How does this feel?
              </h2>
              <p className="mt-1 text-xs text-stone-600">
                Optional feedback helps adjust the pace of your next step.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(
                  [
                    ["TOO_EASY", "Too easy"],
                    ["JUST_RIGHT", "Just right"],
                    ["TOO_HARD", "Too hard"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setFeedback(feedback === val ? null : val)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      feedback === val
                        ? "bg-[#1C4532] text-white"
                        : "border border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-[#FAFAF7] p-5 text-xs leading-relaxed text-stone-600">
              <p className="font-semibold text-stone-800">
                Healthy Study Habits
              </p>
              <p className="mt-1">
                Short, focused practice beats long sessions. You can pause or
                finish at any time, and Studdzi will never pressure you to keep
                going.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
