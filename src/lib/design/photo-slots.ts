export type PhotoSlotId =
  | "marketing-hero"
  | "marketing-maths"
  | "marketing-english"
  | "marketing-discovery"
  | "marketing-understanding"
  | "marketing-progress"
  | "student-hero"
  | "student-maths"
  | "student-english";

export interface PhotoSlotSpec {
  id: PhotoSlotId;
  title: string;
  assetPath: string;
  alt: string;
  surfaceColour: string;
  recommendedAspect: string;
  priority?: boolean;
}

/**
 * Approved Phase 6B.2 conceptual photography slots supplied in Studdzi-Production-Handover.zip.
 * All six photographs are optimised WebP versions of the original 1536x1024 studio stills.
 */
export const FOUNDER_PHOTO_SLOTS: Record<PhotoSlotId, PhotoSlotSpec> = {
  "marketing-hero": {
    id: "marketing-hero",
    title: "Curiosity — Knotted yellow pencil",
    assetPath: "/brand-assets/hero-object.webp",
    alt: "A yellow pencil tied in a playful knot on an Electric Blue background",
    surfaceColour: "#079CF5",
    recommendedAspect: "3:2",
    priority: true,
  },
  "marketing-maths": {
    id: "marketing-maths",
    title: "Mathematics — Segmented orange",
    assetPath: "/brand-assets/maths-object.webp",
    alt: "An orange sliced into clear fractional segments on a Lemon Yellow background",
    surfaceColour: "#FBE34D",
    recommendedAspect: "3:2",
  },
  "marketing-english": {
    id: "marketing-english",
    title: "English — Book taking flight",
    assetPath: "/brand-assets/english-object.webp",
    alt: "An open book with pages rising like a bird in flight on a Bubblegum Pink background",
    surfaceColour: "#F5B9D3",
    recommendedAspect: "3:2",
  },
  "marketing-discovery": {
    id: "marketing-discovery",
    title: "Discovery — Pencil-shaving question mark",
    assetPath: "/brand-assets/discovery.webp",
    alt: "A question mark formed from wooden pencil shavings on a Tomato Red background",
    surfaceColour: "#FF382C",
    recommendedAspect: "3:2",
  },
  "marketing-understanding": {
    id: "marketing-understanding",
    title: "Understanding — Tangled red cord",
    assetPath: "/brand-assets/understanding.webp",
    alt: "A red cord untangling from a knot into a straight line",
    surfaceColour: "#F8F5ED",
    recommendedAspect: "3:2",
  },
  "marketing-progress": {
    id: "marketing-progress",
    title: "Progress — Staircase emerging from a book",
    assetPath: "/brand-assets/progress.webp",
    alt: "A miniature staircase rising out of an open book",
    surfaceColour: "#F8F5ED",
    recommendedAspect: "3:2",
  },
  "student-hero": {
    id: "student-hero",
    title: "Student Home — Knotted yellow pencil",
    assetPath: "/brand-assets/hero-object.webp",
    alt: "A yellow pencil tied in a knot on Electric Blue",
    surfaceColour: "#079CF5",
    recommendedAspect: "3:2",
    priority: true,
  },
  "student-maths": {
    id: "student-maths",
    title: "Student Maths — Segmented orange",
    assetPath: "/brand-assets/maths-object.webp",
    alt: "Segmented orange representing fractions and mathematics",
    surfaceColour: "#FBE34D",
    recommendedAspect: "3:2",
  },
  "student-english": {
    id: "student-english",
    title: "Student English — Book taking flight",
    assetPath: "/brand-assets/english-object.webp",
    alt: "Open book with pages shaped like wings representing reading and writing",
    surfaceColour: "#F5B9D3",
    recommendedAspect: "3:2",
  },
};
