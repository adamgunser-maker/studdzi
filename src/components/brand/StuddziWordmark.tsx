"use client";

import React from "react";

export type WordmarkVariant =
  | "working-bold-sans"
  | "editorial-lowercase"
  | "graphic-bold"
  | "conceptual-object";

interface StuddziWordmarkProps {
  variant?: WordmarkVariant;
  size?: "sm" | "md" | "lg" | "xl";
  inkColor?: string;
  accentColor?: string;
  className?: string;
}

/**
 * Working Studdzi wordmark (Phase 6B.1: bold lowercase sans serif "studdzi.")
 * plus the three prior Phase 6B exploratory variants preserved for comparison
 * inside /founder-demo. Not final until approved by the founder.
 */
export function StuddziWordmark({
  variant = "working-bold-sans",
  size = "md",
  inkColor = "#171717",
  accentColor = "#FF382C",
  className = "",
}: StuddziWordmarkProps) {
  const sizeClass =
    size === "sm"
      ? "text-xl"
      : size === "lg"
      ? "text-4xl sm:text-5xl"
      : size === "xl"
      ? "text-5xl sm:text-6xl"
      : "text-3xl sm:text-[34px]";

  if (variant === "working-bold-sans") {
    return (
      <span
        className={`inline-flex items-baseline font-graphic font-extrabold tracking-[-0.055em] leading-none select-none ${sizeClass} ${className}`}
        style={{ color: inkColor }}
        aria-label="studdzi."
      >
        <span>studdzi.</span>
      </span>
    );
  }

  if (variant === "graphic-bold") {
    return (
      <span
        className={`inline-flex items-baseline font-graphic font-extrabold tracking-[-0.045em] leading-none select-none ${sizeClass} ${className}`}
        style={{ color: inkColor }}
        aria-label="studdzi"
      >
        <span>studd</span>
        <span
          className="inline-block -rotate-6 origin-bottom transition-transform"
          style={{ color: accentColor }}
        >
          z
        </span>
        <span>i</span>
        <span
          className="inline-block w-[0.2em] h-[0.2em] ml-0.5 rounded-none"
          style={{ backgroundColor: accentColor }}
          aria-hidden="true"
        />
      </span>
    );
  }

  if (variant === "conceptual-object") {
    return (
      <span
        className={`inline-flex items-center gap-2 font-space font-bold tracking-[-0.03em] leading-none select-none ${sizeClass} ${className}`}
        style={{ color: inkColor }}
        aria-label="studdzi"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path d="M12 2A10 10 0 0 1 22 12H12V2Z" fill={accentColor} />
          <path d="M10 4A10 10 0 1 0 20 14H10V4Z" fill={inkColor} />
        </svg>
        <span>studdzi</span>
      </span>
    );
  }

  // Preserved Exploration A — Editorial Lowercase
  return (
    <span
      className={`inline-flex items-baseline font-editorial font-normal tracking-[-0.02em] leading-none select-none ${sizeClass} ${className}`}
      style={{ color: inkColor }}
      aria-label="studdzi"
    >
      <span>studd</span>
      <span className="italic" style={{ color: accentColor }}>
        z
      </span>
      <span>i</span>
    </span>
  );
}
