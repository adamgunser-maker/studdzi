"use client";

import React, { useState } from "react";
import {
  FOUNDER_PHOTO_SLOTS,
  type BrandPhotoSlotId,
} from "@/lib/design/photo-slots";

interface FounderPhotoSlotProps {
  slotId: BrandPhotoSlotId;
  /** Optional override URL for founder-supplied WebP, JPEG, or PNG asset */
  srcOverride?: string;
  className?: string;
}

/**
 * Reusable borderless photographic slot integrated directly into full-bleed
 * colour fields. Automatically renders a founder-supplied WebP/JPEG/PNG when
 * present, or falls back cleanly to a minimal, unbordered studio placeholder
 * (never a cartoon SVG illustration, never a bordered card).
 */
export function FounderPhotoSlot({
  slotId,
  srcOverride,
  className = "",
}: FounderPhotoSlotProps) {
  const spec = FOUNDER_PHOTO_SLOTS[slotId];
  const [imageMissing, setImageMissing] = useState(!srcOverride);
  const src = srcOverride ?? spec.expectedPublicPath;

  return (
    <div
      className={`relative w-full overflow-hidden flex items-center justify-center ${className}`}
      style={{ backgroundColor: spec.backgroundFieldHex }}
      data-photo-slot={slotId}
      aria-label={spec.altText}
    >
      {!imageMissing && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={spec.altText}
          onError={() => setImageMissing(true)}
          className="w-full h-full object-contain block"
        />
      )}

      {imageMissing && (
        <div
          className="w-full h-full min-h-[220px] sm:min-h-[300px] lg:min-h-[380px] flex flex-col items-center justify-center text-center px-6 py-10 select-none"
          role="img"
          aria-label={`Temporary photography slot for ${spec.id} — awaiting founder-supplied image`}
        >
          {/* Minimal unbordered studio plinth silhouette — zero cartoon illustration */}
          <div
            className="w-32 h-32 sm:w-44 sm:h-44 rounded-full bg-[#171717]/[0.07] flex items-center justify-center mb-5"
            aria-hidden="true"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#171717]/[0.09]" />
          </div>
          <p className="font-graphic text-xs sm:text-sm font-semibold tracking-tight text-[#171717]/70">
            Original photography slot
          </p>
          <p className="text-[11px] text-[#171717]/55 mt-1 max-w-xs">
            Accepts founder-supplied WebP, JPEG, or PNG ({spec.recommendedAspect})
          </p>
        </div>
      )}
    </div>
  );
}
