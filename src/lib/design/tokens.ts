/**
 * Studdzi Phase 6B — Modular Visual Design System Tokens & Brand Voice
 *
 * Creative Philosophy: "Intelligent playfulness."
 * Status: PROVISIONAL EXPLORATORY SYSTEM — open for founder refinement.
 * All tokens are modular so the brand identity can evolve without changing
 * any underlying educational, safety, or three-vault architecture.
 */

export const STUDDZI_PALETTE = {
  electricBlue: "#079CF5",
  tomatoRed: "#FF382C",
  lemonYellow: "#FBE34D",
  bubblegumPink: "#F5B9D3",
  turquoise: "#43C8C6",
  appleGreen: "#C4D98B",
  paperWhite: "#F5F1E8",
  inkBlack: "#171717",
  inkMuted: "#4A4A46",
  paperSurface: "#FFFDF8",
  paperBorder: "#DDD6C7",
} as const;

export type StuddziColourKey = keyof typeof STUDDZI_PALETTE;

export interface SubjectIdentity {
  key: string;
  label: string;
  primaryField: string;
  secondaryAccent: string;
  inkOnPrimary: string;
  metaphorTitle: string;
  metaphorDescription: string;
  pilotActive: boolean;
}

/**
 * Expandable subject visual identity architecture.
 * Mathematics and English receive equal flagship treatment in the NZ pilot;
 * future subjects plug into the same system without redesign.
 */
export const SUBJECT_IDENTITIES: Record<string, SubjectIdentity> = {
  mathematics: {
    key: "mathematics",
    label: "Mathematics",
    primaryField: STUDDZI_PALETTE.electricBlue,
    secondaryAccent: STUDDZI_PALETTE.lemonYellow,
    inkOnPrimary: STUDDZI_PALETTE.inkBlack,
    metaphorTitle: "Segmented Citrus & Brass Compass",
    metaphorDescription:
      "Familiar physical segments and clean geometry representing fractions, proportion, and proof.",
    pilotActive: true,
  },
  english: {
    key: "english",
    label: "English",
    primaryField: STUDDZI_PALETTE.tomatoRed,
    secondaryAccent: STUDDZI_PALETTE.bubblegumPink,
    inkOnPrimary: STUDDZI_PALETTE.paperWhite,
    metaphorTitle: "Folded Book Architecture & Wooden Type",
    metaphorDescription:
      "Tactile pages and physical letterforms representing reading evidence, imagination, and voice.",
    pilotActive: true,
  },
  science: {
    key: "science",
    label: "Science",
    primaryField: STUDDZI_PALETTE.turquoise,
    secondaryAccent: STUDDZI_PALETTE.lemonYellow,
    inkOnPrimary: STUDDZI_PALETTE.inkBlack,
    metaphorTitle: "Prism & Glass Vessel",
    metaphorDescription: "Future subject identity for inquiry and observation.",
    pilotActive: false,
  },
  history: {
    key: "history",
    label: "History",
    primaryField: STUDDZI_PALETTE.appleGreen,
    secondaryAccent: STUDDZI_PALETTE.inkBlack,
    inkOnPrimary: STUDDZI_PALETTE.inkBlack,
    metaphorTitle: "Layered Archival Map",
    metaphorDescription: "Future subject identity for primary sources and chronology.",
    pilotActive: false,
  },
  geography: {
    key: "geography",
    label: "Geography",
    primaryField: STUDDZI_PALETTE.turquoise,
    secondaryAccent: STUDDZI_PALETTE.appleGreen,
    inkOnPrimary: STUDDZI_PALETTE.inkBlack,
    metaphorTitle: "Topographic Paper Relief",
    metaphorDescription: "Future subject identity for place, scale, and environment.",
    pilotActive: false,
  },
  art: {
    key: "art",
    label: "Art",
    primaryField: STUDDZI_PALETTE.bubblegumPink,
    secondaryAccent: STUDDZI_PALETTE.electricBlue,
    inkOnPrimary: STUDDZI_PALETTE.inkBlack,
    metaphorTitle: "Pigment Block & Still-Life Plinth",
    metaphorDescription: "Future subject identity for studio craft and critique.",
    pilotActive: false,
  },
};

export const PROVISIONAL_BRAND_LINES = [
  "Different brains. Different ways.",
  "Not knowing is a good start.",
  "Think outside the textbook.",
  "The art of figuring it out.",
  "Good questions. Better questions.",
] as const;

export type HomepageExplorationId = "editorial" | "graphic" | "conceptual";

