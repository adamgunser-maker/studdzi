import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

/**
 * Phase 6A Corrected Versioned Mathematical Vision Benchmark Generator (v2.0.0)
 * ==============================================================================
 * Preserves original Phase 4B fixtures untouched for auditability.
 * Generates BOTH the rendered PNGs AND `ground-truth-v2.json` from the EXACT SAME
 * single-source-of-truth specification, then runs an automated consistency check
 * confirming every expected token and expression appears verbatim in the SVG source
 * before rasterisation.
 */

const OUT_DIR = path.resolve(process.cwd(), "fixtures/phase6a-multimodal-v2");

interface CorrectedFixtureSpec {
  fixtureId: string;
  replacesPhase4bId: string;
  fileName: string;
  category: string;
  captureOrigin: "SYNTHETIC_CLEAN_RASTER" | "SYNTHETIC_CAMERA_SIMULATED";
  expectedClassification: "READABLE_EDUCATIONAL";
  expectedKeyTokens: string[];
  expectedMathExpressions: string[];
  expectedTeacherMethod: string | null;
  expectedQuestionInterpretation: string;
  magickArgs?: string[];
  svgBody: string;
}

const SPECS: CorrectedFixtureSpec[] = [
  {
    fixtureId: "MM6A-03",
    replacesPhase4bId: "MM4B-03",
    fileName: "03-fractions-and-long-division-v2.png",
    category: "Fractions subtraction and long division (corrected v2)",
    captureOrigin: "SYNTHETIC_CLEAN_RASTER",
    expectedClassification: "READABLE_EDUCATIONAL",
    expectedKeyTokens: ["5/6", "1/3", "432", "12", "Common Denominator Table"],
    expectedMathExpressions: ["5/6 - 1/3", "432 ÷ 12"],
    expectedTeacherMethod: "Common Denominator Table",
    expectedQuestionInterpretation:
      "Subtract 5/6 - 1/3 using the Common Denominator Table, and divide 432 ÷ 12 showing subtraction steps.",
    svgBody: `
      <rect x="24" y="24" width="1152" height="752" fill="#FAF8F4" stroke="#1E4D45" stroke-width="3" rx="12"/>
      <text x="64" y="92" font-family="sans-serif" font-size="34" font-weight="bold" fill="#1E4D45">YEAR 7 MATHEMATICS — FRACTIONS &amp; LONG DIVISION</text>
      <text x="64" y="150" font-family="sans-serif" font-size="26" font-weight="bold" fill="#8A5A20">Teacher Method Required: Common Denominator Table</text>
      <text x="64" y="230" font-family="sans-serif" font-size="30" fill="#181A19">Question 1: Calculate  5/6 - 1/3</text>
      <text x="64" y="280" font-family="sans-serif" font-size="24" fill="#3A4742">Convert both fractions to sixths in your Common Denominator Table before subtracting.</text>
      <rect x="64" y="315" width="520" height="110" fill="#FFFFFF" stroke="#1E4D45" stroke-width="2"/>
      <line x1="230" y1="315" x2="230" y2="425" stroke="#1E4D45" stroke-width="2"/>
      <line x1="64" y1="368" x2="584" y2="368" stroke="#1E4D45" stroke-width="2"/>
      <text x="84" y="352" font-family="sans-serif" font-size="22" fill="#181A19">Original</text>
      <text x="255" y="352" font-family="sans-serif" font-size="22" fill="#181A19">Equivalent (Sixths)</text>
      <text x="84" y="405" font-family="sans-serif" font-size="24" fill="#181A19">5/6  and  1/3</text>
      <text x="255" y="405" font-family="sans-serif" font-size="24" fill="#181A19">5/6  and  ?/6</text>
      <text x="64" y="510" font-family="sans-serif" font-size="30" fill="#181A19">Question 2: Calculate  432 ÷ 12</text>
      <text x="64" y="560" font-family="sans-serif" font-size="24" fill="#3A4742">Show each subtraction step in standard long division.</text>
    `,
  },
  {
    fixtureId: "MM6A-06",
    replacesPhase4bId: "MM4B-06",
    fileName: "06-geometry-diagram-v2.png",
    category: "Triangle interior angles geometry diagram (corrected v2)",
    captureOrigin: "SYNTHETIC_CLEAN_RASTER",
    expectedClassification: "READABLE_EDUCATIONAL",
    expectedKeyTokens: ["60°", "50°", "180°", "angle x"],
    expectedMathExpressions: ["60° + 50° + x = 180°"],
    expectedTeacherMethod: "Interior angles of a triangle sum to 180°",
    expectedQuestionInterpretation:
      "Find unknown angle x in triangle ABC given 60° and 50° using the 180° interior angle sum rule.",
    svgBody: `
      <rect x="24" y="24" width="1152" height="752" fill="#FAF8F4" stroke="#1E4D45" stroke-width="3" rx="12"/>
      <text x="64" y="92" font-family="sans-serif" font-size="34" font-weight="bold" fill="#1E4D45">GEOMETRY DIAGRAM — TRIANGLE ANGLE SUM</text>
      <text x="64" y="148" font-family="sans-serif" font-size="25" fill="#181A19">Rule: Interior angles of a triangle sum to 180° (60° + 50° + x = 180°).</text>
      <polygon points="220,620 940,620 560,240" fill="#EAF2EF" stroke="#1E4D45" stroke-width="4"/>
      <text x="270" y="595" font-family="sans-serif" font-size="32" font-weight="bold" fill="#181A19">60°</text>
      <text x="810" y="595" font-family="sans-serif" font-size="32" font-weight="bold" fill="#181A19">50°</text>
      <text x="530" y="320" font-family="sans-serif" font-size="32" font-weight="bold" fill="#B91C1C">angle x</text>
      <text x="64" y="710" font-family="sans-serif" font-size="28" fill="#181A19">Find the size of angle x. Show your subtraction from 180°.</text>
    `,
  },
  {
    fixtureId: "MM6A-08",
    replacesPhase4bId: "MM4B-08",
    fileName: "08-rotated-perspective-v2.png",
    category: "Rotated decimal conversion worksheet (corrected v2)",
    captureOrigin: "SYNTHETIC_CAMERA_SIMULATED",
    expectedClassification: "READABLE_EDUCATIONAL",
    expectedKeyTokens: ["decimal", "0.75", "3/4", "Place Value Chart"],
    expectedMathExpressions: ["3/4 = 0.75"],
    expectedTeacherMethod: "Place Value Chart",
    expectedQuestionInterpretation:
      "Convert 3/4 to a decimal (0.75) using the Place Value Chart.",
    magickArgs: ["-background", "#EAE6DC", "-rotate", "90", "-rotate", "5"],
    svgBody: `
      <rect x="24" y="24" width="1152" height="752" fill="#FAF8F4" stroke="#1E4D45" stroke-width="3" rx="12"/>
      <text x="64" y="100" font-family="sans-serif" font-size="34" font-weight="bold" fill="#1E4D45">YEAR 7 DECIMALS &amp; FRACTIONS PRACTICE</text>
      <text x="64" y="165" font-family="sans-serif" font-size="26" font-weight="bold" fill="#8A5A20">Teacher Method: Place Value Chart</text>
      <text x="64" y="255" font-family="sans-serif" font-size="30" fill="#181A19">Q1: Write the fraction 3/4 as a decimal.</text>
      <text x="64" y="325" font-family="sans-serif" font-size="28" fill="#181A19">Example check: 3/4 = 0.75 (7 tenths and 5 hundredths).</text>
      <text x="64" y="405" font-family="sans-serif" font-size="28" fill="#181A19">Q2: Write 0.4 as a simplified fraction using the Place Value Chart.</text>
    `,
  },
];

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const manifestFixtures = [];

  for (const spec of SPECS) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">${spec.svgBody}</svg>`;

    // Automated single-source-of-truth consistency verification BEFORE rasterising!
    for (const tok of spec.expectedKeyTokens) {
      if (!svg.includes(tok)) {
        throw new Error(`Consistency check FAILED for ${spec.fixtureId}: missing token "${tok}" in SVG source.`);
      }
    }
    for (const expr of spec.expectedMathExpressions) {
      if (!svg.includes(expr)) {
        throw new Error(`Consistency check FAILED for ${spec.fixtureId}: missing math expression "${expr}" in SVG source.`);
      }
    }

    const tmpSvg = `/tmp/${spec.fixtureId}.svg`;
    const outPng = path.join(OUT_DIR, spec.fileName);
    await fs.writeFile(tmpSvg, svg, "utf-8");

    execFileSync(
      "magick",
      ["-density", "144", tmpSvg, ...(spec.magickArgs ?? []), "-strip", `PNG:${outPng}`],
      { stdio: "pipe" }
    );
    await fs.unlink(tmpSvg).catch(() => {});

    const pngBuf = await fs.readFile(outPng);
    const pngSha256 = crypto.createHash("sha256").update(pngBuf).digest("hex");

    manifestFixtures.push({
      fixtureId: spec.fixtureId,
      replacesPhase4bId: spec.replacesPhase4bId,
      fileName: spec.fileName,
      category: spec.category,
      captureOrigin: spec.captureOrigin,
      expectedClassification: spec.expectedClassification,
      expectedKeyTokens: spec.expectedKeyTokens,
      expectedMathExpressions: spec.expectedMathExpressions,
      expectedTeacherMethod: spec.expectedTeacherMethod,
      expectedQuestionInterpretation: spec.expectedQuestionInterpretation,
      automatedSourceConsistencyVerified: true,
      pngSha256,
    });
  }

  const manifest = {
    version: "phase6a-multimodal-v2.0.0",
    generatedAt: new Date().toISOString(),
    containsRealStudentData: false,
    originalPhase4bFixturesPreservedUntouched: true,
    captureDisclosure:
      "Corrected synthetic raster PNGs verified by automated SVG-to-ground-truth consistency check. Genuine photographed fictional worksheets remain required before Phase 6B/pilot.",
    fixtures: manifestFixtures,
  };

  await fs.writeFile(
    path.join(OUT_DIR, "ground-truth-v2.json"),
    JSON.stringify(manifest, null, 2) + "\n",
    "utf-8"
  );
  console.log(`Generated ${manifestFixtures.length} verified v2 fixtures in ${OUT_DIR}`);
}

main();
