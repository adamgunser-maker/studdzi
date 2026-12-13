"use client";

import React from "react";
import type { TutorVisualApproach, TutorVisualState } from "@/modules/tutor/identity-and-personality";

interface ConceptualStillLifeProps {
  concept: "fraction-citrus" | "folded-book" | "knotted-pencil" | "compass-apple";
  className?: string;
  showPlaceholderBadge?: boolean;
}

/**
 * Original Phase 6B conceptual still-life placeholder compositions.
 * Inspired by bold graphic editorial principles (saturated uninterrupted fields,
 * familiar physical objects in unexpected arrangements, directional shadows).
 * Explicitly marked as provisional original placeholders — NOT copyrighted artworks
 * or paid stock/AI photography.
 */
export function ConceptualStillLife({
  concept,
  className = "",
  showPlaceholderBadge = true,
}: ConceptualStillLifeProps) {
  const meta = {
    "fraction-citrus": {
      bg: "#079CF5",
      label: "Mathematics · Segmented Citrus",
      aria: "Conceptual still-life placeholder: citrus fruit segmented into three-quarters and one-quarter on Electric Blue",
    },
    "folded-book": {
      bg: "#FF382C",
      label: "English · Folded Book Bridge",
      aria: "Conceptual still-life placeholder: open hardcover book folded into an architectural arch with wooden letter blocks on Tomato Red",
    },
    "knotted-pencil": {
      bg: "#FBE34D",
      label: "Curiosity · Knotted Pencil",
      aria: "Conceptual still-life placeholder: yellow graphite pencil tied in a gentle loop on Lemon Yellow",
    },
    "compass-apple": {
      bg: "#43C8C6",
      label: "Discovery · Brass Compass & Apple",
      aria: "Conceptual still-life placeholder: brass geometric compass measuring a sliced green apple on Turquoise",
    },
  }[concept];

  return (
    <div
      className={`relative overflow-hidden border-2 border-[#171717] ${className}`}
      style={{ backgroundColor: meta.bg }}
      role="img"
      aria-label={meta.aria}
    >
      <svg
        viewBox="0 0 400 280"
        className="w-full h-full block"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <filter id={`shadow-${concept}`} x="-10%" y="-10%" width="130%" height="130%">
            <feDropShadow dx="8" dy="10" stdDeviation="0" floodColor="#171717" floodOpacity="0.22" />
          </filter>
        </defs>

        {concept === "fraction-citrus" && (
          <g filter={`url(#shadow-${concept})`}>
            {/* 3/4 main citrus body */}
            <path
              d="M190 148 L190 58 A90 90 0 1 0 280 148 Z"
              fill="#FBE34D"
              stroke="#171717"
              strokeWidth="4"
            />
            <path
              d="M190 148 L190 74 A74 74 0 1 0 264 148 Z"
              fill="#FFFDF8"
              stroke="#171717"
              strokeWidth="2.5"
            />
            {/* Citrus segments */}
            <line x1="190" y1="148" x2="138" y2="96" stroke="#171717" strokeWidth="2.5" />
            <line x1="190" y1="148" x2="116" y2="148" stroke="#171717" strokeWidth="2.5" />
            <line x1="190" y1="148" x2="138" y2="200" stroke="#171717" strokeWidth="2.5" />
            <line x1="190" y1="148" x2="190" y2="222" stroke="#171717" strokeWidth="2.5" />
            <line x1="190" y1="148" x2="242" y2="200" stroke="#171717" strokeWidth="2.5" />

            {/* Detached 1/4 slice hovering playfully */}
            <g transform="translate(18,-14)">
              <path
                d="M195 142 L195 54 A88 88 0 0 1 283 142 Z"
                fill="#FF382C"
                stroke="#171717"
                strokeWidth="4"
              />
              <path
                d="M204 134 L204 70 A64 64 0 0 1 268 134 Z"
                fill="#F5B9D3"
                stroke="#171717"
                strokeWidth="2"
              />
              <line x1="204" y1="134" x2="248" y2="90" stroke="#171717" strokeWidth="2" />
            </g>
          </g>
        )}

        {concept === "fraction-citrus" && (
          <text
            x="292"
            y="84"
            fontFamily="var(--font-jetbrains-mono), monospace"
            fontSize="18"
            fontWeight="700"
            fill="#171717"
          >
            3/4 + 1/4
          </text>
        )}

        {concept === "folded-book" && (
          <g filter={`url(#shadow-${concept})`}>
            {/* Hardcover book folded into an architectural arch */}
            <path
              d="M65 215 L110 100 L200 132 L290 100 L335 215 L200 185 Z"
              fill="#F5F1E8"
              stroke="#171717"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M110 100 L200 132 L200 185 L65 215 Z"
              fill="#F5B9D3"
              stroke="#171717"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Page rules */}
            <line x1="200" y1="132" x2="200" y2="185" stroke="#171717" strokeWidth="4" />
            <line x1="220" y1="138" x2="278" y2="120" stroke="#171717" strokeWidth="2.5" />
            <line x1="220" y1="154" x2="286" y2="136" stroke="#171717" strokeWidth="2.5" />
            <line x1="220" y1="170" x2="294" y2="152" stroke="#171717" strokeWidth="2.5" />

            {/* Tactile wooden letter blocks balancing above */}
            <rect x="132" y="42" width="44" height="44" fill="#FBE34D" stroke="#171717" strokeWidth="3.5" transform="rotate(-8 154 64)" />
            <text x="145" y="72" fontFamily="Georgia, serif" fontSize="28" fontWeight="700" fill="#171717" transform="rotate(-8 154 64)">
              A
            </text>
            <rect x="218" y="36" width="44" height="44" fill="#FFFDF8" stroke="#171717" strokeWidth="3.5" transform="rotate(9 240 58)" />
            <text x="232" y="67" fontFamily="Georgia, serif" fontSize="26" fontStyle="italic" fill="#171717" transform="rotate(9 240 58)">
              ?
            </text>
          </g>
        )}

        {concept === "knotted-pencil" && (
          <g filter={`url(#shadow-${concept})`}>
            {/* Pencil tied in a crisp playful loop */}
            <path
              d="M55 180 C120 180, 145 75, 200 75 C255 75, 240 190, 185 190 C135 190, 150 115, 235 125 L312 125"
              fill="none"
              stroke="#171717"
              strokeWidth="22"
              strokeLinecap="round"
            />
            <path
              d="M55 180 C120 180, 145 75, 200 75 C255 75, 240 190, 185 190 C135 190, 150 115, 235 125 L312 125"
              fill="none"
              stroke="#079CF5"
              strokeWidth="14"
              strokeLinecap="round"
            />
            {/* Eraser cap */}
            <rect x="34" y="169" width="26" height="22" rx="4" fill="#F5B9D3" stroke="#171717" strokeWidth="3.5" />
            {/* Sharpened wood tip + graphite */}
            <polygon points="312,114 352,125 312,136" fill="#F5F1E8" stroke="#171717" strokeWidth="3.5" strokeLinejoin="round" />
            <polygon points="338,121 352,125 338,129" fill="#171717" />
          </g>
        )}

        {concept === "compass-apple" && (
          <g filter={`url(#shadow-${concept})`}>
            {/* Sliced green apple */}
            <circle cx="195" cy="172" r="58" fill="#C4D98B" stroke="#171717" strokeWidth="4" />
            <circle cx="195" cy="172" r="14" fill="#F5F1E8" stroke="#171717" strokeWidth="3" />
            {/* Brass compass legs measuring the diameter */}
            <line x1="195" y1="44" x2="132" y2="212" stroke="#171717" strokeWidth="7" strokeLinecap="round" />
            <line x1="195" y1="44" x2="258" y2="212" stroke="#171717" strokeWidth="7" strokeLinecap="round" />
            <circle cx="195" cy="44" r="14" fill="#FBE34D" stroke="#171717" strokeWidth="4" />
          </g>
        )}
      </svg>

      {showPlaceholderBadge && (
        <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-[#171717] text-[#F5F1E8] text-[10px] font-mono tracking-wide uppercase">
          Provisional Concept · {meta.label}
        </span>
      )}
    </div>
  );
}

