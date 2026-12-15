"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  FileText,
  Paperclip,
  Send,
  Upload,
  X,
} from "lucide-react";
import {
  TutorCharacter,
  type TutorCharacterState,
} from "@/components/brand/TutorCharacter";
import { TutorMessageContent } from "@/components/workspaces/TutorMessageContent";
import type { EmbeddedToolSpec } from "@/modules/tutor/conversation-engine";

export interface SerialisedMessage {
  id: string;
  role: string;
  content: string;
  attachmentName?: string | null;
  attachmentKind?: string | null;
  attachmentPreviewDataUrl?: string | null;
  embeddedToolJson?: EmbeddedToolSpec | null;
  characterState?: string | null;
  createdAt: string;
}

export interface SerialisedConversation {
  id: string;
  subjectKey: string;
  title: string;
  status: string;
  messages: SerialisedMessage[];
}

interface ConversationalTutorWorkspaceProps {
  subject: "mathematics" | "english";
  initialAction?: string;
  initialConversation: SerialisedConversation | null;
  activeConversations: Array<{ id: string; title: string; updatedAt: string }>;
}

const PASSAGE_SENTENCES = [
  "When Ava found the old photograph in the attic, she didn't recognise the place at first.",
  "It showed a beach she had never seen, with a wooden house on the dunes and a group of people laughing in the sun.",
  "There was something about it that made her want to know more.",
];

const PASSAGE_VOCAB = [
  { word: "recognise", meaning: "Know or remember something you have seen before." },
  { word: "dunes", meaning: "Sand hills shaped by the wind near a beach." },
  { word: "attic", meaning: "A quiet space right under the roof of a house." },
];

/**
 * Schema-validated inline educational components introduced naturally inside
 * the tutor's chat messages — students never have to select tools manually.
 */
