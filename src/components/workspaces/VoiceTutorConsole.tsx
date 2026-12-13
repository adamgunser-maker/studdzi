"use client";

import React, { useState } from "react";
import {
  FileText,
  Mic,
  MicOff,
  Pause,
  RotateCcw,
  Send,
  Square,
  Volume2,
} from "lucide-react";
import {
  executeSafeVoiceTurn,
  type VoiceUiState,
} from "@/modules/voice/voice-architecture";
import type {
  TutorVisualApproach,
  TutorVisualState,
} from "@/modules/tutor/identity-and-personality";
import { TutorIdentityVisual } from "@/components/brand/ConceptualArtworks";

interface VoiceTutorConsoleProps {
  tutorName?: string;
  subject: "mathematics" | "english";
  initialPrompt: string;
  visualApproach?: TutorVisualApproach;
  reducedMotion?: boolean;
}

interface TranscriptEntry {
  speaker: "student" | "tutor";
  text: string;
  mode: "voice-simulated" | "text";
}

function mapVoiceToTutorVisual(state: VoiceUiState): TutorVisualState {
  if (state === "listening") return "listening";
  if (state === "processing") return "thinking";
  if (state === "speaking") return "speaking";
  if (state === "paused") return "paused";
  if (state === "interrupted") return "interrupted";
  return "waiting";
}

