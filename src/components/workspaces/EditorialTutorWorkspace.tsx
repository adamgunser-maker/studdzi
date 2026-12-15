"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Grid2X2,
  Lightbulb,
  MessageSquare,
  Mic,
  Pencil,
  RotateCcw,
  Sparkles,
  Volume2,
} from "lucide-react";
import {
  TutorCharacter,
  type TutorCharacterState,
} from "@/components/brand/TutorCharacter";
import type {
  ProgressiveHintResponse,
  WorkingsReviewResult,
} from "@/modules/tutor/progressive-hint-engine";

type LearningStage = "understand" | "practice" | "review";
type MathsVisualTab =
  | "fraction-decimal-pct"
  | "number-line"
  | "place-value"
  | "ratio-bars"
  | "coordinates"
  | "geometry";

interface EditorialTutorWorkspaceProps {
  subject: "mathematics" | "english";
  initialMode?: string;
  subjectId?: string;
  objectiveId?: string;
  objectiveTitle?: string;
  initialVoiceRelayId?: string;
}

const ENGLISH_SENTENCES = [
  "When Ava found the old photograph in the attic, she didn't recognise the place at first.",
  "It showed a beach she had never seen, with a wooden house on the dunes and a group of people laughing in the sun.",
  "There was something about it that made her want to know more.",
];

const ENGLISH_VOCABULARY = [
  {
    word: "recognise",
    meaning: "To know or remember someone or something you have seen before.",
  },
  {
    word: "dunes",
    meaning: "Hills or ridges of sand shaped by the wind near a beach.",
  },
  {
    word: "attic",
    meaning: "A quiet space right under the roof of a house, often used to store old memories.",
  },
];

const WORKINGS_CATEGORY_LABELS: Record<WorkingsReviewResult["category"], string> = {
  CORRECT_ANSWER_AND_METHOD: "Clear answer & method",
  CORRECT_ANSWER_UNSUPPORTED_METHOD: "Right answer — show your method",
  CORRECT_METHOD_ARITHMETIC_ERROR: "Right method — check arithmetic",
  CONCEPTUAL_MISUNDERSTANDING: "Let's rethink the concept",
  INCOMPLETE_WORKINGS: "Keep going — add your next step",
  UNCLEAR_HANDWRITING: "Need a clearer look at your handwriting",
};

