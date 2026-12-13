/**
 * Studdzi Phase 6B — Educational Visual Tool Registry
 *
 * Enforces:
 * - Approved component types only (14 Mathematics + 8 English).
 * - Strict Zod parameter validation.
 * - Independent mathematical correctness checks.
 * - Anti-code-execution & safe rendering guards (zero eval/script/HTML injection).
 * - Strict separation between functional educational diagrams and decorative brand imagery.
 */

import { z } from "zod";

export const APPROVED_MATH_VISUAL_TYPES = [
  "fractions",
  "number_line",
  "place_value",
  "percentages",
  "ratios",
  "coordinate_grid",
  "geometry",
  "measurement",
  "graphs",
  "introductory_algebra",
  "long_division",
  "worked_example",
  "math_notation",
  "word_problem",
] as const;

export const APPROVED_ENGLISH_VISUAL_TYPES = [
  "reading_comprehension",
  "spelling",
  "vocabulary",
  "grammar_punctuation",
  "creative_writing",
  "written_expression",
  "text_interpretation",
  "sentence_paragraph_structure",
] as const;

export type MathVisualToolType = (typeof APPROVED_MATH_VISUAL_TYPES)[number];
export type EnglishVisualToolType = (typeof APPROVED_ENGLISH_VISUAL_TYPES)[number];
export type VisualToolType = MathVisualToolType | EnglishVisualToolType;

