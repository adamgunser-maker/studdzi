import fs from "node:fs/promises";
import path from "node:path";
import zlib from "node:zlib";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export const NZ_YEAR7_BOOKLET_PAGES: Array<{
  pageNumber: number;
  title: string;
  lines: string[];
}> = [
  {
    pageNumber: 1,
    title: "Topic 1: Year 7 Mathematics Revision Booklet — Assessment Overview",
    lines: [
      "Aotearoa Fictional Intermediate School — Synthetic Phase 2 Demo",
      "Year 7 Mathematics Term 4 Revision Booklet (12 Pages)",
      "Learning Objective NZC-Y7-00: Review fractions, decimals, percentages, coordinates, ratios, probability, multiplication and division.",
      "Assessment Instructions: Complete all working in the space provided. Calculators are NOT permitted.",
      "This booklet is 100% fictional synthetic material created for Studdzi Phase 2 verification.",
    ],
  },
  {
    pageNumber: 2,
    title: "Topic 2: Fractions and Decimals",
    lines: [
      "Learning Objective NZC-Y7-FRAC: Add and compare fractions with related denominators using equivalent fractions.",
      "Teacher Method: Common Denominator Equivalence Table",
      "Required Working: Show the multiplication used to convert both fractions before adding numerators.",
      "Do Not Use: Decimal calculator approximation",
      "Key Term: Equivalent Fraction — Two fractions that represent the same part of a whole.",
      "Worked Example: Calculate 2/3 + 1/6",
      "Step 1: Convert 2/3 to sixths by multiplying numerator and denominator by 2 to get 4/6.",
      "Step 2: Add the numerators: 4/6 + 1/6 = 5/6.",
      "Q1. Calculate 3/4 + 1/8 showing your equivalence step.",
    ],
  },
  {
    pageNumber: 3,
    title: "Topic 2: Decimals and Place Value",
    lines: [
      "Learning Objective NZC-Y7-DEC: Order decimals to three decimal places and convert simple decimals to fractions.",
      "Teacher Method: Place Value Alignment Grid",
      "Required Working: Align decimal points vertically and write trailing placeholder zeros.",
      "Key Term: Tenths — The first place value column to the right of the decimal point.",
      "Worked Example: Order 0.45, 0.405, and 0.5 from smallest to largest.",
      "Step 1: Rewrite with three decimal places: 0.450, 0.405, 0.500.",
      "Step 2: Compare place values: 0.405 < 0.450 < 0.500.",
      "Q2. Arrange 1.2, 1.095, and 1.18 in ascending order.",
    ],
  },
  {
    pageNumber: 4,
    title: "Topic 3: Percentages and Discounts",
    lines: [
      "Learning Objective NZC-Y7-PCT: Calculate percentage discounts on whole-dollar NZD prices.",
      "Teacher Method: 10% Benchmark Chunking Method",
      "Required Working: First state 10% of the price, scale to the target percentage, then subtract from the original price.",
      "Do Not Use: Direct decimal multiplier shortcut without showing 10% step",
      "Worked Example: Find the sale price of a $60 backpack with a 25% discount.",
      "Step 1: Find 10% of $60 = $6. So 20% = $12 and 5% = $3.",
      "Step 2: Total discount = $12 + $3 = $15.",
      "Step 3: Sale price = $60 - $15 = $45.",
      "Q3. A $80 raincoat is discounted by 15%. Show your 10% and 5% working.",
    ],
  },
  {
    pageNumber: 5,
    title: "Topic 4: Coordinates and Grid Positions",
    lines: [
      "Learning Objective NZC-Y7-COORD: Plot and read ordered pairs on a first-quadrant coordinate grid.",
      "Teacher Method: Along-the-Corridor then Up-the-Stairs (x, y) Convention",
      "Required Working: Label both axes and write coordinates inside parentheses with a comma.",
      "Key Term: Ordered Pair — A pair of numbers (x, y) giving horizontal then vertical position.",
      "[Diagram: 10x10 Coordinate Grid showing Point A at (3, 5) and Point B at (7, 2)]",
      "Worked Example: Find the coordinates of the school library located 4 units right and 6 units up.",
      "Step 1: Read horizontal axis first: x = 4.",
      "Step 2: Read vertical axis second: y = 6. Coordinate is (4, 6).",
      "Q4. Plot (2, 7) and (6, 7) and state the distance between them.",
    ],
  },
  {
    pageNumber: 6,
    title: "Topic 4: Compass Directions",
    lines: [
      "Learning Objective NZC-Y7-COMP: Describe routes using 8-point compass directions and quarter/half turns.",
      "Teacher Method: North-Aligned 8-Point Compass Reference",
      "Required Working: State both the direction (e.g. NE, SW) and the number of grid squares.",
      "[Diagram: 8-Point Compass Rose N, NE, E, SE, S, SW, W, NW]",
      "Worked Example: Facing North, turn 135 degrees clockwise.",
      "Step 1: 90 degrees clockwise from North is East.",
      "Step 2: Another 45 degrees clockwise reaches South-East (SE).",
      "Q5. From (2, 2), move 3 units East and 2 units North. What are the new coordinates?",
    ],
  },
  {
    pageNumber: 7,
    title: "Topic 5: Ratios",
    lines: [
      "Learning Objective NZC-Y7-RAT: Write and simplify part-to-part ratios in simplest whole-number form.",
      "Teacher Method: Highest Common Factor (HCF) Ratio Reduction",
      "Required Working: State the common factor divided into both parts of the ratio.",
      "Key Term: Simplest Form — A ratio where the terms share no common factor greater than 1.",
      "Worked Example: Simplify the ratio 12 : 18.",
      "Step 1: Identify the Highest Common Factor of 12 and 18, which is 6.",
      "Step 2: Divide both sides by 6 to get 2 : 3.",
      "Q6. A paint mix uses 15 mL blue and 25 mL yellow. Write the ratio in simplest form.",
    ],
  },
  {
    pageNumber: 8,
    title: "Topic 5: Probability",
    lines: [
      "Learning Objective NZC-Y7-PROB: Express simple probabilities as fractions using equally likely outcomes.",
      "Teacher Method: Sample Space Listing before Fraction Calculation",
      "Required Working: List all possible outcomes in the sample space before writing the fraction.",
      "Key Term: Sample Space — The complete set of all possible outcomes of an experiment.",
      "Worked Example: A fair 6-sided die is rolled. Find the probability of rolling an even number.",
      "Step 1: Sample space = {1, 2, 3, 4, 5, 6} (6 outcomes).",
      "Step 2: Even outcomes = {2, 4, 6} (3 outcomes). Probability = 3/6 = 1/2.",
      "Q7. A bag has 3 green, 2 red, and 5 blue marbles. Find P(blue) as a simplified fraction.",
    ],
  },
  {
    pageNumber: 9,
    title: "Topic 6: Multiplication",
    lines: [
      "Learning Objective NZC-Y7-MUL: Multiply two-digit numbers accurately using partitioned place values.",
      "Teacher Method: Area Model (Box Partitioning) Multiplication",
      "Required Working: Partition each number into tens and ones, show all four partial products, and sum them.",
      "Do Not Use: Lattice grid shortcut",
      "Worked Example: Calculate 34 x 26 using the Area Model.",
      "Step 1: Partition 34 = 30 + 4 and 26 = 20 + 6.",
      "Step 2: Partial products: 30x20 = 600, 30x6 = 180, 4x20 = 80, 4x6 = 24.",
      "Step 3: Sum partial products: 600 + 180 + 80 + 24 = 884.",
      "Q8. Calculate 47 x 23 using the Area Model.",
    ],
  },
  {
    pageNumber: 10,
    title: "Topic 6: Long Division",
    lines: [
      "Learning Objective NZC-Y7-DIV: Divide three-digit numbers by one-digit and two-digit divisors with remainders.",
      "Teacher Method: Standard Long Division (Divide-Multiply-Subtract-Bring Down)",
      "Required Working: Show every subtraction step and write any remainder clearly as R or a fraction.",
      "Do Not Use: Mental estimation shortcut without subtraction steps",
      "Worked Example: Calculate 437 / 3 using Standard Long Division.",
      "Step 1: 3 goes into 4 once (1). 4 - 3 = 1; bring down 3 to make 13.",
      "Step 2: 3 goes into 13 four times (4). 13 - 12 = 1; bring down 7 to make 17.",
      "Step 3: 3 goes into 17 five times (5). 17 - 15 = 2. Answer: 145 R 2.",
      "Q9. Calculate 529 / 4 using Standard Long Division.",
    ],
  },
  {
    pageNumber: 11,
    title: "Topic 7: Multi-Step Word Problems (Clarification Section)",
    lines: [
      "Learning Objective NZC-Y7-WORD: Solve two-step contextual problems combining money, ratios, and measurement.",
      "Teacher Note (Unclear): Either the compensation strategy or vertical column method may be acceptable for Section C subtraction — ask your teacher which method is required before the test.",
      "Q10. A school trip costs $145 per student with a 20% early-bird discount. What is the cost for 3 students?",
      "Q11. Check all units (NZD, mL, km) are written on your final answer line.",
    ],
  },
  {
    pageNumber: 12,
    title: "Section 8: Assessment Marking Rubric",
    lines: [
      "Marking Rubric: Year 7 Term 4 Mathematics Check-In",
      "Total Marks: 40",
      "- Method accuracy and teacher-specified working steps (16 marks) — Full marks require the exact class method shown in Sections 2 to 6.",
      "- Correct numerical answers with appropriate units (14 marks) — Final answer without working receives at most half marks.",
      "- Correct subject terminology and coordinate/ratio notation (6 marks) — Use ordered pairs (x, y) and simplified ratios.",
      "- Problem-solving justification and reasonableness check (4 marks) — State a clear concluding sentence.",
    ],
  },
];

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