export function EditorialTutorWorkspace({
  subject,
  initialMode,
  subjectId,
  objectiveId,
  objectiveTitle,
  initialVoiceRelayId,
}: EditorialTutorWorkspaceProps) {
  const isEnglish = subject === "english";
  const questionId = isEnglish
    ? "english-lost-photograph"
    : "maths-3-8-decimal-pct";

  const [stage, setStage] = useState<LearningStage>(
    initialMode === "practice" || initialMode === "type" ? "practice" : "understand"
  );
  const [characterState, setCharacterState] = useState<TutorCharacterState>(
    initialMode === "practice" ? "waiting" : "explaining"
  );
  const [triggerKey, setTriggerKey] = useState(0);

  // Maths interactive visual state (schema-validated, mathematically accurate)
  const [visualTab, setVisualTab] = useState<MathsVisualTab>("fraction-decimal-pct");
  const [numerator, setNumerator] = useState(1);
  const [denominator, setDenominator] = useState(4);
  const [ratioA, setRatioA] = useState(2);
  const [ratioB, setRatioB] = useState(3);

  // English interactive reading passage state (student-led highlighting)
  const [highlightedSentences, setHighlightedSentences] = useState<number[]>([]);
  const [showVocabulary, setShowVocabulary] = useState(false);
  const [showAnotherView, setShowAnotherView] = useState(false);
  const [englishSupportNote, setEnglishSupportNote] = useState<string | null>(null);

  // Input modalities (Paper-first + Typed + Optional Digital Canvas + Mock Voice preview)
  const [activeInputPanel, setActiveInputPanel] = useState<
    "none" | "photo" | "type" | "digital" | "voice"
  >(initialMode === "type" ? "type" : "none");
  const [typedWorkings, setTypedWorkings] = useState("");
  const [photoFileName, setPhotoFileName] = useState<string | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoTranscript, setPhotoTranscript] = useState("");
  const [photoConfidence, setPhotoConfidence] = useState<number>(0.92);
  const [digitalNotes, setDigitalNotes] = useState("");
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);

  // Server-enforced hint & workings review state
  const [hintResponse, setHintResponse] = useState<ProgressiveHintResponse | null>(
    null
  );
  const [hintLoading, setHintLoading] = useState(false);
  const [reviewResult, setReviewResult] = useState<WorkingsReviewResult | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [explanationAngle, setExplanationAngle] = useState<0 | 1>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [voiceProfileId, setVoiceProfileId] = useState<"coral" | "sage" | "alloy">("coral");
  const [useLiveVoice, setUseLiveVoice] = useState<boolean>(false);
  const [voiceReply, setVoiceReply] = useState<string | null>(null);
  const [voiceRelayId, setVoiceRelayId] = useState<string | undefined>(initialVoiceRelayId);
  const [activeStrategy, setActiveStrategy] = useState<string | null>(null);
  const [strategyAdapted, setStrategyAdapted] = useState<boolean>(false);
  const [isRecordingMic, setIsRecordingMic] = useState<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordStartedAtRef = useRef<number>(0);
  const recordingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turnVersionRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => {
    turnVersionRef.current += 1;
    if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null;
      recorder.stop();
    }
    recorder?.stream.getTracks().forEach((track) => track.stop());
    audioRef.current?.pause();
  }, []);
  const [coordX, setCoordX] = useState(3);
  const [coordY, setCoordY] = useState(4);
  const [triangleAngleA, setTriangleAngleA] = useState(60);
  const [triangleAngleB, setTriangleAngleB] = useState(50);
  const [showParagraphBuilder, setShowParagraphBuilder] = useState(false);
  const [draftParagraph, setDraftParagraph] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const decimalValue = Number((numerator / denominator).toFixed(4));
  const percentValue = Number(((numerator / denominator) * 100).toFixed(2));

  function bumpCharacter(next: TutorCharacterState) {
    setCharacterState(next);
    setTriggerKey((k) => k + 1);
  }

  async function recordDiagramEngagement(note: string) {
    try {
      await fetch("/api/study/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          action: "record_engagement",
          engagementModality: "diagram_interaction",
          engagementEvidence: note,
        }),
      });
    } catch {
      // Non-blocking engagement signal
    }
  }

  async function sendVoiceTurn(opts?: {
    audioBase64?: string;
    audioMimeType?: string;
    audioDurationSeconds?: number;
    overrideUtterance?: string;
    action?: "ANSWER" | "HINT" | "EXPLAIN_ANOTHER_WAY" | "RETRIEVAL_CHECK";
  }) {
    const version = ++turnVersionRef.current;
    bumpCharacter("thinking");
    try {
    const res = await fetch("/api/voice/turn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        utterance: opts?.overrideUtterance ?? typedWorkings,
        audioBase64: opts?.audioBase64,
        audioMimeType: opts?.audioMimeType,
        audioDurationSeconds: opts?.audioDurationSeconds,
        questionId,
        subject,
        subjectId,
        objectiveId,
        relayId: voiceRelayId,
        action: opts?.action ?? "ANSWER",
        voiceProfileId,
        microphoneAvailable: true,
        requestedLiveVoice: useLiveVoice,
      }),
    });
    const data = await res.json();
    if (turnVersionRef.current !== version) return;
    if (!res.ok) {
      setVoiceStatus(data.error ?? "Live voice is blocked.");
      bumpCharacter("reassuring");
      return;
    }

    if (data.studentTranscript && opts?.audioBase64) {
      setTypedWorkings(data.studentTranscript);
    }

    setVoiceReply(data.tutorReplyText ?? "Let's check that step together.");

    if (data.orchestration) {
      if (data.orchestration.relayId) {
        setVoiceRelayId(data.orchestration.relayId);
      }
      if (data.orchestration.selectedStrategy) {
        setActiveStrategy(data.orchestration.selectedStrategy);
      }
      setStrategyAdapted(Boolean(data.orchestration.strategyAdapted));

      const suggested = data.orchestration.suggestedVisualTool as string | null;
      if (suggested && subject === "mathematics") {
        if (
          suggested === "fraction-decimal-pct" ||
          suggested === "number-line" ||
          suggested === "place-value" ||
          suggested === "ratio-bars" ||
          suggested === "coordinates" ||
          suggested === "geometry"
        ) {
          setVisualTab(suggested);
        }
      } else if (suggested && subject === "english") {
        if (suggested === "vocabulary") setShowVocabulary(true);
        if (suggested === "another_view") setShowAnotherView(true);
        if (suggested === "paragraph") setShowParagraphBuilder(true);
      }
    }

    if (data.ttsResult?.audioBase64) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(
        `data:${data.ttsResult.audioMimeType ?? "audio/mpeg"};base64,${data.ttsResult.audioBase64}`
      );
      audio.playbackRate = playbackRate;
      audioRef.current = audio;
      void audio.play();
      setVoiceStatus(
        `Coral spoke live via OpenAI (${voiceProfileId}) · spent $${data.voiceLedgerSummary?.measuredSpendUsd ?? 0} of $${data.voiceLedgerSummary?.approvedBudgetUsd ?? 1} cap.`
      );
    } else {
      setVoiceStatus(
        "Orchestrated & screened safe through modular voice pipeline (mocked $0.00)."
      );
    }
    bumpCharacter(data.suggestedCharacterState ?? "explaining");
    } catch {
      if (turnVersionRef.current === version) {
        setVoiceStatus("Connection failed. Your text is still available; please try again.");
        bumpCharacter("understanding");
      }
    }
  }

  async function toggleMicRecording() {
    if (isRecordingMic && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecordingMic(false);
      return;
    }
    if (!useLiveVoice) {
      setVoiceStatus("Microphone transcription requires approved live voice testing. Use typed text for the zero-cost mock.");
      return;
    }
    turnVersionRef.current += 1;
    audioRef.current?.pause();

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setVoiceStatus("Microphone unavailable in this browser — type your message below instead.");
      bumpCharacter("understanding");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recordStartedAtRef.current = Date.now();
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
        setIsRecordingMic(false);
        stream.getTracks().forEach((t) => t.stop());
        const durationSec = Math.max(
          1,
          Math.min(40, (Date.now() - recordStartedAtRef.current) / 1000)
        );
        const blob = new Blob(recordedChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        const arrayBuf = await blob.arrayBuffer();
        const bytes = new Uint8Array(arrayBuf);
        let binary = "";
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        const audioBase64 = btoa(binary);
        await sendVoiceTurn({
          audioBase64,
          audioMimeType: blob.type || "audio/webm",
          audioDurationSeconds: Number(durationSec.toFixed(1)),
        });
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      recordingTimerRef.current = setTimeout(() => {
        if (recorder.state !== "inactive") recorder.stop();
      }, 40_000);
      setIsRecordingMic(true);
      setVoiceStatus("Listening... click 'Stop & send audio' when you finish speaking.");
      bumpCharacter("listening");
    } catch {
      setVoiceStatus("Microphone permission declined — you can still type to Coral below.");
      bumpCharacter("understanding");
    }
  }

  async function handleRequestHint() {
    setHintLoading(true);
    bumpCharacter("thinking");
    try {
      const partial =
        typedWorkings.trim() || photoTranscript.trim() || digitalNotes.trim();
      const res = await fetch("/api/study/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          action: "request_hint",
          engagementModality: partial
            ? "partial_workings"
            : highlightedSentences.length > 0
            ? "concept_identification"
            : undefined,
          engagementEvidence:
            partial ||
            (highlightedSentences.length > 0
              ? ENGLISH_SENTENCES[highlightedSentences[0]]
              : undefined),
        }),
      });
      const data: ProgressiveHintResponse = await res.json();
      setHintResponse(data);
      bumpCharacter(
        data.status === "ENGAGEMENT_REQUIRED" ? "encouraging" : "explaining"
      );
    } finally {
      setHintLoading(false);
    }
  }

  async function handleSubmitWorkings(
    modality: "paper_photo" | "typed" | "digital_canvas" | "voice_transcript",
    text: string,
    confidence?: number
  ) {
    setSubmitting(true);
    bumpCharacter("thinking");
    try {
      const res = await fetch("/api/study/workings-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          subject,
          subjectId,
          objectiveId,
          isRetrievalCheck: initialMode === "retrieval",
          submissionModality: modality,
          extractedWorkingsText: text,
          imageConfidence: confidence,
        }),
      });
      const result: WorkingsReviewResult = await res.json();
      setReviewResult(result);
      setStage("review");
      if (result.category === "CORRECT_ANSWER_AND_METHOD") {
        bumpCharacter("celebrating");
      } else if (
        result.category === "CORRECT_ANSWER_UNSUPPORTED_METHOD" ||
        result.category === "CORRECT_METHOD_ARITHMETIC_ERROR"
      ) {
        bumpCharacter("encouraging");
      } else if (result.category === "UNCLEAR_HANDWRITING") {
        bumpCharacter("understanding");
      } else {
        bumpCharacter("reassuring");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFileName(file.name);
    const url = URL.createObjectURL(file);
    setPhotoPreviewUrl(url);
    setPhotoConfidence(0.92);
    setActiveInputPanel("photo");
    bumpCharacter("understanding");
  }

  function handleToggleSentence(index: number) {
    setHighlightedSentences((prev) => {
      const next = prev.includes(index)
        ? prev.filter((i) => i !== index)
        : [...prev, index];
      if (next.length > prev.length) {
        void recordDiagramEngagement(`Highlighted sentence ${index + 1}`);
        bumpCharacter("understanding");
      }
      return next;
    });
  }

  function handleReadAloudPreview() {
    bumpCharacter("explaining");
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(ENGLISH_SENTENCES.join(" "));
      utterance.lang = "en-NZ";
      utterance.rate = 0.94;
      window.speechSynthesis.speak(utterance);
      setEnglishSupportNote(
        "Reading aloud using browser speech preview (live AI voice stays off in this sandbox)."
      );
    } else {
      setEnglishSupportNote(
        "Read-aloud voice preview is ready for future voice integration; text passage remains fully accessible."
      );
    }
  }

  // Optional accessible digital drawing canvas handlers
  function startDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setIsDrawing(true);
  }

  function moveDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  }

  function endDraw() {
    setIsDrawing(false);
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  const bannerBg = isEnglish ? "#F5B9D3" : "#FBE34D";
  const bannerTitle = isEnglish
    ? stage === "review"
      ? "Review."
      : "Read & explore."
    : stage === "understand"
    ? "Understand."
    : stage === "practice"
    ? "Have a go."
    : "Review.";

  const bannerSubtitle = isEnglish
    ? stage === "review"
      ? "Let's check your evidence and reasoning together."
      : "Read the passage, then answer the question below."
    : stage === "understand"
    ? "Let's break it down together."
    : stage === "practice"
    ? "Work it out on paper, then photograph your workings so we can check it together."
    : "Let's look at your method step by step.";

  // Build SVG pie slices for mathematically accurate fraction circle
  const slicePaths = Array.from({ length: denominator }, (_, idx) => {
    const startAngle = (idx / denominator) * 2 * Math.PI - Math.PI / 2;
    const endAngle = ((idx + 1) / denominator) * 2 * Math.PI - Math.PI / 2;
    const x1 = 64 + 58 * Math.cos(startAngle);
    const y1 = 64 + 58 * Math.sin(startAngle);
    const x2 = 64 + 58 * Math.cos(endAngle);
    const y2 = 64 + 58 * Math.sin(endAngle);
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
    const d = `M 64 64 L ${x1} ${y1} A 58 58 0 ${largeArc} 1 ${x2} ${y2} Z`;
    return { d, filled: idx < numerator };
  });

  return (
    <div className="w-full">
      {/* SUBJECT COLOUR BANNER (Lemon Yellow Maths | Bubblegum Pink English) */}
      <section className="w-full text-[#111111]" style={{ backgroundColor: bannerBg }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-6 sm:py-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
            <h1 className="font-editorial text-[3.25rem] sm:text-[4.5rem] lg:text-[5.25rem] leading-[0.9] tracking-[-0.02em] text-[#111111]">
              {bannerTitle === "Have a go." ? (
                <>
                  Have a <span className="italic">go.</span>
                </>
              ) : (
                bannerTitle
              )}
            </h1>
            <div className="hidden sm:block w-px h-14 bg-[#111111]/40" aria-hidden="true" />
            <p className="text-base sm:text-xl font-medium text-[#111111] max-w-md leading-snug">
              {bannerSubtitle}
            </p>
          </div>

          {/* Adaptable Learning State & Subject Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {(["understand", "practice", "review"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStage(s);
                  bumpCharacter(
                    s === "practice" ? "waiting" : s === "understand" ? "explaining" : "understanding"
                  );
                }}
                className={`px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  stage === s
                    ? "bg-[#111111] text-[#F8F5ED]"
                    : "bg-[#F8F5ED]/75 text-[#111111] hover:bg-[#F8F5ED]"
                }`}
              >
                {s === "understand"
                  ? isEnglish
                    ? "Read"
                    : "Understand"
                  : s === "practice"
                  ? "Have a go"
                  : "Review"}
              </button>
            ))}
            <Link
              href={isEnglish ? "/study?subject=mathematics" : "/study?subject=english"}
              className="px-3.5 py-2 text-xs font-semibold border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-[#F8F5ED] transition-colors"
            >
              Switch to {isEnglish ? "Maths" : "English"}
            </Link>
          </div>
        </div>
      </section>

      {/* WARM OFF-WHITE (#F8F5ED) LEARNING CANVAS */}
      <section className="w-full bg-[#F8F5ED] text-[#111111]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 sm:py-12 space-y-8">
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: Supporting Tutor Character */}
            <div className="lg:col-span-3 lg:border-r lg:border-[#111111]/25 lg:pr-6 flex flex-col items-center lg:items-start gap-4">
              <TutorCharacter
                state={characterState}
                triggerKey={triggerKey}
                quiet={stage === "practice" && activeInputPanel === "none"}
                size="md"
              />
              <p className="text-xs text-[#4A4A46] leading-relaxed text-center lg:text-left">
                {stage === "practice"
                  ? "Working quietly while you try it on paper. Tap any button when you're ready."
                  : "I'm your Studdzi AI tutor. Tell me if you want a different explanation at any time."}
              </p>
            </div>

            {/* CENTER + RIGHT: Educational Content Hero */}
            <div className="lg:col-span-9 space-y-8">
              {/* === MATHEMATICS: UNDERSTAND === */}
              {!isEnglish && stage === "understand" && (
                <div className="grid md:grid-cols-12 gap-8 items-start">
                  <div className="md:col-span-8 space-y-6">
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]/75">
                        MATHS / FRACTIONS &amp; PERCENTAGES
                      </p>
                      <h2 className="font-editorial text-4xl sm:text-5xl leading-[0.98] text-[#111111]">
                        {explanationAngle === 0
                          ? "A fraction can be written as a decimal and a percentage."
                          : "Every fraction tells you a division: top divided by bottom."}
                      </h2>
                    </div>

                    {/* Validated Visualisation Switcher */}
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: "fraction-decimal-pct", label: "Fraction → Decimal → %" },
                        { id: "number-line", label: "Number line" },
                        { id: "place-value", label: "Place value" },
                        { id: "ratio-bars", label: "Ratios" },
                        { id: "coordinates", label: "Coordinates" },
                        { id: "geometry", label: "Geometry" },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setVisualTab(tab.id as MathsVisualTab);
                            void recordDiagramEngagement(`Opened ${tab.label}`);
                          }}
                          className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                            visualTab === tab.id
                              ? "bg-[#111111] text-[#F8F5ED]"
                              : "bg-[#EFEAE0] text-[#111111] hover:bg-[#FBE34D]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {visualTab === "fraction-decimal-pct" && (
                      <div className="space-y-6 py-2">
                        <div className="flex flex-wrap items-center gap-6 sm:gap-8">
                          {/* Mathematically accurate interactive fraction circle */}
                          <svg
                            width="128"
                            height="128"
                            viewBox="0 0 128 128"
                            role="img"
                            aria-label={`Fraction circle showing ${numerator} out of ${denominator} equal parts shaded`}
                            className="shrink-0"
                          >
                            {slicePaths.map((s, idx) => (
                              <path
                                key={idx}
                                d={s.d}
                                fill={s.filled ? "#FBE34D" : "#FFFDF8"}
                                stroke="#111111"
                                strokeWidth="2.5"
                              />
                            ))}
                            <circle
                              cx="64"
                              cy="64"
                              r="58"
                              fill="none"
                              stroke="#111111"
                              strokeWidth="3"
                            />
                          </svg>

                          {/* Clear mathematical equivalence — no arrows implying arithmetic on the fraction itself */}
                          <div className="space-y-3">
                            <div className="flex items-center gap-4 text-3xl sm:text-4xl font-semibold text-[#111111]">
                              <span className="inline-flex flex-col items-center leading-none">
                                <span className="px-2 pb-1 border-b-2 border-[#111111]">
                                  {numerator}
                                </span>
                                <span className="px-2 pt-1">{denominator}</span>
                              </span>
                              <span>=</span>
                              <span>{decimalValue}</span>
                              <span>=</span>
                              <span>{percentValue}%</span>
                            </div>

                            <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#111111]">
                              <span className="px-2.5 py-1 bg-[#FBE34D]">
                                Step 1: {numerator} ÷ {denominator} = {decimalValue}
                              </span>
                              <span className="px-2.5 py-1 bg-[#FBE34D]">
                                Step 2: {decimalValue} × 100 = {percentValue}%
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Interactive exploration controls */}
                        <div className="flex flex-wrap items-center gap-4 text-xs pt-2 border-t border-[#111111]/15">
                          <label className="flex items-center gap-2 font-semibold">
                            <span>Top (numerator):</span>
                            <input
                              type="range"
                              min={1}
                              max={denominator}
                              value={numerator}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                setNumerator(v);
                                void recordDiagramEngagement(`Explored ${v}/${denominator}`);
                              }}
                              className="accent-[#111111]"
                            />
                            <span className="w-5 text-center">{numerator}</span>
                          </label>
                          <label className="flex items-center gap-2 font-semibold">
                            <span>Bottom (denominator):</span>
                            <select
                              value={denominator}
                              onChange={(e) => {
                                const d = Number(e.target.value);
                                setDenominator(d);
                                if (numerator > d) setNumerator(d);
                                void recordDiagramEngagement(`Changed denominator to ${d}`);
                              }}
                              className="border border-[#111111] bg-[#FFFDF8] px-2 py-1 font-semibold"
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
                    )}

                    {visualTab === "number-line" && (
                      <div className="space-y-4 py-3">
                        <p className="text-sm text-[#111111]/85">
                          See where <strong>{numerator}/{denominator}</strong> sits between 0 and 1:
                        </p>
                        <div className="relative pt-8 pb-6">
                          <div className="h-1 bg-[#111111] w-full relative">
                            <div
                              className="w-4 h-4 bg-[#FBE34D] border-2 border-[#111111] absolute -top-1.5 -ml-2"
                              style={{ left: `${Math.min(100, (numerator / denominator) * 100)}%` }}
                              aria-label={`Marker at ${decimalValue}`}
                            />
                          </div>
                          <div className="flex justify-between text-xs font-semibold pt-3">
                            <span>0 (0%)</span>
                            <span>0.25 (25%)</span>
                            <span>0.5 (50%)</span>
                            <span>0.75 (75%)</span>
                            <span>1 (100%)</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {visualTab === "place-value" && (
                      <div className="space-y-4 py-3">
                        <p className="text-sm text-[#111111]/85">
                          Place value breakdown of <strong>{decimalValue.toFixed(3)}</strong> ({numerator}/{denominator}):
                        </p>
                        <div className="grid grid-cols-4 gap-2 text-center">
                          {[
                            { col: "Ones", val: Math.floor(decimalValue) },
                            { col: "Tenths", val: Math.floor((decimalValue * 10) % 10) },
                            { col: "Hundredths", val: Math.floor((decimalValue * 100) % 10) },
                            { col: "Thousandths", val: Math.floor((decimalValue * 1000) % 10) },
                          ].map((cell) => (
                            <div
                              key={cell.col}
                              className="border border-[#111111] bg-[#FFFDF8] p-3"
                            >
                              <p className="text-[11px] uppercase tracking-wider text-[#4A4A46]">
                                {cell.col}
                              </p>
                              <p className="font-mono text-2xl font-bold text-[#111111] mt-1">
                                {cell.val}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {visualTab === "coordinates" && (
                      <div className="space-y-4 py-3">
                        <p className="text-sm text-[#111111]/85">
                          Along the corridor (x = <strong>{coordX}</strong>), then up the stairs (y = <strong>{coordY}</strong>): point <strong>({coordX}, {coordY})</strong>.
                        </p>
                        <div className="flex flex-wrap items-center gap-6">
                          <svg
                            width="180"
                            height="180"
                            viewBox="0 0 180 180"
                            role="img"
                            aria-label={`Coordinate grid showing point (${coordX}, ${coordY})`}
                            className="bg-[#FFFDF8] border border-[#111111]"
                          >
                            {[1, 2, 3, 4, 5].map((n) => (
                              <g key={n}>
                                <line x1={n * 30} y1={0} x2={n * 30} y2={180} stroke="#111111" strokeOpacity={0.15} />
                                <line x1={0} y1={180 - n * 30} x2={180} y2={180 - n * 30} stroke="#111111" strokeOpacity={0.15} />
                              </g>
                            ))}
                            <circle
                              cx={coordX * 30}
                              cy={180 - coordY * 30}
                              r={7}
                              fill="#FBE34D"
                              stroke="#111111"
                              strokeWidth={2.5}
                            />
                          </svg>
                          <div className="space-y-3 text-xs font-semibold">
                            <label className="flex items-center gap-2">
                              <span>x (horizontal):</span>
                              <input
                                type="range"
                                min={1}
                                max={5}
                                value={coordX}
                                onChange={(e) => {
                                  setCoordX(Number(e.target.value));
                                  void recordDiagramEngagement("Adjusted coordinate x");
                                }}
                                className="accent-[#111111]"
                              />
                              <span>{coordX}</span>
                            </label>
                            <label className="flex items-center gap-2">
                              <span>y (vertical):</span>
                              <input
                                type="range"
                                min={1}
                                max={5}
                                value={coordY}
                                onChange={(e) => {
                                  setCoordY(Number(e.target.value));
                                  void recordDiagramEngagement("Adjusted coordinate y");
                                }}
                                className="accent-[#111111]"
                              />
                              <span>{coordY}</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    )}

                    {visualTab === "geometry" && (
                      <div className="space-y-4 py-3">
                        <p className="text-sm text-[#111111]/85">
                          Interior angles of a triangle always sum to <strong>180°</strong>:{" "}
                          {triangleAngleA}° + {triangleAngleB}° +{" "}
                          <strong>{180 - triangleAngleA - triangleAngleB}°</strong> = 180°.
                        </p>
                        <div className="flex flex-wrap gap-6 text-xs font-semibold">
                          <label className="flex items-center gap-2">
                            <span>Angle A:</span>
                            <input
                              type="range"
                              min={25}
                              max={90}
                              value={triangleAngleA}
                              onChange={(e) => {
                                const a = Number(e.target.value);
                                setTriangleAngleA(a);
                                if (a + triangleAngleB >= 170) setTriangleAngleB(170 - a);
                                void recordDiagramEngagement("Explored triangle angles");
                              }}
                              className="accent-[#111111]"
                            />
                            <span>{triangleAngleA}°</span>
                          </label>
                          <label className="flex items-center gap-2">
                            <span>Angle B:</span>
                            <input
                              type="range"
                              min={25}
                              max={Math.max(25, 165 - triangleAngleA)}
                              value={triangleAngleB}
                              onChange={(e) => {
                                setTriangleAngleB(Number(e.target.value));
                                void recordDiagramEngagement("Explored triangle angles");
                              }}
                              className="accent-[#111111]"
                            />
                            <span>{triangleAngleB}°</span>
                          </label>
                        </div>
                      </div>
                    )}

                    {visualTab === "ratio-bars" && (
                      <div className="space-y-4 py-3">
                        <p className="text-sm text-[#111111]/85">
                          Ratio explorer — <strong>{ratioA} : {ratioB}</strong> (total {ratioA + ratioB} equal parts):
                        </p>
                        <div className="flex gap-1 h-10">
                          {Array.from({ length: ratioA }).map((_, i) => (
                            <div
                              key={`a-${i}`}
                              className="flex-1 bg-[#FBE34D] border border-[#111111] flex items-center justify-center text-xs font-bold"
                            >
                              A
                            </div>
                          ))}
                          {Array.from({ length: ratioB }).map((_, i) => (
                            <div
                              key={`b-${i}`}
                              className="flex-1 bg-[#079CF5] border border-[#111111] flex items-center justify-center text-xs font-bold"
                            >
                              B
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-6 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => setRatioA((v) => (v >= 5 ? 1 : v + 1))}
                            className="underline cursor-pointer"
                          >
                            Change A ({ratioA})
                          </button>
                          <button
                            type="button"
                            onClick={() => setRatioB((v) => (v >= 5 ? 1 : v + 1))}
                            className="underline cursor-pointer"
                          >
                            Change B ({ratioB})
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* RIGHT: KEY STEPS */}
                  <aside className="md:col-span-4 md:border-l md:border-[#111111]/25 md:pl-6 space-y-4">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]/75">
                      KEY STEPS
                    </p>
                    <ol className="space-y-4 text-sm text-[#111111]">
                      <li className="flex items-start gap-3">
                        <span className="w-6 h-6 shrink-0 rounded-full bg-[#FBE34D] text-[#111111] font-bold text-xs flex items-center justify-center">
                          1
                        </span>
                        <span>
                          Divide the top by the bottom ({numerator} ÷ {denominator} ={" "}
                          {decimalValue}).
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="w-6 h-6 shrink-0 rounded-full bg-[#FBE34D] text-[#111111] font-bold text-xs flex items-center justify-center">
                          2
                        </span>
                        <span>
                          Multiply the decimal by 100 ({decimalValue} × 100 ={" "}
                          {percentValue}).
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="w-6 h-6 shrink-0 rounded-full bg-[#FBE34D] text-[#111111] font-bold text-xs flex items-center justify-center">
                          3
                        </span>
                        <span>Add the percentage symbol ({percentValue}%).</span>
                      </li>
                    </ol>
                  </aside>
                </div>
              )}

              {/* === MATHEMATICS: HAVE A GO (PAPER-FIRST) === */}
              {!isEnglish && stage === "practice" && (
                <div className="space-y-6 max-w-2xl">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]/75">
                    MATHS / FRACTIONS &amp; PERCENTAGES
                  </p>
                  <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.05] text-[#111111]">
                    Write{" "}
                    <span className="inline-flex flex-col items-center align-middle mx-1 text-3xl sm:text-4xl font-sans font-semibold leading-none">
                      <span className="px-1.5 pb-0.5 border-b-2 border-[#111111]">3</span>
                      <span className="px-1.5 pt-0.5">8</span>
                    </span>{" "}
                    as a decimal and a percentage.
                  </h2>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveInputPanel("photo");
                        fileInputRef.current?.click();
                      }}
                      className="w-full sm:w-auto min-w-[300px] inline-flex items-center justify-between gap-6 px-7 py-4 bg-[#111111] text-[#F8F5ED] text-base font-semibold hover:opacity-85 transition-opacity cursor-pointer"
                    >
                      <span>Photograph my workings</span>
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* === ENGLISH: READ & EXPLORE === */}
              {isEnglish && stage !== "review" && (
                <div className="grid md:grid-cols-12 gap-8 items-start">
                  <div className="md:col-span-7 space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]/75">
                        ENGLISH / READING COMPREHENSION
                      </p>
                      <button
                        type="button"
                        onClick={handleReadAloudPreview}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111] underline underline-offset-4 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Read aloud
                      </button>
                    </div>
                    <h2 className="font-editorial text-4xl sm:text-5xl leading-[0.98] text-[#111111]">
                      The Lost Photograph
                    </h2>

                    <p className="text-base sm:text-lg leading-[1.7] text-[#111111]">
                      {ENGLISH_SENTENCES.map((sentence, idx) => {
                        const highlighted = highlightedSentences.includes(idx);
                        return (
                          <span key={idx}>
                            <button
                              type="button"
                              onClick={() => handleToggleSentence(idx)}
                              aria-pressed={highlighted}
                              className={`text-left inline transition-colors cursor-pointer px-0.5 ${
                                highlighted
                                  ? "bg-[#FBE34D] text-[#111111]"
                                  : "hover:bg-[#FBE34D]/40"
                              }`}
                            >
                              {sentence}
                            </button>{" "}
                          </span>
                        );
                      })}
                    </p>
                    <p className="text-xs text-[#4A4A46]">
                      Click any sentence to highlight supporting evidence (
                      {highlightedSentences.length} selected).
                    </p>

                    {englishSupportNote && (
                      <p className="text-xs text-[#111111] bg-[#EFEAE0] px-3 py-2">
                        {englishSupportNote}
                      </p>
                    )}

                    {showVocabulary && (
                      <div className="bg-[#FFFDF8] border border-[#111111]/20 p-4 space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider">
                          Key vocabulary
                        </p>
                        <ul className="space-y-1.5 text-sm">
                          {ENGLISH_VOCABULARY.map((v) => (
                            <li key={v.word}>
                              <strong>{v.word}:</strong> {v.meaning}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {showParagraphBuilder && (
                      <div className="bg-[#FFFDF8] border border-[#111111]/20 p-4 space-y-3 text-sm">
                        <p className="text-xs font-bold uppercase tracking-wider">
                          Sentence &amp; paragraph builder (student-authored)
                        </p>
                        <p className="text-xs text-[#4A4A46]">
                          1) State your idea clearly. 2) Include a short phrase from the passage. 3) Explain the feeling it creates. Studdzi gives feedback without writing your answer for you.
                        </p>
                        <textarea
                          rows={2}
                          value={draftParagraph}
                          onChange={(e) => setDraftParagraph(e.target.value)}
                          placeholder="Draft your own sentence or short paragraph..."
                          className="w-full border border-[#111111] bg-[#F8F5ED] p-2.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => handleSubmitWorkings("typed", draftParagraph)}
                          className="px-4 py-2 bg-[#111111] text-[#F8F5ED] text-xs font-semibold cursor-pointer"
                        >
                          Check my paragraph evidence
                        </button>
                      </div>
                    )}

                    {showAnotherView && (
                      <div className="bg-[#FFFDF8] border border-[#111111]/20 p-4 text-sm space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider">
                          Multiple valid interpretations
                        </p>
                        <p>
                          One reader might focus on warmth and happiness (&ldquo;laughing in
                          the sun&rdquo;), while another might notice mystery and curiosity
                          (&ldquo;a beach she had never seen&rdquo;). Both are valid when
                          you support them with evidence from the text.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* RIGHT: THE QUESTION */}
                  <aside className="md:col-span-5 md:border-l md:border-[#111111]/25 md:pl-6 space-y-5">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]/75">
                      THE QUESTION
                    </p>
                    <h3 className="font-editorial text-3xl sm:text-4xl leading-[1.05] text-[#111111]">
                      How does the writer make the beach feel special?
                    </h3>

                    <div className="space-y-3 pt-1">
                      {/* Black primary action per README spec */}
                      <button
                        type="button"
                        onClick={() => {
                          setStage("practice");
                          setActiveInputPanel("type");
                          bumpCharacter("waiting");
                        }}
                        className="w-full inline-flex items-center justify-between gap-3 px-6 py-4 bg-[#111111] text-[#F8F5ED] text-sm sm:text-base font-semibold hover:opacity-85 transition-opacity cursor-pointer"
                      >
                        <span>Write your answer</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setStage("practice");
                          setActiveInputPanel("photo");
                          fileInputRef.current?.click();
                        }}
                        className="w-full inline-flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-[#111111] hover:bg-[#F5B9D3]/40 transition-colors cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        Photograph my writing
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setStage("practice");
                          setActiveInputPanel("digital");
                        }}
                        className="w-full inline-flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-[#111111] hover:bg-[#EFEAE0] transition-colors cursor-pointer"
                      >
                        <Grid2X2 className="w-4 h-4" />
                        Work digitally
                      </button>
                    </div>
                  </aside>
                </div>
              )}

              {/* === REVIEW STATE (METHOD-AWARE FEEDBACK) === */}
              {stage === "review" && (
                <div className="space-y-5 max-w-2xl">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#111111]/75">
                    REVIEW YOUR REASONING
                  </p>
                  {reviewResult ? (
                    <div className="bg-[#FFFDF8] border border-[#111111] p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-editorial text-3xl text-[#111111]">
                          {WORKINGS_CATEGORY_LABELS[reviewResult.category]}
                        </h2>
                        <span className="px-2.5 py-1 text-xs font-semibold bg-[#FBE34D] text-[#111111]">
                          {reviewResult.performanceMode === "INDEPENDENT"
                            ? "Independent evidence"
                            : "Assisted evidence"}
                        </span>
                      </div>
                      <p className="text-base text-[#111111] leading-relaxed">
                        {reviewResult.feedbackText}
                      </p>
                      <div className="flex flex-wrap gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setStage("practice");
                            setActiveInputPanel("photo");
                            bumpCharacter("waiting");
                          }}
                          className="px-5 py-3 bg-[#111111] text-[#F8F5ED] text-sm font-semibold cursor-pointer"
                        >
                          {reviewResult.clarificationRequired
                            ? "Retake or clarify"
                            : "Try again on paper"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStage("understand");
                            bumpCharacter("explaining");
                          }}
                          className="px-5 py-3 border border-[#111111] text-sm font-semibold cursor-pointer"
                        >
                          Revisit explanation
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#FFFDF8] border border-[#111111]/25 p-6 space-y-3">
                      <p className="text-sm text-[#4A4A46]">
                        Submit a photo of your paper workings or type your reasoning in{" "}
                        <strong>Have a go</strong> to receive method-aware feedback here.
                      </p>
                      <button
                        type="button"
                        onClick={() => setStage("practice")}
                        className="px-5 py-3 bg-[#111111] text-[#F8F5ED] text-sm font-semibold cursor-pointer"
                      >
                        Go to Have a go
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* === PROGRESSIVE HINT PANEL (SERVER-ENFORCED) === */}
              {hintResponse && (
                <div
                  role="status"
                  className="bg-[#FFFDF8] border-l-4 border-[#111111] p-5 space-y-2 max-w-2xl"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#111111]">
                      {hintResponse.status === "ENGAGEMENT_REQUIRED"
                        ? "Show a first step first"
                        : `Hint ${hintResponse.hintTier} (${hintResponse.assistanceLevel.replace("_", " ").toLowerCase()})`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setHintResponse(null)}
                      className="text-xs underline cursor-pointer"
                    >
                      Hide
                    </button>
                  </div>
                  <p className="text-sm text-[#111111] leading-relaxed">
                    {hintResponse.message}
                  </p>
                  {hintResponse.workedAnalogueLines && (
                    <ul className="pt-2 space-y-1 text-sm text-[#111111]/90 list-disc pl-5">
                      {hintResponse.workedAnalogueLines.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* === PAPER PHOTO / TYPED / DIGITAL CANVAS / MOCK VOICE PANELS === */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoSelected}
                className="sr-only"
                aria-label="Capture or select a photograph of your paper workings"
              />

              {activeInputPanel === "photo" && (
                <div className="bg-[#FFFDF8] border border-[#111111] p-5 space-y-4 max-w-2xl">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-base text-[#111111] flex items-center gap-2">
                      <Camera className="w-4 h-4" />
                      Photograph my workings (Paper-first)
                    </h3>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-semibold underline cursor-pointer"
                    >
                      {photoFileName ? "Retake photo" : "Choose or capture image"}
                    </button>
                  </div>

                  {photoPreviewUrl && (
                    <div className="max-h-52 overflow-hidden border border-[#111111]/20 bg-[#F8F5ED]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoPreviewUrl}
                        alt="Preview of photographed workings"
                        className="w-full h-48 object-contain"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[#111111]">
                      What your paper workings show (confirm or edit before review — we never guess blurry handwriting):
                    </label>
                    <textarea
                      rows={3}
                      value={photoTranscript}
                      onChange={(e) => setPhotoTranscript(e.target.value)}
                      placeholder={
                        isEnglish
                          ? "Example: The phrase 'people laughing in the sun' makes the beach feel warm and special."
                          : "Example: 3 ÷ 8 = 0.375, then 0.375 × 100 = 37.5%"
                      }
                      className="w-full border border-[#111111] bg-[#F8F5ED] p-3 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() =>
                        handleSubmitWorkings(
                          "paper_photo",
                          photoTranscript,
                          photoConfidence
                        )
                      }
                      className="px-5 py-3 bg-[#111111] text-[#F8F5ED] text-sm font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? "Checking method..." : "Check my paper workings"}
                    </button>
                    {!isEnglish && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoTranscript("3 ÷ 8 = 0.375 and 0.375 × 100 = 37.5%");
                          setPhotoConfidence(0.95);
                        }}
                        className="text-xs font-semibold underline cursor-pointer"
                      >
                        Load synthetic clear paper sample
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoTranscript("3/8 = ??? blurry");
                        setPhotoConfidence(0.42);
                      }}
                      className="text-xs text-[#4A4A46] underline cursor-pointer"
                    >
                      Test unclear handwriting check
                    </button>
                  </div>
                </div>
              )}

              {activeInputPanel === "type" && (
                <div className="bg-[#FFFDF8] border border-[#111111] p-5 space-y-3 max-w-2xl">
                  <label className="block text-sm font-semibold text-[#111111]">
                    Type your workings or answer
                  </label>
                  <textarea
                    rows={3}
                    value={typedWorkings}
                    onChange={(e) => setTypedWorkings(e.target.value)}
                    placeholder={
                      isEnglish
                        ? "Explain how the writer makes the beach feel special, using a phrase from the passage..."
                        : "Show your steps (for example: 3 ÷ 8 = 0.375, then 0.375 × 100 = 37.5%)"
                    }
                    className="w-full border border-[#111111] bg-[#F8F5ED] p-3 text-sm"
                  />
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmitWorkings("typed", typedWorkings)}
                    className="px-5 py-3 bg-[#111111] text-[#F8F5ED] text-sm font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? "Reviewing..." : "Check my reasoning"}
                  </button>
                </div>
              )}

              {activeInputPanel === "digital" && (
                <div className="bg-[#FFFDF8] border border-[#111111] p-5 space-y-3 max-w-2xl">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#111111]">
                      Optional digital working area
                    </span>
                    <button
                      type="button"
                      onClick={clearCanvas}
                      className="text-xs underline cursor-pointer"
                    >
                      Clear canvas
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={560}
                    height={160}
                    onPointerDown={startDraw}
                    onPointerMove={moveDraw}
                    onPointerUp={endDraw}
                    onPointerLeave={endDraw}
                    className="w-full h-40 bg-[#F8F5ED] border border-[#111111]/30 touch-none cursor-crosshair"
                  />
                  <input
                    type="text"
                    value={digitalNotes}
                    onChange={(e) => setDigitalNotes(e.target.value)}
                    placeholder="Optional typed summary of your digital workings..."
                    className="w-full border border-[#111111] bg-[#F8F5ED] px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      handleSubmitWorkings(
                        "digital_canvas",
                        digitalNotes || "3 ÷ 8 = 0.375, 37.5%"
                      )
                    }
                    className="px-5 py-3 bg-[#111111] text-[#F8F5ED] text-sm font-semibold cursor-pointer"
                  >
                    Submit digital workings
                  </button>
                </div>
              )}

              {activeInputPanel === "voice" && (
                <div className="bg-[#FFFDF8] border border-[#111111] p-5 space-y-3 max-w-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#111111] flex items-center gap-2">
                      <Mic className="w-4 h-4" />
                      Talk to my tutor ({useLiveVoice ? "Live OpenAI voice · US$1.00 cap" : "Mocked voice · $0.00"})
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <label className="flex items-center gap-1">
                        <span>Voice:</span>
                        <select
                          value={voiceProfileId}
                          onChange={(e) =>
                            setVoiceProfileId(e.target.value as "sage" | "coral" | "alloy")
                          }
                          className="border border-[#111111] bg-[#F8F5ED] px-1.5 py-0.5 font-semibold"
                        >
                          <option value="sage">Sage</option>
                          <option value="coral">Coral</option>
                          <option value="alloy">Alloy</option>
                        </select>
                      </label>
                      <label className="flex items-center gap-1">
                        <span>Pace:</span>
                        <select
                          value={playbackRate}
                          onChange={(e) => {
                            const rate = Number(e.target.value);
                            setPlaybackRate(rate);
                            if (audioRef.current) audioRef.current.playbackRate = rate;
                          }}
                          className="border border-[#111111] bg-[#F8F5ED] px-1.5 py-0.5 font-semibold"
                        >
                          <option value={0.85}>0.85×</option>
                          <option value={1.0}>1.0×</option>
                          <option value={1.15}>1.15×</option>
                        </select>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (audioRef.current) {
                            turnVersionRef.current += 1;
                            audioRef.current.pause();
                            audioRef.current.currentTime = 0;
                          }
                          if (typeof window !== "undefined" && "speechSynthesis" in window) {
                            window.speechSynthesis.cancel();
                          }
                          setVoiceStatus("Playback interrupted — ready when you are.");
                          bumpCharacter("waiting");
                        }}
                        className="px-2 py-0.5 border border-[#111111] font-semibold cursor-pointer"
                      >
                        Stop / interrupt
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A4A46]">
                    <span>
                      Controlled modular STT → safety &amp; educational orchestration → output screening → TTS.
                    </span>
                    <label className="inline-flex items-center gap-1.5 font-semibold text-[#111111] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useLiveVoice}
                        onChange={(e) => setUseLiveVoice(e.target.checked)}
                      />
                      Enable live OpenAI voice (founder test)
                    </label>
                  </div>
                  <p className="text-xs text-[#4A4A46]">
                    {initialVoiceRelayId ? "Resumed saved learning relay. " : ""}
                    Fictional adult-founder testing only. Responses use limited deterministic educational rules, not an unrestricted conversational AI.
                    Mock mode returns text without spoken audio. Live audio remains blocked pending approval.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleMicRecording()}
                      className={`px-3 py-2 border border-[#111111] text-xs font-semibold cursor-pointer ${
                        isRecordingMic
                          ? "bg-[#FF3B2F] text-[#F8F5ED]"
                          : "bg-[#FBE34D] text-[#111111]"
                      }`}
                    >
                      {isRecordingMic ? "Stop & send audio" : "Speak to Coral"}
                    </button>
                    <input
                      type="text"
                      value={typedWorkings}
                      onChange={(e) => setTypedWorkings(e.target.value)}
                      placeholder="Speak or type what you've figured out so far..."
                      className="flex-1 min-w-[180px] border border-[#111111] bg-[#F8F5ED] px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => void sendVoiceTurn()}
                      className="px-4 py-2 bg-[#111111] text-[#F8F5ED] text-xs font-semibold cursor-pointer"
                    >
                      Send turn
                    </button>
                  </div>
                  {activeStrategy && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 bg-[#FBE34D] border border-[#111111] font-semibold text-[#111111]">
                        Orchestration strategy: {activeStrategy.replace(/-/g, " ")}
                      </span>
                      {strategyAdapted && (
                        <span className="px-2 py-0.5 bg-[#40C9C6] border border-[#111111] font-semibold text-[#111111]">
                          Adapted strategy &amp; visual aid
                        </span>
                      )}
                    </div>
                  )}
                  {voiceReply && (
                    <div className="p-3 bg-[#F8F5ED] border border-[#111111]/20 text-sm text-[#111111]">
                      {voiceReply}
                    </div>
                  )}
                  {voiceStatus && (
                    <p className="text-xs text-[#111111] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {voiceStatus}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ACCESSIBLE ACTION BAR (Matches 05-tutor-practice, 06-maths, 07-english) */}
          <div className="pt-6 border-t border-[#111111]/20 flex flex-wrap items-center gap-4 sm:gap-6">
            {!isEnglish && stage === "understand" && (
              <button
                type="button"
                onClick={() => {
                  setStage("practice");
                  bumpCharacter("waiting");
                }}
                className="inline-flex items-center gap-4 px-7 py-3.5 bg-[#111111] text-[#F8F5ED] text-sm sm:text-base font-semibold hover:opacity-85 transition-opacity cursor-pointer"
              >
                Have a go
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {isEnglish && (
              <span className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F5B9D3] text-[#111111] text-sm font-semibold">
                <BookOpen className="w-4 h-4" />
                Support
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                setActiveInputPanel("voice");
                bumpCharacter("listening");
              }}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover:opacity-70 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              {isEnglish ? "Discuss with my tutor" : "Talk to my tutor"}
            </button>

            <button
              type="button"
              disabled={hintLoading}
              onClick={handleRequestHint}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover:opacity-70 cursor-pointer disabled:opacity-50"
            >
              <Lightbulb className="w-4 h-4" />
              {hintLoading ? "Thinking..." : "Ask for a hint"}
            </button>

            {!isEnglish ? (
              <>
                <button
                  type="button"
                  onClick={() => setActiveInputPanel("type")}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover:opacity-70 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  Type instead
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInputPanel("digital")}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover:opacity-70 cursor-pointer"
                >
                  <Grid2X2 className="w-4 h-4" />
                  Work digitally
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExplanationAngle((a) => (a === 0 ? 1 : 0));
                    setStage("understand");
                    bumpCharacter("explaining");
                  }}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover:opacity-70 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Explain differently
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStage("understand");
                    bumpCharacter("explaining");
                  }}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover:opacity-70 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Repeat
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setShowVocabulary((v) => !v)}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover:opacity-70 cursor-pointer"
                >
                  <span className="font-bold">Aa</span>
                  Key vocabulary
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEnglishSupportNote(
                      "Break it down: 1) Choose one detail from the beach description. 2) Explain what feeling that detail creates for the reader."
                    );
                    bumpCharacter("explaining");
                  }}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover:opacity-70 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  Break it down
                </button>
                <button
                  type="button"
                  onClick={() => setShowParagraphBuilder((v) => !v)}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover:opacity-70 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  Paragraph builder
                </button>
                <button
                  type="button"
                  onClick={() => setShowAnotherView((v) => !v)}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover:opacity-70 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Explore another view
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* BOTTOM NAVIGATION STRIP */}
      <div className="w-full bg-[#111111] text-[#F8F5ED] border-b border-[#F8F5ED]/15">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-3.5 flex items-center justify-between text-xs sm:text-sm font-medium">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 hover:text-[#FBE34D] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to topic
          </Link>
          <button
            type="button"
            onClick={() => {
              setStage(stage === "understand" ? "practice" : "understand");
              setReviewResult(null);
              setHintResponse(null);
            }}
            className="hover:text-[#FBE34D] transition-colors cursor-pointer"
          >
            {isEnglish ? "Next question →" : "Skip for now"}
          </button>
        </div>
      </div>
    </div>
  );
}
