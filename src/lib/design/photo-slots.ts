/**
 * Studdzi Phase 6B.1 — Reusable Founder-Supplied Photographic Asset Slots
 *
 * The founder will supply original art-directed conceptual still-life photography
 * (.webp, .jpg, .jpeg, or .png) placed in public/brand-assets/.
 * Until supplied, each slot renders a minimal, borderless placeholder integrated
 * directly into its full-bleed colour field (zero cartoon SVG illustrations,
 * zero stock photography, zero paid AI image generation).
 */

export type BrandPhotoSlotId =
  | "marketing-hero"
  | "marketing-maths"
  | "marketing-english"
  | "student-maths"
  | "student-english";

export interface BrandPhotoSlotSpec {
  id: BrandPhotoSlotId;
  /** Workspace-relative public URL when the founder drops the file into public/brand-assets/ */
  expectedPublicPath: string;
  acceptedFormats: readonly ("webp" | "jpg" | "jpeg" | "png")[];
  recommendedAspect: string;
  backgroundFieldHex: string;
  artDirectionBrief: string;
  altText: string;
  provenanceStatus: "AWAITING_FOUNDER_ORIGINAL_PHOTOGRAPHY";
}

export const FOUNDER_PHOTO_SLOTS: Record<BrandPhotoSlotId, BrandPhotoSlotSpec> = {
  "marketing-hero": {
    id: "marketing-hero",
    expectedPublicPath: "/brand-assets/hero-object.webp",
    acceptedFormats: ["webp", "jpg", "jpeg", "png"],
    recommendedAspect: "4:5 or 1:1 (min 1400px)",
    backgroundFieldHex: "#079CF5",
    artDirectionBrief:
      "Single large conceptual physical object shot against Electric Blue (#079CF5) with crisp directional studio lighting and clean shadow — representing curiosity and figuring things out.",
    altText: "Studdzi conceptual still-life hero photograph",
    provenanceStatus: "AWAITING_FOUNDER_ORIGINAL_PHOTOGRAPHY",
  },
  "marketing-maths": {
    id: "marketing-maths",
    expectedPublicPath: "/brand-assets/maths-object.webp",
    acceptedFormats: ["webp", "jpg", "jpeg", "png"],
    recommendedAspect: "4:3 (min 1400px)",
    backgroundFieldHex: "#FBE34D",
    artDirectionBrief:
      "Single familiar physical object manipulated to show proportion, pattern, or geometry directly on Lemon Yellow (#FBE34D).",
    altText: "Conceptual still-life photograph representing Mathematics",
    provenanceStatus: "AWAITING_FOUNDER_ORIGINAL_PHOTOGRAPHY",
  },
  "marketing-english": {
    id: "marketing-english",
    expectedPublicPath: "/brand-assets/english-object.webp",
    acceptedFormats: ["webp", "jpg", "jpeg", "png"],
    recommendedAspect: "4:3 (min 1400px)",
    backgroundFieldHex: "#F5B9D3",
    artDirectionBrief:
      "Single tactile book, paper, or physical letterform object shot directly on Bubblegum Pink (#F5B9D3) representing imagination and reading between the lines.",
    altText: "Conceptual still-life photograph representing English",
    provenanceStatus: "AWAITING_FOUNDER_ORIGINAL_PHOTOGRAPHY",
  },
  "student-maths": {
    id: "student-maths",
    expectedPublicPath: "/brand-assets/student-maths.webp",
    acceptedFormats: ["webp", "jpg", "jpeg", "png"],
    recommendedAspect: "16:10 (min 1200px)",
    backgroundFieldHex: "#FBE34D",
    artDirectionBrief:
      "Clean studio still-life object representing fractions or mathematical structure integrated directly into Lemon Yellow (#FBE34D).",
    altText: "Mathematics workspace conceptual photograph",
    provenanceStatus: "AWAITING_FOUNDER_ORIGINAL_PHOTOGRAPHY",
  },
  "student-english": {
    id: "student-english",
    expectedPublicPath: "/brand-assets/student-english.webp",
    acceptedFormats: ["webp", "jpg", "jpeg", "png"],
    recommendedAspect: "16:10 (min 1200px)",
    backgroundFieldHex: "#F5B9D3",
    artDirectionBrief:
      "Clean studio still-life object representing reading and written voice integrated directly into Bubblegum Pink (#F5B9D3).",
    altText: "English workspace conceptual photograph",
    provenanceStatus: "AWAITING_FOUNDER_ORIGINAL_PHOTOGRAPHY",
  },
};