interface TutorIdentityVisualProps {
  approach: TutorVisualApproach;
  state: TutorVisualState;
  subject: "mathematics" | "english";
  tutorName: string;
  reducedMotion?: boolean;
}

const STATE_LABELS: Record<TutorVisualState, string> = {
  waiting: "Ready",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
  paused: "Paused",
  interrupted: "Interrupted",
};

/**
 * Renders Approach A (Physical Character) or Approach B (Evolving Visual Identity)
 * or minimal text-only mode. Zero glowing AI orbs; always clearly AI.
 */
export function TutorIdentityVisual({
  approach,
  state,
  subject,
  tutorName,
  reducedMotion = false,
}: TutorIdentityVisualProps) {
  if (approach === "minimal_none") {
    return (
      <div className="inline-flex items-center gap-2.5 px-3.5 py-2 border-2 border-[#171717] bg-[#FFFDF8]">
        <span className="w-2.5 h-2.5 bg-[#079CF5] inline-block" aria-hidden="true" />
        <span className="text-xs font-mono uppercase tracking-wider text-[#171717]">
          {tutorName} (AI Tutor) · {STATE_LABELS[state]}
        </span>
      </div>
    );
  }

  const animateClass =
    !reducedMotion && (state === "listening" || state === "speaking")
      ? "studdzi-gentle-float"
      : "";

  if (approach === "physical_character") {
    const bg = state === "listening" ? "#FBE34D" : state === "speaking" ? "#43C8C6" : "#F5F1E8";
    return (
      <div
        className="border-2 border-[#171717] p-3 flex items-center gap-3.5"
        style={{ backgroundColor: bg }}
        aria-label={`${tutorName} AI tutor physical sculpture currently ${STATE_LABELS[state]}`}
      >
        <svg
          width="58"
          height="58"
          viewBox="0 0 64 64"
          className={`shrink-0 ${animateClass}`}
          aria-hidden="true"
        >
          {/* Tactile wooden sculpture plinth + subtle geometric eyes */}
          <rect x="12" y="14" width="40" height="38" fill="#FFFDF8" stroke="#171717" strokeWidth="3" />
          <rect x="20" y="6" width="24" height="8" fill="#FF382C" stroke="#171717" strokeWidth="3" />
          <circle cx="25" cy="30" r="3.5" fill="#171717" />
          <circle cx="39" cy="30" r="3.5" fill="#171717" />
          {/* Subtle mouth line adapts calmly to state */}
          {state === "speaking" ? (
            <rect x="26" y="40" width="12" height="5" fill="#079CF5" stroke="#171717" strokeWidth="2" />
          ) : state === "thinking" ? (
            <line x1="26" y1="42" x2="38" y2="39" stroke="#171717" strokeWidth="2.5" />
          ) : (
            <line x1="26" y1="41" x2="38" y2="41" stroke="#171717" strokeWidth="2.5" />
          )}
        </svg>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-graphic font-bold text-sm text-[#171717]">
              {tutorName}
            </span>
            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-[#171717] text-[#F5F1E8]">
              AI Tutor · {STATE_LABELS[state]}
            </span>
          </div>
          <p className="text-[11px] text-[#171717]/80 mt-0.5">
            Approach A · Tactile Physical Sculpture (Provisional)
          </p>
        </div>
      </div>
    );
  }

  // Approach B — Evolving Visual Identity (character-free, shifts with subject)
  const fieldColor = subject === "mathematics" ? "#079CF5" : "#FF382C";
  const inkColor = subject === "mathematics" ? "#171717" : "#F5F1E8";

  return (
    <div
      className="border-2 border-[#171717] p-3 flex items-center gap-3.5"
      style={{ backgroundColor: fieldColor, color: inkColor }}
      aria-label={`${tutorName} AI tutor evolving visual identity for ${subject}, currently ${STATE_LABELS[state]}`}
    >
      <svg
        width="56"
        height="56"
        viewBox="0 0 64 64"
        className={`shrink-0 ${animateClass}`}
        aria-hidden="true"
      >
        {subject === "mathematics" ? (
          <>
            <path d="M32 32 L32 8 A24 24 0 1 0 56 32 Z" fill="#FBE34D" stroke="#171717" strokeWidth="3" />
            <path d="M36 28 L36 8 A20 20 0 0 1 56 28 Z" fill="#FFFDF8" stroke="#171717" strokeWidth="3" />
          </>
        ) : (
          <>
            <path d="M8 46 L18 18 L32 24 L46 18 L56 46 L32 40 Z" fill="#F5F1E8" stroke="#171717" strokeWidth="3" strokeLinejoin="round" />
            <line x1="32" y1="24" x2="32" y2="40" stroke="#171717" strokeWidth="3" />
          </>
        )}
      </svg>
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-graphic font-bold text-sm">
            {tutorName}
          </span>
          <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-[#171717] text-[#F5F1E8]">
            AI Tutor · {STATE_LABELS[state]}
          </span>
        </div>
        <p className="text-[11px] opacity-90 mt-0.5">
          Approach B · Evolving {subject === "mathematics" ? "Maths" : "English"} Identity (Provisional)
        </p>
      </div>
    </div>
  );
}
