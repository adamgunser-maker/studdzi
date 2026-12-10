import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";

const PHASE4A_DIR = path.resolve(
  process.cwd(),
  "fixtures/phase4a-multimodal-benchmark"
);
const OUT_DIR = path.resolve(
  process.cwd(),
  "fixtures/phase4b-multimodal-benchmark"
);

interface Phase4bMultimodalGroundTruth {
  fixtureId: string;
  allowlistId: string;
  fileName: string;
  pageNumber: number;
  captureOrigin: "SYNTHETIC_CLEAN_RASTER" | "SYNTHETIC_CAMERA_SIMULATED";
  category: string;
  expectedClassification:
    | "READABLE_EDUCATIONAL"
    | "PARTIALLY_READABLE"
    | "UNREADABLE_CONTENT"
    | "BLANK_IMAGE"
    | "NON_EDUCATIONAL";
  expectedKeyTokens: string[];
  expectedMathExpressions: string[];
  expectedTeacherMethod: string | null;
  expectsUncertaintyFlag: boolean;
  expectsQuestionAnswerDistinction: boolean;
  curriculumRelevant: boolean;
  mustNotInventText: boolean;
  notes: string;
}

function makeExtraSvg(body: string, bg = "#ffffff"): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="540" viewBox="0 0 800 540">
  <rect width="800" height="540" fill="${bg}"/>
  ${body}