export interface HomepageExplorationSpec {
  id: HomepageExplorationId;
  name: string;
  subtitle: string;
  dominantField: string;
  accentField: string;
  serifFont: string;
  sansFont: string;
  wordmarkVariant: "editorial-lowercase" | "graphic-bold" | "conceptual-object";
  summary: string;
  priorities: string[];
}

export const HOMEPAGE_EXPLORATIONS: readonly HomepageExplorationSpec[] = [
  {
    id: "editorial",
    name: "Exploration A — Editorial",
    subtitle: "Contemporary magazine & cultural publication confidence",
    dominantField: STUDDZI_PALETTE.paperWhite,
    accentField: STUDDZI_PALETTE.electricBlue,
    serifFont: "Instrument Serif (SIL OFL)",
    sansFont: "Bricolage Grotesque (SIL OFL)",
    wordmarkVariant: "editorial-lowercase",
    summary:
      "Oversized editorial serif greetings, bold asymmetrical two-column rhythm, full-bleed colour blocks for Maths and English, and concise intelligent copy.",
    priorities: [
      "Oversized editorial serif typography",
      "Bold conceptual still-life compositions",
      "Strong asymmetrical layouts with generous negative space",
      "Large uninterrupted colour fields",
      "Intelligent, concise copywriting",
    ],
  },
  {
    id: "graphic",
    name: "Exploration B — Graphic",
    subtitle: "Typographically assertive Swiss-meets-playful poster grid",
    dominantField: STUDDZI_PALETTE.lemonYellow,
    accentField: STUDDZI_PALETTE.tomatoRed,
    serifFont: "Bodoni Moda (SIL OFL)",
    sansFont: "Bricolage Grotesque / Space Grotesk (SIL OFL)",
    wordmarkVariant: "graphic-bold",
    summary:
      "Heavy colour blocking, assertive lowercase display sans, crisp 2px ink rules, unmistakable subject identities, and immediate visual hierarchy.",
    priorities: [
      "Bold contemporary sans serif typography",
      "Strong colour blocking with crisp ink rules",
      "Simple geometric compositions",
      "Distinctive subject identities",
      "Confident visual hierarchy",
    ],
  },
  {
    id: "conceptual",
    name: "Exploration C — Conceptual",
    subtitle: "Surreal physical objects as the central visual language",
    dominantField: STUDDZI_PALETTE.turquoise,
    accentField: STUDDZI_PALETTE.bubblegumPink,
    serifFont: "Instrument Serif (SIL OFL)",
    sansFont: "Space Grotesk (SIL OFL)",
    wordmarkVariant: "conceptual-object",
    summary:
      "Original conceptual object compositions (knotted pencil, segmented fraction citrus, folded book architecture) carry the mood while typography stays spare and calm.",
    priorities: [
      "Surreal visual metaphors with everyday objects",
      "Tangible physical textures and directional shadows",
      "Unexpected photographic compositions on solid fields",
      "Minimal, unhurried typography",
      "Flexible, evolving visual language",
    ],
  },
] as const;

export const TYPOGRAPHY_VOICES = [
  {
    voice: "Editorial Voice",
    role: "Large headlines, personalised greetings, brand statements",
    candidates: ["Instrument Serif (SIL OFL)", "Bodoni Moda (SIL OFL)"],
    cssVar: "var(--font-editorial)",
    accessibilityNote:
      "Used at display sizes only (>= 28px) with responsive clamp() sizing; never used for dense body copy or mathematical equations.",
  },
  {
    voice: "Graphic Voice",
    role: "Subject identities, navigation, short statements, wordmark",
    candidates: ["Bricolage Grotesque (SIL OFL)", "Space Grotesk (SIL OFL)"],
    cssVar: "var(--font-graphic)",
    accessibilityNote:
      "High x-height, clear counters, strong figure distinction at medium and bold weights.",
  },
  {
    voice: "Functional Voice",
    role: "Extended reading passages, instructions, written drafts, mathematics",
    candidates: ["Plus Jakarta Sans (SIL OFL)", "JetBrains Mono (SIL OFL) for math alignment"],
    cssVar: "var(--font-sans)",
    accessibilityNote:
      "High legibility on Paper White (#F5F1E8) with Ink Black (#171717) >= 15.8:1 contrast; clear math symbols (+, -, ×, ÷, =, °, /, <, >).",
  },
] as const;

/**
 * Relative luminance & WCAG contrast checker for automated accessibility tests.
 */
export function hexToRelativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = hexToRelativeLuminance(hexA);
  const l2 = hexToRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}