/**
 * Generates a valid minimal PNG image (warm alabaster page with forest green header stripe)
 * using pure Node zlib — zero native binaries or external services.
 */
function createRepresentativePngPage(width = 320, height = 420): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rawRows: Buffer[] = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 3);
    row[0] = 0; // no filter
    const isHeader = y < 44;
    const isLine = y > 68 && y % 26 === 0 && y < height - 40;
    for (let x = 0; x < width; x++) {
      const idx = 1 + x * 3;
      if (isHeader) {
        row[idx] = 30;
        row[idx + 1] = 77;
        row[idx + 2] = 69;
      } else if (isLine && x > 24 && x < width - 24) {
        row[idx] = 220;
        row[idx + 1] = 214;
        row[idx + 2] = 202;
      } else {
        row[idx] = 250;
        row[idx + 1] = 248;
        row[idx + 2] = 244;
      }
    }
    rawRows.push(row);
  }
  const compressed = zlib.deflateSync(Buffer.concat(rawRows));
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

export async function generateNzYear7BookletPdfBuffer(): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle("Studdzi Synthetic NZ Year 7 Mathematics Revision Booklet");
  pdfDoc.setAuthor("Studdzi Phase 2 Synthetic Fixture Generator");

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  for (const pageSpec of NZ_YEAR7_BOOKLET_PAGES) {
    const page = pdfDoc.addPage([595, 842]); // A4
    let y = 785;

    page.drawText(`Page ${pageSpec.pageNumber} of 12 — Synthetic Fixture`, {
      x: 50,
      y: 812,
      size: 9,
      font: fontRegular,
      color: rgb(0.35, 0.37, 0.36),
    });

    page.drawText(pageSpec.title, {
      x: 50,
      y,
      size: 14,
      font: fontBold,
      color: rgb(0.12, 0.3, 0.27),
    });
    y -= 30;

    for (const line of pageSpec.lines) {
      // Simple word wrap at ~78 chars
      const words = line.split(" ");
      let current = "";
      for (const word of words) {
        if ((current + " " + word).trim().length > 78) {
          page.drawText(current.trim(), {
            x: 50,
            y,
            size: 10.5,
            font: fontRegular,
            color: rgb(0.1, 0.1, 0.1),
          });
          y -= 17;
          current = word;
        } else {
          current = (current + " " + word).trim();
        }
      }
      if (current.trim().length > 0) {
        page.drawText(current.trim(), {
          x: 50,
          y,
          size: 10.5,
          font: fontRegular,
          color: rgb(0.1, 0.1, 0.1),
        });
        y -= 22;
      }
    }
  }

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}

async function main() {
  const outDir = path.resolve(process.cwd(), "fixtures/nz-year7-maths-booklet");
  await fs.mkdir(outDir, { recursive: true });

  const pdfBuffer = await generateNzYear7BookletPdfBuffer();
  const pdfPath = path.join(outDir, "nz-year7-maths-revision-booklet.pdf");
  await fs.writeFile(pdfPath, pdfBuffer);

  const pngPage2 = createRepresentativePngPage();
  const pngPage10 = createRepresentativePngPage();
  await fs.writeFile(path.join(outDir, "page-02-fractions-sample.png"), pngPage2);
  await fs.writeFile(path.join(outDir, "page-10-division-sample.png"), pngPage10);

  console.log(
    `Generated 12-page synthetic NZ Year 7 PDF (${pdfBuffer.byteLength} bytes) and 2 PNG sample pages in ${outDir}`
  );
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