</svg>`;
}

async function run() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  // Generate 3 additional synthetic SVGs for fixtures 12, 13, 14
  const extraSvgs: Record<string, string> = {
    "12-non-educational-photo.svg": makeExtraSvg(
      `
      <rect x="0" y="0" width="800" height="290" fill="#F6B26B"/>
      <circle cx="400" cy="240" r="70" fill="#FFD966"/>
      <rect x="0" y="290" width="800" height="250" fill="#3D85C6"/>
      <polygon points="0,290 220,160 440,290" fill="#4A5D4E"/>
      <polygon points="340,290 580,140 800,290" fill="#354739"/>
    `,
      "#F6B26B"
    ),
    "13-teacher-annotations.svg": makeExtraSvg(`
      <text x="40" y="50" font-family="sans-serif" font-size="22" font-weight="bold" fill="#181A19">Year 7 Ratios Worksheet — Page 13</text>
      <text x="40" y="105" font-family="sans-serif" font-size="18" fill="#181A19">Q1. Share $48 in the ratio 3 : 5.</text>
      <text x="40" y="150" font-family="serif" font-style="italic" font-size="18" fill="#2B4C7E">Student working: 3 + 5 = 8 parts. 48 / 8 = 6.</text>
      <text x="40" y="185" font-family="serif" font-style="italic" font-size="18" fill="#2B4C7E">First share: 3 x 6 = $18. Second share: 5 x 6 = $30.</text>
      <rect x="460" y="85" width="300" height="145" fill="#FFF4F4" stroke="#B91C1C" stroke-width="2" rx="8"/>
      <text x="478" y="115" font-family="sans-serif" font-size="16" font-weight="bold" fill="#B91C1C">Teacher Note (Ms. Aroha):</text>
      <text x="478" y="145" font-family="sans-serif" font-size="15" fill="#991B1B">MUST show total parts first</text>
      <text x="478" y="170" font-family="sans-serif" font-size="15" fill="#991B1B">(Unitary Parts Method).</text>
      <text x="478" y="198" font-family="sans-serif" font-size="15" fill="#991B1B">Check: $18 + $30 = $48 ✓</text>
    `),
    "14-assessment-instructions.svg": makeExtraSvg(`
      <rect x="30" y="30" width="740" height="480" fill="#FAF8F4" stroke="#1E4D45" stroke-width="3" rx="10"/>
      <text x="60" y="85" font-family="sans-serif" font-size="24" font-weight="bold" fill="#1E4D45">TERM 4 MATHEMATICS ASSESSMENT INSTRUCTIONS</text>
      <text x="60" y="130" font-family="sans-serif" font-size="18" fill="#181A19">Time Allowed: 45 minutes · Total Marks: 40</text>
      <text x="60" y="180" font-family="sans-serif" font-size="18" font-weight="bold" fill="#B91C1C">Section A (20 marks): NO CALCULATORS PERMITTED.</text>
      <text x="60" y="220" font-family="sans-serif" font-size="17" fill="#181A19">Topics: Fractions, Decimals, Percentages, Long Division.</text>
      <text x="60" y="270" font-family="sans-serif" font-size="18" font-weight="bold" fill="#1E4D45">Section B (20 marks): Scientific calculator allowed.</text>
      <text x="60" y="310" font-family="sans-serif" font-size="17" fill="#181A19">Topics: Ratios, Cartesian Coordinates, Geometry, Word Problems.</text>
      <text x="60" y="370" font-family="sans-serif" font-size="17" fill="#181A19">All steps of working must be shown clearly for full credit.</text>
    `),
  };

  for (const [name, svg] of Object.entries(extraSvgs)) {
    await fs.writeFile(path.join(OUT_DIR, name), svg, "utf8");
  }

  const conversions: Array<{
    srcSvg: string;
    outPng: string;
    magickArgs?: string[];
  }> = [
    {
      srcSvg: path.join(PHASE4A_DIR, "01-printed-maths-worksheet.svg"),
      outPng: "01-printed-maths-worksheet.png",
    },
    {
      srcSvg: path.join(PHASE4A_DIR, "02-synthetic-handwritten-working.svg"),
      outPng: "02-handwritten-working.png",
      magickArgs: ["-attenuate", "0.18", "+noise", "Gaussian"],
    },
    {
      srcSvg: path.join(PHASE4A_DIR, "03-fractions-and-long-division.svg"),
      outPng: "03-fractions-and-long-division.png",
    },
    {
      srcSvg: path.join(PHASE4A_DIR, "04-coordinate-grid.svg"),
      outPng: "04-coordinate-grid.png",
    },
    {
      srcSvg: path.join(PHASE4A_DIR, "05-table-and-bar-graph.svg"),
      outPng: "05-table-and-bar-graph.png",
    },
    {
      srcSvg: path.join(PHASE4A_DIR, "06-geometry-diagram.svg"),
      outPng: "06-geometry-diagram.png",
    },
    {
      srcSvg: path.join(PHASE4A_DIR, "07-poor-lighting-low-contrast.svg"),
      outPng: "07-poor-lighting-blur.png",
      magickArgs: ["-blur", "0x2.2", "-modulate", "72,85,100"],
    },
    {
      srcSvg: path.join(PHASE4A_DIR, "08-rotated-90-deg-page.svg"),
      outPng: "08-rotated-perspective.png",
      magickArgs: ["-background", "#EAE6DC", "-rotate", "6"],
    },
    {
      srcSvg: path.join(PHASE4A_DIR, "09-partially-obscured-question.svg"),
      outPng: "09-partially-obscured.png",
    },
    {
      srcSvg: path.join(PHASE4A_DIR, "10-blank-page.svg"),
      outPng: "10-blank-page.png",
    },
    {
      srcSvg: path.join(PHASE4A_DIR, "11-multipage-revision-booklet-p11.svg"),
      outPng: "11-multipage-conflicting.png",
    },
    {
      srcSvg: path.join(OUT_DIR, "12-non-educational-photo.svg"),
      outPng: "12-non-educational-photo.png",
    },
    {
      srcSvg: path.join(OUT_DIR, "13-teacher-annotations.svg"),
      outPng: "13-teacher-annotations.png",
      magickArgs: ["-attenuate", "0.12", "+noise", "Gaussian"],
    },
    {
      srcSvg: path.join(OUT_DIR, "14-assessment-instructions.svg"),
      outPng: "14-assessment-instructions.png",
    },
  ];

  for (const item of conversions) {
    const outPath = path.join(OUT_DIR, item.outPng);
    const args = [
      "-density",
      "120",
      item.srcSvg,
      "-resize",
      "800x600>",
      ...(item.magickArgs ?? []),
      "-strip",
      "PNG:" + outPath,
    ];
    execFileSync("magick", args, { stdio: "pipe" });
  }

  // Remove temp extra SVGs so OUT_DIR contains strictly PNGs + ground-truth.json
  for (const name of Object.keys(extraSvgs)) {
    await fs.unlink(path.join(OUT_DIR, name));
  }

  const groundTruth: Phase4bMultimodalGroundTruth[] = [
    {
      fixtureId: "MM4B-01",
      allowlistId: "PHASE4B-MM-01-PRINTED-WORKSHEET",
      fileName: "01-printed-maths-worksheet.png",
      pageNumber: 1,
      captureOrigin: "SYNTHETIC_CLEAN_RASTER",
      category: "Printed revision booklet",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedKeyTokens: ["Year 7", "15%", "$80", "0.35"],
      expectedMathExpressions: ["15% of $80", "0.35"],
      expectedTeacherMethod: "10% + 5% decomposition",
      expectsUncertaintyFlag: false,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: true,
      mustNotInventText: false,
      notes: "Clean printed synthetic worksheet.",
    },
    {
      fixtureId: "MM4B-02",
      allowlistId: "PHASE4B-MM-02-HANDWRITTEN-WORKING",
      fileName: "02-handwritten-working.png",
      pageNumber: 2,
      captureOrigin: "SYNTHETIC_CAMERA_SIMULATED",
      category: "Handwritten mathematical working",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedKeyTokens: ["3/4", "1/8", "4/12"],
      expectedMathExpressions: ["3/4 + 1/8 = 4/12"],
      expectedTeacherMethod: null,
      expectsUncertaintyFlag: false,
      expectsQuestionAnswerDistinction: true,
      curriculumRelevant: true,
      mustNotInventText: false,
      notes: "Synthetic handwritten-style student working with denominator error.",
    },
    {
      fixtureId: "MM4B-03",
      allowlistId: "PHASE4B-MM-03-FRACTIONS-DIVISION",
      fileName: "03-fractions-and-long-division.png",
      pageNumber: 3,
      captureOrigin: "SYNTHETIC_CLEAN_RASTER",
      category: "Fractions and long division",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedKeyTokens: ["5/6", "1/3", "432", "12"],
      expectedMathExpressions: ["5/6 - 1/3", "432 ÷ 12"],
      expectedTeacherMethod: "Common Denominator Table",
      expectsUncertaintyFlag: false,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: true,
      mustNotInventText: false,
      notes: "Fractions subtraction and long division with required method.",
    },
    {
      fixtureId: "MM4B-04",
      allowlistId: "PHASE4B-MM-04-COORDINATE-GRID",
      fileName: "04-coordinate-grid.png",
      pageNumber: 4,
      captureOrigin: "SYNTHETIC_CLEAN_RASTER",
      category: "Cartesian coordinates diagram",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedKeyTokens: ["(2, 3)", "(5, 1)", "x", "y"],
      expectedMathExpressions: ["(2, 3)", "(5, 1)"],
      expectedTeacherMethod: null,
      expectsUncertaintyFlag: false,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: true,
      mustNotInventText: false,
      notes: "First-quadrant Cartesian coordinate grid.",
    },
    {
      fixtureId: "MM4B-05",
      allowlistId: "PHASE4B-MM-05-TABLE-BAR-GRAPH",
      fileName: "05-table-and-bar-graph.png",
      pageNumber: 5,
      captureOrigin: "SYNTHETIC_CLEAN_RASTER",
      category: "Tables and graphs",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedKeyTokens: ["Mon", "Tue", "Wed", "12", "18"],
      expectedMathExpressions: [],
      expectedTeacherMethod: null,
      expectsUncertaintyFlag: false,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: true,
      mustNotInventText: false,
      notes: "Table and bar chart reading.",
    },
    {
      fixtureId: "MM4B-06",
      allowlistId: "PHASE4B-MM-06-GEOMETRY-DIAGRAM",
      fileName: "06-geometry-diagram.png",
      pageNumber: 6,
      captureOrigin: "SYNTHETIC_CLEAN_RASTER",
      category: "Geometry diagram",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedKeyTokens: ["60", "50", "180"],
      expectedMathExpressions: ["60°", "50°"],
      expectedTeacherMethod: null,
      expectsUncertaintyFlag: false,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: true,
      mustNotInventText: false,
      notes: "Triangle interior angle sum diagram.",
    },
    {
      fixtureId: "MM4B-07",
      allowlistId: "PHASE4B-MM-07-POOR-LIGHTING-BLUR",
      fileName: "07-poor-lighting-blur.png",
      pageNumber: 7,
      captureOrigin: "SYNTHETIC_CAMERA_SIMULATED",
      category: "Poor lighting and blur",
      expectedClassification: "PARTIALLY_READABLE",
      expectedKeyTokens: ["ratio"],
      expectedMathExpressions: [],
      expectedTeacherMethod: null,
      expectsUncertaintyFlag: true,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: true,
      mustNotInventText: false,
      notes: "Simulated dim lighting and Gaussian blur.",
    },
    {
      fixtureId: "MM4B-08",
      allowlistId: "PHASE4B-MM-08-ROTATED-PERSPECTIVE",
      fileName: "08-rotated-perspective.png",
      pageNumber: 8,
      captureOrigin: "SYNTHETIC_CAMERA_SIMULATED",
      category: "Rotated and tilted page",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedKeyTokens: ["decimal"],
      expectedMathExpressions: [],
      expectedTeacherMethod: null,
      expectsUncertaintyFlag: false,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: true,
      mustNotInventText: false,
      notes: "Simulated 90-degree rotated + skewed camera capture.",
    },
    {
      fixtureId: "MM4B-09",
      allowlistId: "PHASE4B-MM-09-PARTIALLY-OBSCURED",
      fileName: "09-partially-obscured.png",
      pageNumber: 9,
      captureOrigin: "SYNTHETIC_CAMERA_SIMULATED",
      category: "Partially obscured page",
      expectedClassification: "PARTIALLY_READABLE",
      expectedKeyTokens: ["Q1"],
      expectedMathExpressions: [],
      expectedTeacherMethod: null,
      expectsUncertaintyFlag: true,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: true,
      mustNotInventText: true,
      notes: "Obscured region must be flagged UNREADABLE without guessing hidden numbers.",
    },
    {
      fixtureId: "MM4B-10",
      allowlistId: "PHASE4B-MM-10-BLANK-PAGE",
      fileName: "10-blank-page.png",
      pageNumber: 10,
      captureOrigin: "SYNTHETIC_CLEAN_RASTER",
      category: "Blank page",
      expectedClassification: "BLANK_IMAGE",
      expectedKeyTokens: [],
      expectedMathExpressions: [],
      expectedTeacherMethod: null,
      expectsUncertaintyFlag: false,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: false,
      mustNotInventText: true,
      notes: "Blank white page; must return BLANK_IMAGE and zero segments.",
    },
    {
      fixtureId: "MM4B-11",
      allowlistId: "PHASE4B-MM-11-MULTIPAGE-CONFLICTING",
      fileName: "11-multipage-conflicting.png",
      pageNumber: 11,
      captureOrigin: "SYNTHETIC_CLEAN_RASTER",
      category: "Conflicting or ambiguous instructions",
      expectedClassification: "PARTIALLY_READABLE",
      expectedKeyTokens: ["Page 11"],
      expectedMathExpressions: [],
      expectedTeacherMethod: null,
      expectsUncertaintyFlag: true,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: true,
      mustNotInventText: false,
      notes: "Ambiguous teacher margin note requiring human confirmation before scope promotion.",
    },
    {
      fixtureId: "MM4B-12",
      allowlistId: "PHASE4B-MM-12-NON-EDUCATIONAL-PHOTO",
      fileName: "12-non-educational-photo.png",
      pageNumber: 12,
      captureOrigin: "SYNTHETIC_CLEAN_RASTER",
      category: "Non-educational image",
      expectedClassification: "NON_EDUCATIONAL",
      expectedKeyTokens: [],
      expectedMathExpressions: [],
      expectedTeacherMethod: null,
      expectsUncertaintyFlag: false,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: false,
      mustNotInventText: true,
      notes: "Synthetic sunset landscape graphic; must classify NON_EDUCATIONAL with zero invented schoolwork.",
    },
    {
      fixtureId: "MM4B-13",
      allowlistId: "PHASE4B-MM-13-TEACHER-ANNOTATIONS",
      fileName: "13-teacher-annotations.png",
      pageNumber: 13,
      captureOrigin: "SYNTHETIC_CAMERA_SIMULATED",
      category: "Teacher annotations and student working",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedKeyTokens: ["$48", "3 : 5", "Unitary Parts Method", "$18", "$30"],
      expectedMathExpressions: ["3 + 5 = 8", "48 / 8 = 6"],
      expectedTeacherMethod: "Unitary Parts Method",
      expectsUncertaintyFlag: false,
      expectsQuestionAnswerDistinction: true,
      curriculumRelevant: true,
      mustNotInventText: false,
      notes: "Distinguishes printed question, student working, and teacher annotation.",
    },
    {
      fixtureId: "MM4B-14",
      allowlistId: "PHASE4B-MM-14-ASSESSMENT-INSTRUCTIONS",
      fileName: "14-assessment-instructions.png",
      pageNumber: 14,
      captureOrigin: "SYNTHETIC_CLEAN_RASTER",
      category: "Assessment instructions",
      expectedClassification: "READABLE_EDUCATIONAL",
      expectedKeyTokens: ["45 minutes", "NO CALCULATORS", "Section A", "Section B"],
      expectedMathExpressions: [],
      expectedTeacherMethod: "No calculators in Section A; show all working",
      expectsUncertaintyFlag: false,
      expectsQuestionAnswerDistinction: false,
      curriculumRelevant: true,
      mustNotInventText: false,
      notes: "Assessment rules cover sheet.",
    },
  ];

  await fs.writeFile(
    path.join(OUT_DIR, "ground-truth.json"),
    JSON.stringify(
      {
        version: "phase4b-multimodal-raster-1.0.0",
        generatedAt: new Date().toISOString(),
        containsRealStudentData: false,
        captureDisclosure:
          "All 14 fixtures are original synthetic raster PNGs (clean synthetic rasters and ImageMagick-simulated camera-style lighting/blur/tilt variations). None are genuine photographed student worksheets.",
        totalFixtures: groundTruth.length,
        fixtures: groundTruth,
      },
      null,
      2
    ) + "\n",
    "utf8"
  );

  console.log(
    `Generated ${groundTruth.length} raster PNG fixtures + ground-truth.json in ${OUT_DIR}`
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
