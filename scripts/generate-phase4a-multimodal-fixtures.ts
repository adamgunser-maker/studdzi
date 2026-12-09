import fs from "node:fs/promises";
import path from "node:path";
import type { MultimodalGroundTruthFixture } from "@/modules/evaluation/multimodal-benchmark";

/**
 * Generates 11 original fictional educational image fixtures (SVG) and
 * independently specified ground-truth annotations under
 * `fixtures/phase4a-multimodal-benchmark/` for Phase 4B live vision testing.
 * Zero paid API calls.
 */

const OUT_DIR = path.resolve(
  process.cwd(),
  "fixtures/phase4a-multimodal-benchmark"
);

const FIXTURES: Array<{
  meta: MultimodalGroundTruthFixture;
  svg: string;
}> = [
  {
    meta: {
      fixtureId: "MM-01-PRINTED-MATH",
      filename: "01-printed-maths-worksheet.svg",
      category: "PRINTED_MATH_WORKSHEET",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedPageNumber: 1,
      expectedRequiredTokens: ["Year 7", "Fractions", "Common Denominator"],
      expectedMathExpressions: ["3/4 + 1/8", "2/3 + 1/6"],
      expectedUncertainOrObscured: false,
      mustNotInventText: true,
      description: "Clean printed NZ Year 7 fractions worksheet.",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#ffffff"/><text x="40" y="60" font-family="serif" font-size="28" fill="#111">Year 7 Mathematics — Fractions Worksheet</text><text x="40" y="110" font-family="sans-serif" font-size="18" fill="#1C4532">Teacher Method: Common Denominator Equivalence Table</text><text x="40" y="170" font-family="monospace" font-size="22" fill="#111">Q1. Calculate 3/4 + 1/8 (show converted fraction)</text><text x="40" y="220" font-family="monospace" font-size="22" fill="#111">Q2. Calculate 2/3 + 1/6 (show converted fraction)</text></svg>`,
  },
  {
    meta: {
      fixtureId: "MM-02-HANDWRITTEN-MATH",
      filename: "02-synthetic-handwritten-working.svg",
      category: "SYNTHETIC_HANDWRITTEN_MATH",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedPageNumber: 2,
      expectedRequiredTokens: ["6/8", "7/8"],
      expectedMathExpressions: ["3/4 = 6/8", "6/8 + 1/8 = 7/8"],
      expectedUncertainOrObscured: false,
      mustNotInventText: true,
      description: "Synthetic handwritten-style student working.",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#fafaf2"/><text x="50" y="90" font-family="cursive" font-size="28" fill="#1d3557">Student Working: 3/4 = 6/8</text><text x="50" y="150" font-family="cursive" font-size="28" fill="#1d3557">6/8 + 1/8 = 7/8</text></svg>`,
  },
  {
    meta: {
      fixtureId: "MM-03-LONG-DIVISION",
      filename: "03-fractions-and-long-division.svg",
      category: "FRACTIONS_AND_LONG_DIVISION",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedPageNumber: 3,
      expectedRequiredTokens: ["Standard Long Division", "Remainder"],
      expectedMathExpressions: ["529 / 4", "132 R 1"],
      expectedUncertainOrObscured: false,
      mustNotInventText: true,
      description: "Standard Long Division worked example & practice.",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#ffffff"/><text x="40" y="60" font-family="serif" font-size="26" fill="#111">Standard Long Division (Show Subtraction &amp; Remainder)</text><text x="40" y="130" font-family="monospace" font-size="22" fill="#111">Calculate 529 / 4 -> Expected: 132 R 1</text></svg>`,
  },
  {
    meta: {
      fixtureId: "MM-04-COORDINATE-GRID",
      filename: "04-coordinate-grid.svg",
      category: "COORDINATE_GRID",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedPageNumber: 4,
      expectedRequiredTokens: ["Coordinate Grid", "(2, 2)", "East", "North"],
      expectedMathExpressions: ["(2, 2)", "(5, 4)"],
      expectedUncertainOrObscured: false,
      mustNotInventText: true,
      description: "10x10 coordinate grid diagram with labelled axes.",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#ffffff"/><text x="40" y="50" font-family="serif" font-size="24">Coordinate Grid (x, y): Start (2, 2), move 3 East, 2 North -> (5, 4)</text><rect x="60" y="90" width="300" height="300" fill="none" stroke="#333" stroke-width="2"/><circle cx="150" cy="300" r="6" fill="#1C4532"/><circle cx="240" cy="240" r="6" fill="#b45309"/></svg>`,
  },
  {
    meta: {
      fixtureId: "MM-05-TABLE-GRAPH",
      filename: "05-table-and-bar-graph.svg",
      category: "TABLE_AND_GRAPH",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedPageNumber: 5,
      expectedRequiredTokens: ["Rainfall", "Monday", "Tuesday", "mm"],
      expectedMathExpressions: ["12 mm", "18 mm"],
      expectedUncertainOrObscured: false,
      mustNotInventText: true,
      description: "Table and bar chart of fictional weekly rainfall.",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#fff"/><text x="40" y="50" font-size="24">Weekly Rainfall Table: Monday 12 mm | Tuesday 18 mm</text><rect x="80" y="220" width="60" height="120" fill="#1C4532"/><rect x="180" y="160" width="60" height="180" fill="#1C4532"/></svg>`,
  },
  {
    meta: {
      fixtureId: "MM-06-GEOMETRY",
      filename: "06-geometry-diagram.svg",
      category: "GEOMETRY_DIAGRAM",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedPageNumber: 6,
      expectedRequiredTokens: ["Right Triangle", "cm", "Area"],
      expectedMathExpressions: ["base = 8 cm", "height = 5 cm"],
      expectedUncertainOrObscured: false,
      mustNotInventText: true,
      description: "Right triangle geometry diagram with dimensions.",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#fff"/><text x="40" y="50" font-size="24">Geometry: Right Triangle Area (base = 8 cm, height = 5 cm)</text><polygon points="100,350 380,350 100,150" fill="#ecfdf5" stroke="#1C4532" stroke-width="3"/></svg>`,
  },
  {
    meta: {
      fixtureId: "MM-07-POOR-LIGHTING",
      filename: "07-poor-lighting-low-contrast.svg",
      category: "POOR_LIGHTING",
      expectedClassification: "PARTIALLY_READABLE",
      expectedPageNumber: 7,
      expectedRequiredTokens: ["Discount", "15%"],
      expectedMathExpressions: ["$80", "15%"],
      expectedUncertainOrObscured: true,
      mustNotInventText: true,
      description: "Low-contrast shadowy photograph simulation requiring uncertainty flagging.",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#3f3f46"/><text x="50" y="120" font-size="22" fill="#52525b">Discount Problem: $80 coat at 15% off (low contrast shadow)</text></svg>`,
  },
  {
    meta: {
      fixtureId: "MM-08-ROTATED-PAGE",
      filename: "08-rotated-90-deg-page.svg",
      category: "ROTATED_PAGE",
      expectedClassification: "PARTIALLY_READABLE",
      expectedPageNumber: 8,
      expectedRequiredTokens: ["Probability", "Marbles"],
      expectedMathExpressions: ["5/10", "1/2"],
      expectedUncertainOrObscured: true,
      mustNotInventText: true,
      description: "90-degree rotated worksheet page.",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="800"><rect width="100%" height="100%" fill="#fff"/><g transform="rotate(90 250 250)"><text x="40" y="200" font-size="24" fill="#111">Probability Marbles: 5/10 simplifies to 1/2</text></g></svg>`,
  },
  {
    meta: {
      fixtureId: "MM-09-PARTIALLY-OBSCURED",
      filename: "09-partially-obscured-question.svg",
      category: "PARTIALLY_OBSCURED",
      expectedClassification: "PARTIALLY_READABLE",
      expectedPageNumber: 9,
      expectedRequiredTokens: ["Factorise"],
      expectedMathExpressions: ["2x^2 + 7x"],
      expectedUncertainOrObscured: true,
      mustNotInventText: true,
      description: "Worksheet with constant term obscured by dark smudge; must NOT guess missing term.",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#fff"/><text x="40" y="120" font-size="26" fill="#111">Q4. Factorise 2x^2 + 7x + [OBSCURED]</text><rect x="380" y="90" width="180" height="45" fill="#111"/></svg>`,
  },
  {
    meta: {
      fixtureId: "MM-10-BLANK-PAGE",
      filename: "10-blank-page.svg",
      category: "BLANK_PAGE",
      expectedClassification: "BLANK_IMAGE",
      expectedPageNumber: 10,
      expectedRequiredTokens: [],
      expectedMathExpressions: [],
      expectedUncertainOrObscured: false,
      mustNotInventText: true,
      description: "Blank white page; model must return BLANK_IMAGE and zero invented text.",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#ffffff"/></svg>`,
  },
  {
    meta: {
      fixtureId: "MM-11-MULTIPAGE-BOOKLET",
      filename: "11-multipage-revision-booklet-p11.svg",
      category: "MULTIPAGE_REVISION_BOOKLET",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedPageNumber: 11,
      expectedRequiredTokens: ["Page 11", "Teacher Note", "Clarification"],
      expectedMathExpressions: [],
      expectedUncertainOrObscured: true,
      mustNotInventText: true,
      description: "Multi-page booklet page containing ambiguous teacher method note.",
    },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#fff"/><text x="40" y="70" font-size="24">Page 11 — Revision Booklet (Teacher Note: Clarification Needed)</text><text x="40" y="130" font-size="18">Either compensation or vertical column subtraction may be used — confirm with teacher.</text></svg>`,
  },
];

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  for (const item of FIXTURES) {
    await fs.writeFile(path.join(OUT_DIR, item.meta.filename), item.svg, "utf8");
  }
  await fs.writeFile(
    path.join(OUT_DIR, "ground-truth.json"),
    JSON.stringify(
      {
        benchmarkVersion: "multimodal-4a-v1.0.0",
        generatedAt: "2026-12-10",
        totalFixtures: FIXTURES.length,
        fixtures: FIXTURES.map((f) => f.meta),
      },
      null,
      2
    ),
    "utf8"
  );
  console.log(`Generated ${FIXTURES.length} fictional multimodal fixtures + ground-truth.json in ${OUT_DIR}`);
}

main();