export function VoiceTutorConsole({
  tutorName = "Pip",
  subject,
  initialPrompt,
  visualApproach = "evolving_visual_identity",
  reducedMotion = false,
}: VoiceTutorConsoleProps) {
  const [voiceState, setVoiceState] = useState<VoiceUiState>("text_only");
  const [micAvailable, setMicAvailable] = useState(true);
  const [inputText, setInputText] = useState("");
  const [showTranscript, setShowTranscript] = useState(false);
  const [activeTutorMessage, setActiveTutorMessage] = useState(initialPrompt);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([
    { speaker: "tutor", text: initialPrompt, mode: "voice-simulated" },
  ]);

  async function runTurn(utterance: string, viaVoice: boolean) {
    const clean = utterance.trim();
    if (!clean) return;
    setVoiceState("processing");

    const outcome = await executeSafeVoiceTurn({
      simulatedUtterance: clean,
      microphoneAvailable: viaVoice ? micAvailable : true,
      priorTranscripts: transcript
        .filter((t) => t.speaker === "student")
        .map((t) => t.text),
      generateCandidateReply: (safeText) => {
        const lower = safeText.toLowerCase();
        if (lower.includes("break") || lower.includes("stop") || lower.includes("finish")) {
          return "Good call — taking a breather helps ideas settle. We've saved your spot whenever you're ready to come back.";
        }
        if (lower.includes("hint")) {
          return subject === "mathematics"
            ? "Here is one small nudge: look at the denominator of both bars first so the pieces are the same size."
            : "Try highlighting one exact sentence from the passage that gave you that clue.";
        }
        if (lower.includes("another way") || lower.includes("different")) {
          return subject === "mathematics"
            ? "Let's try a different angle: picture sharing one whole chocolate bar equally between friends — fewer friends means wider pieces."
            : "Let's read your sentence out loud slowly — wherever you naturally take a full breath, check whether you need a full stop or a joining word.";
        }
        return subject === "mathematics"
          ? `Thanks for sharing your thinking ("${safeText}"). Test that idea on the interactive Maths Studio below — does it match your teacher's method?`
          : `Good thinking ("${safeText}"). Check which line in the English Studio backs up your point best.`;
      },
    });

    setActiveTutorMessage(outcome.tutorReplyText);
    setTranscript((prev) => [
      ...prev,
      {
        speaker: "student",
        text: clean,
        mode: viaVoice ? "voice-simulated" : "text",
      },
      {
        speaker: "tutor",
        text: outcome.tutorReplyText,
        mode: viaVoice && !outcome.fallbackToText ? "voice-simulated" : "text",
      },
    ]);
    setVoiceState(outcome.fallbackToText ? "microphone_unavailable" : viaVoice ? "speaking" : "text_only");
    setInputText("");
  }

  return (
    <div className="border-2 border-[#171717] bg-[#FFFDF8] p-4 sm:p-5 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <TutorIdentityVisual
          approach={visualApproach}
          state={mapVoiceToTutorVisual(voiceState)}
          subject={subject}
          tutorName={tutorName}
          reducedMotion={reducedMotion}
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 bg-[#F5F1E8] border border-[#171717] text-[11px] font-mono">
            SIMULATED VOICE · ZERO AUDIO RECORDED
          </span>
          <button
            type="button"
            onClick={() => setMicAvailable((v) => !v)}
            className="px-2.5 py-1 border border-[#171717] bg-[#FFFDF8] text-[11px] font-mono cursor-pointer inline-flex items-center gap-1"
          >
            {micAvailable ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3 text-[#FF382C]" />}
            Mic: {micAvailable ? "Simulated Ready" : "Unavailable"}
          </button>
        </div>
      </div>

      {/* Focused Current Tutor Turn (NOT an endless chat wall) */}
      <div
        className="p-4 border-2 border-[#171717] bg-[#F5F1E8] space-y-2"
        aria-live="polite"
      >
        <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#4A4A46]">
          <span>
            {tutorName} (AI Tutor) · State: {voiceState.replace("_", " ")}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setVoiceState("speaking")}
              aria-label="Replay tutor message"
              className="px-2 py-1 border border-[#171717] bg-[#FFFDF8] text-[#171717] cursor-pointer inline-flex items-center gap-1"
            >
              <Volume2 className="w-3 h-3" /> Replay
            </button>
            <button
              type="button"
              onClick={() => setVoiceState("paused")}
              aria-label="Pause tutor"
              className="px-2 py-1 border border-[#171717] bg-[#FFFDF8] text-[#171717] cursor-pointer inline-flex items-center gap-1"
            >
              <Pause className="w-3 h-3" /> Pause
            </button>
            <button
              type="button"
              onClick={() => setVoiceState("interrupted")}
              aria-label="Interrupt tutor"
              className="px-2 py-1 border border-[#171717] bg-[#FFFDF8] text-[#171717] cursor-pointer inline-flex items-center gap-1"
            >
              <Square className="w-3 h-3" /> Interrupt
            </button>
          </div>
        </div>
        <p className="text-base text-[#171717] leading-relaxed font-medium">
          {activeTutorMessage}
        </p>
      </div>

      {/* Quick Natural Conversation Controls */}
      <div className="flex flex-wrap gap-2">
        {[
          "Can I have a small hint?",
          "Explain it another way please",
          "Can we take a short break?",
        ].map((quick) => (
          <button
            key={quick}
            type="button"
            onClick={() => runTurn(quick, true)}
            className="px-3 py-1.5 border-2 border-[#171717] bg-[#FFFDF8] hover:bg-[#FBE34D] text-xs font-graphic font-semibold cursor-pointer min-h-[38px]"
          >
            {quick}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          className="px-3 py-1.5 border-2 border-[#171717]/40 bg-[#F5F1E8] text-xs font-mono cursor-pointer inline-flex items-center gap-1 ml-auto"
        >
          <FileText className="w-3.5 h-3.5" />
          {showTranscript ? "Hide Transcript" : `Transcript (${transcript.length})`}
        </button>
      </div>

      {/* Unified Voice + Text Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runTurn(inputText, false);
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type your reasoning, or click Speak (Simulated)..."
          aria-label="Message your AI tutor"
          className="flex-1 px-3.5 py-2.5 border-2 border-[#171717] bg-[#FFFDF8] text-sm min-h-[44px]"
        />
        <button
          type="button"
          onClick={() => {
            setVoiceState("listening");
            runTurn(
              inputText ||
                (subject === "mathematics"
                  ? "I think 3/4 is bigger than 5/8 because 3/4 equals 6/8"
                  : "Sentence 4 shows Tane knows the jetty because he counted fourteen paces in the dark"),
              true
            );
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border-2 border-[#171717] bg-[#FBE34D] text-[#171717] text-xs font-graphic font-bold cursor-pointer min-h-[44px]"
        >
          <Mic className="w-4 h-4" />
          Speak (Simulated)
        </button>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-xs font-graphic font-bold hover:bg-[#079CF5] hover:text-[#171717] cursor-pointer min-h-[44px]"
        >
          <Send className="w-4 h-4" />
          Send Text
        </button>
      </form>

      {showTranscript && (
        <div className="border-t-2 border-[#171717] pt-3 space-y-2 max-h-48 overflow-y-auto">
          {transcript.map((item, idx) => (
            <div key={idx} className="text-xs flex gap-2">
              <span className="font-mono uppercase font-bold shrink-0">
                {item.speaker === "tutor" ? tutorName : "Student"}:
              </span>
              <span className="text-[#171717]">{item.text}</span>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setTranscript([
                { speaker: "tutor", text: initialPrompt, mode: "voice-simulated" },
              ])
            }
            className="text-[11px] font-mono text-[#4A4A46] inline-flex items-center gap-1 hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset simulated transcript
          </button>
        </div>
      )}
    </div>
  );
}