function InlineEducationalTool({
  tool,
  onQuoteSelect,
}: {
  tool: EmbeddedToolSpec;
  onQuoteSelect?: (quote: string) => void;
}) {
  const [num, setNum] = useState(tool.numerator ?? 3);
  const [den, setDen] = useState(tool.denominator ?? 8);
  const [highlighted, setHighlighted] = useState<number[]>([]);
  const [showVocab, setShowVocab] = useState(false);
  const [coordX, setCoordX] = useState(2);
  const [coordY, setCoordY] = useState(2);
  const [angleA, setAngleA] = useState(60);
  const [angleB, setAngleB] = useState(50);

  if (tool.kind === "english-passage") {
    return (
      <div className="mt-3 bg-[#FFFDF8] border border-[#111111]/25 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#111111]">
            {tool.title}
          </p>
          <button
            type="button"
            onClick={() => setShowVocab((v) => !v)}
            className="text-xs underline font-semibold text-[#111111] cursor-pointer"
          >
            {showVocab ? "Hide word meanings" : "Word meanings"}
          </button>
        </div>
        <div className="space-y-2 text-sm leading-relaxed text-[#111111]">
          {PASSAGE_SENTENCES.map((sentence, idx) => {
            const active = highlighted.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setHighlighted((prev) =>
                    prev.includes(idx)
                      ? prev.filter((i) => i !== idx)
                      : [...prev, idx]
                  );
                  if (!active && onQuoteSelect) {
                    onQuoteSelect(`"${sentence}"`);
                  }
                }}
                className={`block text-left w-full px-2 py-1 transition-colors cursor-pointer ${
                  active ? "bg-[#FBE34D] font-medium" : "hover:bg-[#F5B9D3]/40"
                }`}
              >
                {sentence}
              </button>
            );
          })}
        </div>
        {showVocab && (
          <div className="grid sm:grid-cols-3 gap-2 pt-2 border-t border-[#111111]/15 text-xs">
            {PASSAGE_VOCAB.map((v) => (
              <div key={v.word} className="bg-[#F8F5ED] p-2">
                <p className="font-bold text-[#111111]">{v.word}</p>
                <p className="text-[#4A4A46]">{v.meaning}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const toolMode = tool.mode ?? "worked_analogue";
  const isProtectedFraction =
    Boolean(tool.protectedExerciseFraction) &&
    num === tool.protectedExerciseFraction!.numerator &&
    den === tool.protectedExerciseFraction!.denominator;
  const hideCalculatedAnswer =
    toolMode === "guided_practice" ||
    toolMode === "independent_assessment" ||
    isProtectedFraction;
  const modeLabel =
    toolMode === "teaching_demo"
      ? "TEACHING DEMO"
      : toolMode === "worked_analogue"
        ? "WORKED EXAMPLE"
        : toolMode === "independent_assessment"
          ? "INDEPENDENT CHECK"
          : "GUIDED PRACTICE";

  if (tool.kind === "maths-number-line") {
    const val = num / den;
    return (
      <div className="mt-3 bg-[#FFFDF8] border border-[#111111]/25 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#111111]">
            {tool.title}
          </p>
          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 border border-[#111111]/30 bg-[#F8F5ED]">
            {modeLabel}
          </span>
        </div>
        <div className="relative h-12 flex items-center">
          <div className="w-full h-0.5 bg-[#111111]" />
          <div
            className="absolute -translate-x-1/2 flex flex-col items-center"
            style={{ left: `${Math.min(100, Math.max(0, val * 100))}%` }}
          >
            <span className="px-2 py-0.5 bg-[#FBE34D] border border-[#111111] text-xs font-bold">
              {hideCalculatedAnswer
                ? `${num}/${den}`
                : `${num}/${den} = ${val.toFixed(3).replace(/0+$/, "").replace(/\.$/, "")}`}
            </span>
            <span className="w-2.5 h-2.5 bg-[#111111] mt-1" />
          </div>
        </div>
        <div className="flex justify-between text-[11px] font-semibold text-[#4A4A46]">
          <span>0</span>
          <span>0.5 (1/2)</span>
          <span>1</span>
        </div>
        <div className="flex flex-wrap gap-4 text-xs pt-1">
          <label className="flex items-center gap-2">
            <span>Top:</span>
            <input
              type="range"
              min={1}
              max={den}
              value={num}
              onChange={(e) => setNum(Number(e.target.value))}
              className="accent-[#111111]"
            />
            <span className="font-bold">{num}</span>
          </label>
          <label className="flex items-center gap-2">
            <span>Bottom:</span>
            <select
              value={den}
              onChange={(e) => {
                const d = Number(e.target.value);
                setDen(d);
                if (num > d) setNum(d);
              }}
              className="border border-[#111111] bg-[#F8F5ED] px-1.5 py-0.5 font-bold"
            >
              {[2, 4, 5, 8, 10].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    );
  }

  if (tool.kind === "maths-coordinates") {
    return (
      <div className="mt-3 bg-[#FFFDF8] border border-[#111111]/25 p-4 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#111111]">
          {tool.title} — Point ({coordX}, {coordY})
        </p>
        <div className="flex flex-wrap gap-4 text-xs">
          <label className="flex items-center gap-2">
            <span>Along (x):</span>
            <input
              type="range"
              min={0}
              max={8}
              value={coordX}
              onChange={(e) => setCoordX(Number(e.target.value))}
              className="accent-[#111111]"
            />
            <span className="font-bold">{coordX}</span>
          </label>
          <label className="flex items-center gap-2">
            <span>Up (y):</span>
            <input
              type="range"
              min={0}
              max={8}
              value={coordY}
              onChange={(e) => setCoordY(Number(e.target.value))}
              className="accent-[#111111]"
            />
            <span className="font-bold">{coordY}</span>
          </label>
        </div>
      </div>
    );
  }

  if (tool.kind === "maths-geometry") {
    const angleC = Math.max(10, 180 - angleA - angleB);
    return (
      <div className="mt-3 bg-[#FFFDF8] border border-[#111111]/25 p-4 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <p className="font-bold uppercase tracking-wider text-[#111111]">
            {tool.title}
          </p>
          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 border border-[#111111]/30 bg-[#F8F5ED]">
            {modeLabel}
          </span>
        </div>
        <p className="text-sm font-semibold">
          {hideCalculatedAnswer
            ? `${angleA}° + ${angleB}° + ? = 180° (work out the missing angle on paper)`
            : `${angleA}° + ${angleB}° + ${angleC}° = 180°`}
        </p>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2">
            <span>Angle A:</span>
            <input
              type="range"
              min={20}
              max={110}
              value={angleA}
              onChange={(e) => setAngleA(Number(e.target.value))}
              className="accent-[#111111]"
            />
          </label>
          <label className="flex items-center gap-2">
            <span>Angle B:</span>
            <input
              type="range"
              min={20}
              max={Math.max(20, 150 - angleA)}
              value={angleB}
              onChange={(e) => setAngleB(Number(e.target.value))}
              className="accent-[#111111]"
            />
          </label>
        </div>
      </div>
    );
  }

  // Default validated Maths Fractions / Decimals / Percentages bar explorer
  const decimal = (num / den).toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
  const percent = ((num / den) * 100).toFixed(1).replace(/\.0$/, "");
  return (
    <div className="mt-3 bg-[#FFFDF8] border border-[#111111]/25 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#111111]">
          {tool.title}
        </p>
        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 border border-[#111111]/30 bg-[#F8F5ED]">
          {modeLabel}
        </span>
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${den}, minmax(0, 1fr))` }}>
        {Array.from({ length: den }).map((_, i) => (
          <div
            key={i}
            className={`h-8 border border-[#111111] ${
              i < num ? "bg-[#FBE34D]" : "bg-[#F8F5ED]"
            }`}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-[#111111]">
        {hideCalculatedAnswer ? (
          <span>
            {num}/{den} — work out the decimal ({num} ÷ {den}) and percentage on paper!
          </span>
        ) : (
          <>
            <span>
              {num}/{den} = {decimal} = {percent}%
            </span>
            <span className="text-xs px-2 py-0.5 bg-[#FBE34D]">
              {num} ÷ {den} = {decimal}
            </span>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-4 text-xs">
        <label className="flex items-center gap-2">
          <span>Shaded parts:</span>
          <input
            type="range"
            min={1}
            max={den}
            value={num}
            onChange={(e) => setNum(Number(e.target.value))}
            className="accent-[#111111]"
          />
          <span className="font-bold">{num}</span>
        </label>
        <label className="flex items-center gap-2">
          <span>Total parts:</span>
          <select
            value={den}
            onChange={(e) => {
              const d = Number(e.target.value);
              setDen(d);
              if (num > d) setNum(d);
            }}
            className="border border-[#111111] bg-[#F8F5ED] px-1.5 py-0.5 font-bold"
          >
            {[2, 4, 5, 8, 10].map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}

export function ConversationalTutorWorkspace({
  subject,
  initialAction,
  initialConversation,
  activeConversations,
}: ConversationalTutorWorkspaceProps) {
  const isEnglish = subject === "english";
  const accentBg = isEnglish ? "#F5B9D3" : "#FBE34D";

  const [conversation, setConversation] =
    useState<SerialisedConversation | null>(initialConversation);
  const [messages, setMessages] = useState<SerialisedMessage[]>(
    initialConversation?.messages ?? []
  );
  const [showUploadStarter, setShowUploadStarter] = useState<boolean>(
    initialAction === "upload" || !initialConversation
  );
  const [draft, setDraft] = useState("");
  const [pendingAttachment, setPendingAttachment] = useState<{
    name: string;
    kind: "homework_doc" | "workings_photo";
    dataUrl?: string;
    textContent?: string;
  } | null>(null);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastTurnMode, setLastTurnMode] = useState<{
    providerMode: string;
    modelId?: string;
    fallbackReason?: string | null;
  } | null>(null);
  const [characterState, setCharacterState] =
    useState<TutorCharacterState>("listening");
  const [triggerKey, setTriggerKey] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function updateCharacter(next: TutorCharacterState) {
    setCharacterState(next);
    setTriggerKey((k) => k + 1);
  }

  async function readSelectedFile(
    file: File,
    kind: "homework_doc" | "workings_photo"
  ) {
    if (file.type.startsWith("image/")) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.readAsDataURL(file);
      });
      return { name: file.name, kind, dataUrl };
    }
    const textContent = await file.text().catch(() => "");
    return { name: file.name, kind, textContent };
  }

  async function handleStartWithHomework(file?: File) {
    setSending(true);
    setErrorMsg(null);
    updateCharacter("thinking");
    try {
      const attachment = file
        ? await readSelectedFile(file, "homework_doc")
        : null;
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectKey: subject,
          homeworkTitle: attachment?.name
            ? attachment.name.replace(/\.[^.]+$/, "")
            : undefined,
          attachmentName: attachment?.name,
          attachmentTextContent: attachment?.textContent,
          attachmentPreviewDataUrl: attachment?.dataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.conversation) {
        setErrorMsg(data.error ?? "Couldn't start your homework chat.");
        return;
      }
      setConversation(data.conversation);
      setMessages(data.conversation.messages ?? []);
      setShowUploadStarter(false);
      updateCharacter("explaining");
    } finally {
      setSending(false);
    }
  }

  async function handleSend(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!draft.trim() && !pendingAttachment) return;

    setSending(true);
    setErrorMsg(null);
    updateCharacter("thinking");

    try {
      let activeConv = conversation;
      if (!activeConv) {
        const createdRes = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subjectKey: subject }),
        });
        const createdData = await createdRes.json();
        if (!createdRes.ok || !createdData.conversation) {
          setErrorMsg("Couldn't start your conversation.");
          return;
        }
        activeConv = createdData.conversation;
        setConversation(activeConv);
        setMessages(activeConv?.messages ?? []);
        setShowUploadStarter(false);
      }

      const res = await fetch(`/api/conversations/${activeConv!.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: draft,
          attachmentName: pendingAttachment?.name,
          attachmentKind: pendingAttachment?.kind,
          attachmentDataUrl: pendingAttachment?.dataUrl,
          attachmentTextContent: pendingAttachment?.textContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Couldn't send your message.");
        updateCharacter("understanding");
        return;
      }

      setMessages((prev) => [...prev, data.studentMessage, data.tutorMessage]);
      if (data.providerMode) {
        setLastTurnMode({
          providerMode: data.providerMode,
          modelId: data.modelId,
          fallbackReason: data.fallbackReason ?? null,
        });
      }
      setDraft("");
      setPendingAttachment(null);
      const nextChar = (data.tutorMessage?.characterState ??
        "explaining") as TutorCharacterState;
      updateCharacter(nextChar);
    } catch {
      setErrorMsg("Connection issue — please try sending that again.");
      updateCharacter("understanding");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col min-h-[calc(100vh-116px)] bg-[#F8F5ED]">
      {/* Compact Top Tutor Bar with Unobtrusive Character */}
      <div
        className="w-full border-b border-[#111111]/15"
        style={{ backgroundColor: accentBg }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/dashboard"
              aria-label="Back to Home"
              className="p-2 border border-[#111111] bg-[#FFFDF8] hover:bg-[#111111] hover:text-[#F8F5ED] transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="shrink-0">
              <TutorCharacter
                state={characterState}
                triggerKey={triggerKey}
                size="sm"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#111111]/75">
                  {isEnglish ? "ENGLISH TUTOR" : "MATHS TUTOR"}
                </p>
                {lastTurnMode && (
                  <span
                    className="text-[10px] font-semibold px-1.5 py-0.5 border border-[#111111]/30 bg-[#FFFDF8]/80 text-[#111111]"
                    title={lastTurnMode.fallbackReason ?? undefined}
                  >
                    {lastTurnMode.providerMode === "LIVE_OPENAI_TEXT_VISION"
                      ? `Live · ${lastTurnMode.modelId ?? "gpt-6.1-sol"}`
                      : `Local fallback${lastTurnMode.fallbackReason ? ` (${lastTurnMode.fallbackReason})` : ""}`}
                  </span>
                )}
              </div>
              <h1 className="font-editorial text-xl sm:text-2xl text-[#111111] truncate leading-tight">
                {conversation?.title ?? (isEnglish ? "English homework" : "Maths homework")}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowUploadStarter((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#111111] text-[#F8F5ED] text-xs font-semibold shrink-0 cursor-pointer hover:opacity-85"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Upload homework</span>
          </button>
        </div>
      </div>

      {/* Main Scrollable Conversation Thread */}
      <div className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {showUploadStarter && (
          <div className="bg-[#FFFDF8] border-2 border-[#111111] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-editorial text-2xl sm:text-3xl text-[#111111]">
                  Upload your {isEnglish ? "English" : "Maths"} homework.
                </h2>
                <p className="text-sm text-[#4A4A46]">
                  Drop a worksheet, photo, or revision booklet and Studdzi will
                  figure out the topics behind the scenes and start helping you
                  right here.
                </p>
              </div>
              {conversation && (
                <button
                  type="button"
                  onClick={() => setShowUploadStarter(false)}
                  aria-label="Close upload box"
                  className="p-1 text-[#111111] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-5 py-3 bg-[#111111] text-[#F8F5ED] text-sm font-semibold cursor-pointer hover:opacity-85">
                <Upload className="w-4 h-4" />
                Choose file or photo
                <input
                  type="file"
                  accept=".txt,.pdf,.png,.jpg,.jpeg,image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleStartWithHomework(f);
                  }}
                />
              </label>

              <button
                type="button"
                disabled={sending}
                onClick={() => void handleStartWithHomework()}
                className="px-5 py-3 border-2 border-[#111111] bg-[#F8F5ED] text-[#111111] text-sm font-semibold cursor-pointer hover:bg-[#111111] hover:text-[#F8F5ED] transition-colors"
              >
                Start without uploading
              </button>

              <a
                href={`/api/founder-demo/sample-booklet?subject=${isEnglish ? "english" : "maths"}`}
                className="text-xs underline font-semibold text-[#111111]"
              >
                Download sample {isEnglish ? "English" : "Maths"} booklet
              </a>
            </div>

            {activeConversations.length > 0 && (
              <div className="pt-3 border-t border-[#111111]/15 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#4A4A46]">
                  Or continue an earlier homework chat
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeConversations.slice(0, 3).map((c) => (
                    <Link
                      key={c.id}
                      href={`/study?subject=${subject}&conversationId=${c.id}`}
                      className="px-3 py-1.5 border border-[#111111] bg-[#F8F5ED] text-xs font-semibold hover:bg-[#FBE34D]"
                    >
                      {c.title}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Messages */}
        <div className="space-y-4">
          {messages.map((m) => {
            const isStudent = m.role === "STUDENT";
            return (
              <div
                key={m.id}
                className={`flex ${isStudent ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[90%] sm:max-w-[82%] px-5 py-4 space-y-2 ${
                    isStudent
                      ? "bg-[#111111] text-[#F8F5ED]"
                      : "bg-[#FFFDF8] border border-[#111111]/20 text-[#111111]"
                  }`}
                >
                  {m.attachmentName && (
                    <div
                      className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 ${
                        isStudent
                          ? "bg-[#F8F5ED]/15 text-[#F8F5ED]"
                          : "bg-[#F8F5ED] text-[#111111]"
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {m.attachmentName}
                    </div>
                  )}

                  {m.attachmentPreviewDataUrl && (
                    <img
                      src={m.attachmentPreviewDataUrl}
                      alt={m.attachmentName ?? "Uploaded workings photo"}
                      className="max-h-56 border border-[#111111]/20 object-contain bg-[#F8F5ED]"
                    />
                  )}

                  {isStudent ? (
                    <div className="text-sm sm:text-base leading-relaxed whitespace-pre-line">
                      {m.content}
                    </div>
                  ) : (
                    <TutorMessageContent content={m.content} />
                  )}

                  {!isStudent && m.embeddedToolJson && (
                    <InlineEducationalTool
                      tool={m.embeddedToolJson}
                      onQuoteSelect={(q) =>
                        setDraft((prev) => (prev ? `${prev} ${q}` : q))
                      }
                    />
                  )}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="text-xs font-semibold bg-[#FF382C]/15 border border-[#FF382C] px-3 py-2 text-[#111111]"
          >
            {errorMsg}
          </p>
        )}
      </div>

      {/* Simple Bottom Message Composer (Text, Attachment, Camera, Send) */}
      <div className="sticky bottom-0 w-full bg-[#F8F5ED] border-t border-[#111111]/20">
        <form
          onSubmit={(e) => void handleSend(e)}
          className="max-w-4xl mx-auto px-4 sm:px-6 py-3 space-y-2"
        >
          {pendingAttachment && (
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FBE34D] border border-[#111111] text-xs font-semibold">
              <span>
                {pendingAttachment.kind === "workings_photo"
                  ? "Photo ready:"
                  : "File ready:"}{" "}
                {pendingAttachment.name}
              </span>
              <button
                type="button"
                onClick={() => setPendingAttachment(null)}
                aria-label="Remove attachment"
                className="cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.pdf,.png,.jpg,.jpeg,image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const kind = f.type.startsWith("image/")
                  ? "workings_photo"
                  : "homework_doc";
                setPendingAttachment(await readSelectedFile(f, kind));
                e.target.value = "";
              }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setPendingAttachment(await readSelectedFile(f, "workings_photo"));
                e.target.value = "";
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach homework or file"
              title="Attach homework or file"
              className="p-3 border border-[#111111] bg-[#FFFDF8] text-[#111111] hover:bg-[#FBE34D] transition-colors cursor-pointer shrink-0"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              aria-label="Photograph paper workings"
              title="Photograph paper workings"
              className="p-3 border border-[#111111] bg-[#FFFDF8] text-[#111111] hover:bg-[#FBE34D] transition-colors cursor-pointer shrink-0"
            >
              <Camera className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask a question, share your answer, or upload a photo of your paper workings..."
              className="flex-1 min-w-0 border border-[#111111] bg-[#FFFDF8] px-4 py-3 text-sm sm:text-base text-[#111111] placeholder:text-[#4A4A46]"
            />

            <button
              type="submit"
              disabled={sending || (!draft.trim() && !pendingAttachment)}
              aria-label="Send message"
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#111111] text-[#F8F5ED] text-sm font-semibold disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