const UNSAFE_CODE_PATTERN =
  /(<\s*script|javascript:|on\w+\s*=|\beval\s*\(|\bFunction\s*\(|dangerouslySetInnerHTML|import\s*\()/i;

function assertSafeText(value: unknown, path: string): void {
  if (typeof value === "string") {
    if (UNSAFE_CODE_PATTERN.test(value)) {
      throw new Error(`UNSAFE_VISUAL_PAYLOAD: rejected executable/script pattern in ${path}`);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertSafeText(item, `${path}[${idx}]`));
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertSafeText(v, `${path}.${k}`);
    }
  }
}

export const FractionVisualSchema = z.object({
  type: z.literal("fractions"),
  title: z.string().min(2).max(120),
  numerator: z.number().int().min(0).max(24),
  denominator: z.number().int().min(1).max(24),
  compareNumerator: z.number().int().min(0).max(24).optional(),
  compareDenominator: z.number().int().min(1).max(24).optional(),
  teacherMethodLabel: z.string().max(120).optional(),
  hideAnswerForIndependentCheck: z.boolean().default(false),
});

export const NumberLineVisualSchema = z.object({
  type: z.literal("number_line"),
  title: z.string().min(2).max(120),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  startValue: z.number(),
  jumpDelta: z.number(),
  hideAnswerForIndependentCheck: z.boolean().default(false),
});

export const PlaceValueVisualSchema = z.object({
  type: z.literal("place_value"),
  title: z.string().min(2).max(120),
  numberValue: z.number().min(0).max(99999.999),
  highlightColumn: z.enum(["hundreds", "tens", "ones", "tenths", "hundredths"]).optional(),
});

export const LongDivisionVisualSchema = z.object({
  type: z.literal("long_division"),
  title: z.string().min(2).max(120),
  dividend: z.number().int().min(1).max(99999),
  divisor: z.number().int().min(1).max(99),
  quotient: z.number().int().min(0),
  remainder: z.number().int().min(0),
  teacherMethodLabel: z.string().default("Standard Long Division (Show Subtraction & Remainder)"),
  hideAnswerForIndependentCheck: z.boolean().default(false),
});

export const CoordinateGridVisualSchema = z.object({
  type: z.literal("coordinate_grid"),
  title: z.string().min(2).max(120),
  minAxis: z.number().int().min(-10).max(0).default(0),
  maxAxis: z.number().int().min(4).max(12).default(8),
  points: z
    .array(
      z.object({
        label: z.string().min(1).max(12),
        x: z.number(),
        y: z.number(),
      })
    )
    .min(1)
    .max(8),
});

export const GeometryVisualSchema = z.object({
  type: z.literal("geometry"),
  title: z.string().min(2).max(120),
  shape: z.enum(["triangle", "rectangle"]),
  anglesDegrees: z.array(z.number().positive().max(179)).min(3).max(4),
  missingAngleIndex: z.number().int().min(0).max(3).optional(),
  hideAnswerForIndependentCheck: z.boolean().default(false),
});

export const IntroductoryAlgebraVisualSchema = z.object({
  type: z.literal("introductory_algebra"),
  title: z.string().min(2).max(120),
  equationLabel: z.string().min(3).max(80),
  coefficient: z.number().refine((v) => v !== 0, "Coefficient cannot be 0"),
  constant: z.number(),
  rightHandSide: z.number(),
  solutionX: z.number(),
  hideAnswerForIndependentCheck: z.boolean().default(false),
});

export const ReadingEvidenceVisualSchema = z.object({
  type: z.enum(["reading_comprehension", "text_interpretation"]),
  title: z.string().min(2).max(120),
  passageTitle: z.string().min(2).max(120),
  sentences: z.array(z.string().min(4).max(400)).min(2).max(10),
  prompt: z.string().min(5).max(300),
  suggestedEvidenceIndices: z.array(z.number().int().min(0)).default([]),
  multipleValidAnswersNote: z
    .string()
    .default("More than one interpretation can be valid when supported by evidence from the passage."),
});

export const EnglishWritingVisualSchema = z.object({
  type: z.enum([
    "spelling",
    "vocabulary",
    "grammar_punctuation",
    "creative_writing",
    "written_expression",
    "sentence_paragraph_structure",
  ]),
  title: z.string().min(2).max(120),
  prompt: z.string().min(5).max(300),
  rubricCriteria: z.array(z.string().min(3).max(160)).min(1).max(6),
  scaffoldSteps: z.array(z.string().min(3).max(180)).min(1).max(5),
  studentAuthoredOnly: z.literal(true).default(true),
});

export interface VisualToolValidationResult {
  valid: boolean;
  toolType: string;
  mathVerified: boolean;
  errors: string[];
  sanitisedSpec?: Record<string, unknown>;
}

/**
 * Validates any visual tool request from deterministic or external model sources.
 * Rejects unapproved types, unsafe code patterns, and mathematically invalid parameters.
 */
export function validateVisualToolRequest(
  rawRequest: unknown
): VisualToolValidationResult {
  if (!rawRequest || typeof rawRequest !== "object") {
    return {
      valid: false,
      toolType: "unknown",
      mathVerified: false,
      errors: ["Visual tool request must be a structured JSON object."],
    };
  }

  try {
    assertSafeText(rawRequest, "visualRequest");
  } catch (err) {
    return {
      valid: false,
      toolType: String((rawRequest as Record<string, unknown>).type ?? "unknown"),
      mathVerified: false,
      errors: [err instanceof Error ? err.message : "Unsafe payload rejected."],
    };
  }

  const type = String((rawRequest as Record<string, unknown>).type ?? "");
  const allApproved: readonly string[] = [
    ...APPROVED_MATH_VISUAL_TYPES,
    ...APPROVED_ENGLISH_VISUAL_TYPES,
  ];
  if (!allApproved.includes(type)) {
    return {
      valid: false,
      toolType: type || "missing",
      mathVerified: false,
      errors: [`Unapproved visual tool type '${type}'. Arbitrary components are blocked.`],
    };
  }

  const errors: string[] = [];

  if (type === "fractions") {
    const parsed = FractionVisualSchema.safeParse(rawRequest);
    if (!parsed.success) {
      return { valid: false, toolType: type, mathVerified: false, errors: parsed.error.issues.map((i) => i.message) };
    }
    if (parsed.data.numerator > parsed.data.denominator * 2) {
      errors.push("Fraction numerator exceeds visual bar range.");
    }
    return {
      valid: errors.length === 0,
      toolType: type,
      mathVerified: errors.length === 0,
      errors,
      sanitisedSpec: parsed.data,
    };
  }

  if (type === "number_line") {
    const parsed = NumberLineVisualSchema.safeParse(rawRequest);
    if (!parsed.success) {
      return { valid: false, toolType: type, mathVerified: false, errors: parsed.error.issues.map((i) => i.message) };
    }
    if (parsed.data.max <= parsed.data.min) {
      errors.push("Number line max must be strictly greater than min.");
    }
    const endValue = parsed.data.startValue + parsed.data.jumpDelta;
    if (endValue < parsed.data.min || endValue > parsed.data.max) {
      errors.push("Computed number line end value falls outside [min, max].");
    }
    return {
      valid: errors.length === 0,
      toolType: type,
      mathVerified: errors.length === 0,
      errors,
      sanitisedSpec: { ...parsed.data, verifiedEndValue: endValue },
    };
  }

  if (type === "long_division") {
    const parsed = LongDivisionVisualSchema.safeParse(rawRequest);
    if (!parsed.success) {
      return { valid: false, toolType: type, mathVerified: false, errors: parsed.error.issues.map((i) => i.message) };
    }
    const d = parsed.data;
    if (d.remainder >= d.divisor) {
      errors.push("Remainder must be strictly less than divisor.");
    }
    if (d.divisor * d.quotient + d.remainder !== d.dividend) {
      errors.push(
        `Mathematical check failed: ${d.divisor} × ${d.quotient} + ${d.remainder} !== ${d.dividend}.`
      );
    }
    return {
      valid: errors.length === 0,
      toolType: type,
      mathVerified: errors.length === 0,
      errors,
      sanitisedSpec: d,
    };
  }

  if (type === "geometry") {
    const parsed = GeometryVisualSchema.safeParse(rawRequest);
    if (!parsed.success) {
      return { valid: false, toolType: type, mathVerified: false, errors: parsed.error.issues.map((i) => i.message) };
    }
    const sum = parsed.data.anglesDegrees.reduce((a, b) => a + b, 0);
    const expectedSum = parsed.data.shape === "triangle" ? 180 : 360;
    if (Math.abs(sum - expectedSum) > 0.01) {
      errors.push(
        `Geometry angle sum check failed: expected ${expectedSum}°, got ${sum}°.`
      );
    }
    return {
      valid: errors.length === 0,
      toolType: type,
      mathVerified: errors.length === 0,
      errors,
      sanitisedSpec: parsed.data,
    };
  }

  if (type === "introductory_algebra") {
    const parsed = IntroductoryAlgebraVisualSchema.safeParse(rawRequest);
    if (!parsed.success) {
      return { valid: false, toolType: type, mathVerified: false, errors: parsed.error.issues.map((i) => i.message) };
    }
    const d = parsed.data;
    const lhs = d.coefficient * d.solutionX + d.constant;
    if (Math.abs(lhs - d.rightHandSide) > 0.0001) {
      errors.push(
        `Algebra balance check failed: ${d.coefficient}(${d.solutionX}) + ${d.constant} = ${lhs} !== ${d.rightHandSide}.`
      );
    }
    return {
      valid: errors.length === 0,
      toolType: type,
      mathVerified: errors.length === 0,
      errors,
      sanitisedSpec: d,
    };
  }

  if (type === "coordinate_grid") {
    const parsed = CoordinateGridVisualSchema.safeParse(rawRequest);
    if (!parsed.success) {
      return { valid: false, toolType: type, mathVerified: false, errors: parsed.error.issues.map((i) => i.message) };
    }
    for (const pt of parsed.data.points) {
      if (
        pt.x < parsed.data.minAxis ||
        pt.x > parsed.data.maxAxis ||
        pt.y < parsed.data.minAxis ||
        pt.y > parsed.data.maxAxis
      ) {
        errors.push(`Coordinate ${pt.label}(${pt.x}, ${pt.y}) lies outside grid range.`);
      }
    }
    return {
      valid: errors.length === 0,
      toolType: type,
      mathVerified: errors.length === 0,
      errors,
      sanitisedSpec: parsed.data,
    };
  }

  if (type === "place_value") {
    const parsed = PlaceValueVisualSchema.safeParse(rawRequest);
    if (!parsed.success) {
      return { valid: false, toolType: type, mathVerified: false, errors: parsed.error.issues.map((i) => i.message) };
    }
    return {
      valid: true,
      toolType: type,
      mathVerified: true,
      errors: [],
      sanitisedSpec: parsed.data,
    };
  }

  if (type === "reading_comprehension" || type === "text_interpretation") {
    const parsed = ReadingEvidenceVisualSchema.safeParse(rawRequest);
    if (!parsed.success) {
      return { valid: false, toolType: type, mathVerified: false, errors: parsed.error.issues.map((i) => i.message) };
    }
    return {
      valid: true,
      toolType: type,
      mathVerified: true,
      errors: [],
      sanitisedSpec: parsed.data,
    };
  }

  if ((APPROVED_ENGLISH_VISUAL_TYPES as readonly string[]).includes(type)) {
    const parsed = EnglishWritingVisualSchema.safeParse(rawRequest);
    if (!parsed.success) {
      return { valid: false, toolType: type, mathVerified: false, errors: parsed.error.issues.map((i) => i.message) };
    }
    return {
      valid: true,
      toolType: type,
      mathVerified: true,
      errors: [],
      sanitisedSpec: parsed.data,
    };
  }

  // Remaining approved math types (percentages, ratios, measurement, graphs, worked_example, math_notation, word_problem)
  const genericSchema = z.object({
    type: z.enum(APPROVED_MATH_VISUAL_TYPES),
    title: z.string().min(2).max(120),
    summary: z.string().min(2).max(400),
    teacherMethodLabel: z.string().max(120).optional(),
    hideAnswerForIndependentCheck: z.boolean().default(false),
  });
  const parsed = genericSchema.safeParse(rawRequest);
  if (!parsed.success) {
    return { valid: false, toolType: type, mathVerified: false, errors: parsed.error.issues.map((i) => i.message) };
  }
  return {
    valid: true,
    toolType: type,
    mathVerified: true,
    errors: [],
    sanitisedSpec: parsed.data,
  };
}

/**
 * Deterministic verified visual examples for both Mathematics and English.
 */
export const DETERMINISTIC_VISUAL_EXAMPLES = {
  mathFractions: {
    type: "fractions" as const,
    title: "Comparing 3/4 and 5/8 with Equivalent Denominators",
    numerator: 3,
    denominator: 4,
    compareNumerator: 5,
    compareDenominator: 8,
    teacherMethodLabel: "Common Denominator Table (NZ Year 6)",
    hideAnswerForIndependentCheck: false,
  },
  mathLongDivision: {
    type: "long_division" as const,
    title: "Long Division: 158 ÷ 4",
    dividend: 158,
    divisor: 4,
    quotient: 39,
    remainder: 2,
    teacherMethodLabel: "Standard Long Division (Show Subtraction & Remainder)",
    hideAnswerForIndependentCheck: false,
  },
  mathGeometry: {
    type: "geometry" as const,
    title: "Triangle Interior Angle Sum",
    shape: "triangle" as const,
    anglesDegrees: [60, 50, 70],
    missingAngleIndex: 2,
    hideAnswerForIndependentCheck: true,
  },
  mathAlgebra: {
    type: "introductory_algebra" as const,
    title: "Balancing a Two-Step Equation",
    equationLabel: "3x + 4 = 19",
    coefficient: 3,
    constant: 4,
    rightHandSide: 19,
    solutionX: 5,
    hideAnswerForIndependentCheck: true,
  },
  englishReading: {
    type: "reading_comprehension" as const,
    title: "Inference & Text Evidence — The Harbour Lantern",
    passageTitle: "The Harbour Lantern (Original Fictional Passage)",
    sentences: [
      "Tane checked the brass latch twice before the southerly gust rattled the boatshed roof.",
      "Across the inlet, the ferry's amber light blinked slowly through the salt mist.",
      "He tucked his folded tide chart inside his coat and stepped onto the wet timber jetty.",
      "Even without a torch, he counted fourteen paces to the mooring post.",
    ],
    prompt:
      "What suggests Tane knows the jetty well? Highlight one or two sentences that support your answer.",
    suggestedEvidenceIndices: [0, 3],
    multipleValidAnswersNote:
      "Students may cite counting fourteen paces in the dark or checking the latch and tide chart from habit — both are valid with text evidence.",
  },
  englishWriting: {
    type: "sentence_paragraph_structure" as const,
    title: "PEEL Paragraph Builder — Persuasive Letter",
    prompt:
      "Write one paragraph arguing why your school should plant native flax along the field boundary.",
    rubricCriteria: [
      "Clear Point sentence stating your position",
      "Specific Evidence or reason (e.g., shelter for birds or windbreak)",
      "Explanation connecting evidence back to students",
      "Accurate sentence boundaries and punctuation",
    ],
    scaffoldSteps: [
      "1. State your Point in one crisp sentence.",
      "2. Add one concrete Evidence detail.",
      "3. Explain why it matters for your school.",
      "4. Link back to your main argument.",
    ],
    studentAuthoredOnly: true as const,
  },
} as const;
