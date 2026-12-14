"use client";

import React, { useEffect, useState } from "react";

export type TutorCharacterState =
  | "listening"
  | "thinking"
  | "understanding"
  | "explaining"
  | "encouraging"
  | "celebrating"
  | "reassuring"
  | "waiting";

const STATE_METADATA: Record<
  TutorCharacterState,
  { label: string; durationMs: number; alt: string }
> = {
  listening: {
    label: "Listening",
    durationMs: 1620,
    alt: "Studdzi AI tutor character listening attentively",
  },
  thinking: {
    label: "Thinking",
    durationMs: 2020,
    alt: "Studdzi AI tutor character thinking through your work",
  },
  understanding: {
    label: "Understanding",
    durationMs: 1170,
    alt: "Studdzi AI tutor character acknowledging your response",
  },
  explaining: {
    label: "Explaining",
    durationMs: 1350,
    alt: "Studdzi AI tutor character explaining a step",
  },
  encouraging: {
    label: "Encouraging",
    durationMs: 1080,
    alt: "Studdzi AI tutor character encouraging your effort",
  },
  celebrating: {
    label: "Nice work",
    durationMs: 990,
    alt: "Studdzi AI tutor character celebrating your breakthrough",
  },
  reassuring: {
    label: "Let's try another way",
    durationMs: 1620,
    alt: "Studdzi AI tutor character offering calm reassurance",
  },
  waiting: {
    label: "Waiting quietly",
    durationMs: 2570,
    alt: "Studdzi AI tutor character waiting quietly while you work",
  },
};

interface TutorCharacterProps {
  state: TutorCharacterState;
  /** Increment to trigger a one-shot event animation on the same state */
  triggerKey?: number;
  /** Compact size for subtle sidebar presence */
  size?: "sm" | "md" | "lg";
  /** Quiet mode during independent paper work */
  quiet?: boolean;
  className?: string;
}

/**
 * Approved Studdzi Tutor Character (Stage 7.2 prototype WebP + static accessibility alternatives).
 * - Pink semicircular head, blue spherical body, expressive eyes, brief yellow accents.
 * - Event-triggered playback only (no continuous autoplay); returns to static frame after clip.
 * - Respects both OS prefers-reduced-motion and the in-app Motion: Reduced toggle.
 * - Always renders an independent text status label.
 */
export function TutorCharacter({
  state,
  triggerKey = 0,
  size = "md",
  quiet = false,
  className = "",
}: TutorCharacterProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);
  const [playNonce, setPlayNonce] = useState(0);

  useEffect(() => {
    const checkMotion = () => {
      const osReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const appReduced =
        typeof document !== "undefined" &&
        document.documentElement.dataset.reducedMotion === "true";
      setPrefersReducedMotion(osReduced || appReduced);
    };

    checkMotion();
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", checkMotion);

    const observer = new MutationObserver(checkMotion);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-reduced-motion"],
    });

    return () => {
      mq.removeEventListener("change", checkMotion);
      observer.disconnect();
    };
  }, []);

  // Event-triggered playback: play once per state change or triggerKey bump, then return to static.
  // For "waiting", replay occasionally after 20 seconds of stillness (per manifest 15-30s rule).
  useEffect(() => {
    if (prefersReducedMotion || quiet) {
      setIsAnimating(false);
      return;
    }

    const meta = STATE_METADATA[state];
    setIsAnimating(true);
    setPlayNonce((n) => n + 1);

    const stopTimer = setTimeout(() => {
      setIsAnimating(false);
    }, meta.durationMs + 80);

    let waitingReplayTimer: ReturnType<typeof setTimeout> | undefined;
    if (state === "waiting") {
      waitingReplayTimer = setTimeout(() => {
        setIsAnimating(true);
        setPlayNonce((n) => n + 1);
      }, 20000);
    }

    return () => {
      clearTimeout(stopTimer);
      if (waitingReplayTimer) clearTimeout(waitingReplayTimer);
    };
  }, [state, triggerKey, prefersReducedMotion, quiet]);

  const meta = STATE_METADATA[state];
  const src =
    isAnimating && !prefersReducedMotion && !quiet
      ? `/brand-assets/character/${state}.webp?v=${playNonce}`
      : `/brand-assets/character/${state}-static.webp`;

  const sizeClass =
    size === "sm"
      ? "w-28 sm:w-32"
      : size === "lg"
      ? "w-44 sm:w-56"
      : "w-36 sm:w-44";

  return (
    <figure
      className={`inline-flex flex-col items-center gap-2 select-none ${
        quiet ? "opacity-80" : "opacity-100"
      } transition-opacity ${className}`}
      aria-live="polite"
    >
      <div className={`${sizeClass} aspect-[2/1] overflow-hidden bg-[#F8F5ED]`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={meta.alt}
          width={640}
          height={320}
          className="w-full h-full object-contain block mix-blend-multiply"
        />
      </div>
      <figcaption className="text-[11px] font-medium uppercase tracking-wider text-[#111111]/70">
        AI Tutor · {meta.label}
      </figcaption>
    </figure>
  );
}
