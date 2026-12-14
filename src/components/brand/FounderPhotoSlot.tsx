"use client";

import React, { useState } from "react";
import { FOUNDER_PHOTO_SLOTS, type PhotoSlotId } from "@/lib/design/photo-slots";

interface FounderPhotoSlotProps {
  slotId: PhotoSlotId;
  className?: string;
  objectPosition?: string;
}

/**
 * Borderless conceptual photography slot integrating the founder-supplied studio stills
 * directly into flat colour fields with zero card frames or decorative clutter.
 */
export function FounderPhotoSlot({
  slotId,
  className = "",
  objectPosition = "center",
}: FounderPhotoSlotProps) {
  const spec = FOUNDER_PHOTO_SLOTS[slotId];
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={spec.alt}
        className={`relative w-full overflow-hidden flex items-center justify-center ${className}`}
        style={{ backgroundColor: spec.surfaceColour }}
      >
        <span className="text-xs font-medium text-[#111111]/60 px-4 text-center">
          {spec.title}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden ${className}`}
      style={{ backgroundColor: spec.surfaceColour }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={spec.assetPath}
        alt={spec.alt}
        loading="eager"
        decoding="sync"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover block"
        style={{ objectPosition }}
      />
    </div>
  );
}
