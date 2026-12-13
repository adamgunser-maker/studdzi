"use client";

import React from "react";

export type WordmarkVariant =
  | "editorial-lowercase"
  | "graphic-bold"
  | "conceptual-object";

interface StuddziWordmarkProps {
  variant?: WordmarkVariant;
  size?: "sm" | "md" | "lg";
  inkColor?: string;
  accentColor?: string;
  className?: string;
}

/**
 * Three provisional Studdzi wordmark explorations for founder review.
 * Lowercase, confident typographic construction, legible at small sizes,
 * compatible with light, dark, and saturated colour fields.
 */
export function StuddziWordmark({
  variant = "editorial-lowercase",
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
      : "text-2xl sm:text-[26px]";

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
          {/* Minimal segmented circle + dot: proportion + curiosity */}
          <path d="M12 2A10 10 0 0 1 22 12H12V2Z" fill={accentColor} />
          <path d="M10 4A10 10 0 1 0 20 14H10V4Z" fill={inkColor} />
        </svg>
        <span>studdzi</span>
      </span>
    );
  }

  // Default: Exploration A — Editorial Lowercase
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
