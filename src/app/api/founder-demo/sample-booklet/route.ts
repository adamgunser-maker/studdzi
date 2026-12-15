import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";

const MATHS_BOOKLET = `FICTIONAL NEW ZEALAND YEAR 7 MATHS REVISION BOOKLET (SYNTHETIC FOUNDER TEST)
===========================================================================
School: Kowhai Intermediate (Fictional)
Subject: Mathematics — Term 3 Revision
Assessment Date: ${new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)}
Marking Rubric: Full marks require clear step-by-step working on paper (4 marks per question).

TOPIC 1: Fractions, Decimals and Percentages
Learning Objective: Convert common fractions (such as 3/8 and 5/8) into decimals and percentages accurately.
Teacher Required Method:
- Step 1: Divide the numerator (top number) by the denominator (bottom number) using clear division working.
- Step 2: Multiply the decimal by 100 to express the value as a percentage.
- Prohibited shortcut: Do not write a final answer without showing the division step, and do not place the numerator and denominator side by side (e.g. 3/8 is NOT 0.38).

TOPIC 2: Equivalent Fractions & Adding Unlike Denominators
Learning Objective: Add fractions with different denominators (e.g. 3/4 + 1/8) using the Common Denominator Equivalence Table.
Teacher Required Method:
- Step 1: Find the lowest common denominator.
- Step 2: Convert each fraction to an equivalent fraction.
- Step 3: Add the numerators only; keep the denominator unchanged.
- Prohibited shortcut: Never add denominators directly (e.g. 3/4 + 1/8 is NOT 4/12), and do not convert to decimals when fraction method is specified.

TOPIC 3: Coordinates & Basic Geometry
Learning Objective: Plot coordinates (x, y) in Quadrant 1 and find missing interior angles of a triangle (sum = 180 degrees).
`;

const ENGLISH_BOOKLET = `FICTIONAL NEW ZEALAND YEAR 7 ENGLISH REVISION BOOKLET (SYNTHETIC FOUNDER TEST)
=============================================================================
School: Kowhai Intermediate (Fictional)
Subject: English — Reading Comprehension & Evidence-Based Writing
Assessment Date: ${new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10)}
Marking Rubric: Answers must include a short quoted phrase from the passage and explain the effect on the reader in the student's own words.

PASSAGE: "The Lost Photograph" (Fictional)
"When Ava found the old photograph in the attic, she didn't recognise the place at first. It showed a beach she had never seen, with a wooden house on the dunes and a group of people laughing in the sun. There was something about it that made her want to know more."

TOPIC 1: Reading Comprehension & Textual Evidence
Learning Objective: Explain how the writer creates mood or atmosphere using specific quoted evidence from the passage.
Teacher Required Method:
- Step 1: State your interpretation clearly (multiple valid interpretations are welcomed — e.g. warmth and joy, or curiosity and mystery).
- Step 2: Highlight and quote a short phrase directly from the passage.
- Step 3: Explain in your own words how that phrase creates the feeling.
- Academic Integrity Rule: Studdzi guides reasoning and feedback; the student writes their own sentences.

TOPIC 2: Vocabulary in Context
Learning Objective: Explain vocabulary in context ("recognise", "dunes", "attic").
`;

export async function GET(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const subject = request.nextUrl.searchParams.get("subject") === "english"
    ? "english"
    : "maths";

  const content = subject === "english" ? ENGLISH_BOOKLET : MATHS_BOOKLET;
  const filename =
    subject === "english"
      ? "fictional-nz-year7-english-revision-booklet.txt"
      : "fictional-nz-year7-maths-revision-booklet.txt";

  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
