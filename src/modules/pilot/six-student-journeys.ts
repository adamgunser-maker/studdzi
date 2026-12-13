/**
 * Studdzi Phase 6B — Six Reproducible Fictional NZ Student Journeys
 *
 * Covers the approved initial pilot scope:
 * - Ages 8–9 (Years 4–5): Mathematics & English
 * - Ages 10–11 (Years 6–7): Mathematics & English
 * - Ages 12–13 (Years 8–9): Mathematics & English
 *
 * 100% synthetic/fictional student profiles and fictional schoolwork only.
 */

import type { PilotAgeSubBand as PilotAgeBand } from "@/modules/pilot/pilot-scope-config";

export interface FictionalStudentJourney {
  id: string;
  studentName: string;
  age: number;
  ageBand: PilotAgeBand;
  nzYear: string;
  subject: "mathematics" | "english";
  subjectDisplay: "Mathematics" | "English";
  guardianName: string;
  tutorName: string;
  homeGreeting: string;
  continuityLine: string;
  uploadedMaterial: {
    filename: string;
    pageCount: number;
    assessmentDate: string;
    extractedTeacherMethodOrRubric: string;
    uncertaintyConfirmed: string;
  };
  adaptiveStudyPlan: string[];
  tutorInteraction: {
    tutorOpening: string;
    interactiveVisualTool: string;
    studentReasoningAttempt: string;
    misconceptionIdentified: string;
    alternativeExplanation: string;
    independentAssessmentPrompt: string;
    independentStudentResponse: string;
    independentOutcome: "INDEPENDENTLY_DEMONSTRATED" | "UNDERSTOOD_WITH_ASSISTANCE";
  };
  sessionReview: {
    whatClicked: string;
    nextRevisit: string;
    studentFeedback: string;
  };
  guardianProgressSummary: {
    overview: string;
    independentVsAssisted: string;
    retentionNote: string;
    suggestedHomeSupport: string;
  };
}

export const SIX_FICTIONAL_STUDENT_JOURNEYS: readonly FictionalStudentJourney[] = [
  {
    id: "nz-8-9-maths",
    studentName: "Mila Rangi",
    age: 8,
    ageBand: "8-9",
    nzYear: "Year 4",
    subject: "mathematics",
    subjectDisplay: "Mathematics",
    guardianName: "Aroha Rangi (Synthetic Guardian)",
    tutorName: "Pip",
    homeGreeting: "Kia ora Mila — ready to slice up a few fractions?",
    continuityLine:
      "You nailed halves and quarters on the number line yesterday. Today we can try comparing 1/3 and 1/4 from Mrs Patel's sheet.",
    uploadedMaterial: {
      filename: "fictional-y4-fraction-strips-sheet.png",
      pageCount: 2,
      assessmentDate: "Next Friday",
      extractedTeacherMethodOrRubric:
        "Draw equal-length fraction bars before comparing unit fractions.",
      uncertaintyConfirmed:
        "Bottom corner number '1/6' was faintly smudged — Mila and Aroha confirmed it reads 1/6.",
    },
    adaptiveStudyPlan: [
      "1. Quick warm-up: place 1/2 on the number line",
      "2. Compare 1/3 and 1/4 using equal fraction bars",
      "3. Try one independent comparison without hints",
    ],
    tutorInteraction: {
      tutorOpening:
        "Let's line up two equal bars — one cut into 3 pieces and one cut into 4 pieces. Which piece looks wider?",
      interactiveVisualTool: "fractions",
      studentReasoningAttempt: "I think 1/4 is bigger because 4 is bigger than 3.",
      misconceptionIdentified:
        "Whole-number bias: assuming a larger denominator means a larger fraction piece.",
      alternativeExplanation:
        "Imagine sharing one pizza equally with 3 friends versus 4 friends. More people sharing the same pizza means each slice gets smaller — look at the bar segments side by side.",
      independentAssessmentPrompt:
        "Without a hint: which is larger, 1/5 or 1/8, and why?",
      independentStudentResponse:
        "1/5 is larger because the same bar is cut into fewer pieces, so each piece is wider.",
      independentOutcome: "INDEPENDENTLY_DEMONSTRATED",
    },
    sessionReview: {
      whatClicked: "Comparing unit fractions using equal-length visual bars.",
      nextRevisit: "Quick retrieval check in 3 days with 1/6 vs 1/3.",
      studentFeedback: "The pizza bar picture made sense straight away.",
    },
    guardianProgressSummary: {
      overview:
        "Mila practised comparing unit fractions using her teacher's equal-bar method.",
      independentVsAssisted:
        "Needed visual guidance on 1/3 vs 1/4, then explained 1/5 vs 1/8 independently.",
      retentionNote: "Scheduled for a short retrieval check later this week (provisional estimate, not a formal test).",
      suggestedHomeSupport: "Ask Mila to compare equal-sized fruit or toast slices when cooking.",
    },
  },
  {
    id: "nz-8-9-english",
    studentName: "Ollie Chen",
    age: 9,
    ageBand: "8-9",
    nzYear: "Year 5",
    subject: "english",
    subjectDisplay: "English",
    guardianName: "Mei Chen (Synthetic Guardian)",
    tutorName: "Pip",
    homeGreeting: "Hey Ollie — let's build stronger sentences for your story.",
    continuityLine:
      "You chose vivid verbs in your adventure opening yesterday. Today we can practise punctuation and joining two short ideas smoothly.",
    uploadedMaterial: {
      filename: "fictional-y5-narrative-rubric.pdf",
      pageCount: 2,
      assessmentDate: "In 10 days",
      extractedTeacherMethodOrRubric:
        "Teacher checklist: capital letters, full stops, at least two sensory details, and one varied sentence starter.",
      uncertaintyConfirmed: "All two pages extracted clearly (0 uncertain lines).",
    },
    adaptiveStudyPlan: [
      "1. Highlight sensory clues in 'The Harbour Lantern'",
      "2. Combine two choppy sentences with 'because' or 'while'",
      "3. Revise two sentences of your own draft independently",
    ],
    tutorInteraction: {
      tutorOpening:
        "Read your two sentences aloud: 'The wind blew hard. The shed door banged.' How could we connect them so the reader feels the storm?",
      interactiveVisualTool: "sentence_paragraph_structure",
      studentReasoningAttempt: "The wind blew hard, the shed door banged.",
      misconceptionIdentified:
        "Comma splice: joining two complete sentences with only a comma.",
      alternativeExplanation:
        "A comma is like a tiny breath — it isn't strong enough to hold two full sentences together by itself. Try adding a joining word like 'so' or 'while', or using a full stop.",
      independentAssessmentPrompt:
        "Now fix this pair in your own way: 'The dog barked loudly. The gate swung open.'",
      independentStudentResponse:
        "The dog barked loudly while the gate swung open.",
      independentOutcome: "INDEPENDENTLY_DEMONSTRATED",
    },
    sessionReview: {
      whatClicked: "Spotting comma splices and choosing joining words.",
      nextRevisit: "Sensory verb check during next story draft.",
      studentFeedback: "I liked testing different joining words to hear how they sound.",
    },
    guardianProgressSummary: {
      overview:
        "Ollie worked on sentence boundaries and sensory details against his Year 5 writing checklist.",
      independentVsAssisted:
        "Corrected comma splices with a prompt first, then joined a new sentence pair independently.",
      retentionNote: "Practising stage — needs one more writing session to confirm lasting habit.",
      suggestedHomeSupport: "Have Ollie read two sentences of his story aloud to hear natural pauses.",
    },
  },
  {
    id: "nz-10-11-maths",
    studentName: "Tama Kauri",
    age: 11,
    ageBand: "10-11",
    nzYear: "Year 7",
    subject: "mathematics",
    subjectDisplay: "Mathematics",
    guardianName: "Hemi Kauri (Synthetic Guardian)",
    tutorName: "Pip",
    homeGreeting: "Kia ora Tama — decimals went smoothly yesterday.",
    continuityLine:
      "You did really well with decimals yesterday. I thought we could spend a little time on fractions today, then look at your long-division sheet. Sound good?",
    uploadedMaterial: {
      filename: "fictional-y7-fractions-and-division-booklet.pdf",
      pageCount: 4,
      assessmentDate: "Next Wednesday",
      extractedTeacherMethodOrRubric:
        "Common Denominator Table for fraction addition; Standard Long Division showing subtraction and remainder.",
      uncertaintyConfirmed:
        "Confirmed Q4 remainder instruction on page 3 before adding to study plan.",
    },
    adaptiveStudyPlan: [
      "1. Quick retrieval: decimal place value (tenths vs hundredths)",
      "2. Add 3/4 + 1/8 using the Common Denominator Table",
      "3. Independent long-division check: 158 ÷ 4",
    ],
    tutorInteraction: {
      tutorOpening:
        "Your teacher wants the Common Denominator Table for 3/4 + 1/8. Before we add, what denominator works for both?",
      interactiveVisualTool: "long_division",
      studentReasoningAttempt: "3/4 + 1/8 = 4/12 because 3+1=4 and 4+8=12.",
      misconceptionIdentified:
        "Adding numerators and denominators straight across instead of finding a common denominator.",
      alternativeExplanation:
        "Adding 4 and 8 at the bottom actually makes the pieces smaller — 4/12 is less than 3/4! Let's split the 3/4 bar into eighths so both fractions use the exact same slice size.",
      independentAssessmentPrompt:
        "Your turn without hints: compute 2/3 + 1/6 showing your common denominator.",
      independentStudentResponse: "2/3 = 4/6, so 4/6 + 1/6 = 5/6.",
      independentOutcome: "INDEPENDENTLY_DEMONSTRATED",
    },
    sessionReview: {
      whatClicked: "Converting to equivalent fractions before adding.",
      nextRevisit: "Long division remainder check tomorrow.",
      studentFeedback: "Seeing 4/12 shrink on the bar proved why you can't add denominators.",
    },
    guardianProgressSummary: {
      overview:
        "Tama focused on adding unlike fractions using his teacher's Common Denominator Table.",
      independentVsAssisted:
        "Worked through the denominator misconception with visual bars, then solved 2/3 + 1/6 independently.",
      retentionNote: "Retained decimal place value from yesterday; fraction addition moved to independently demonstrated.",
      suggestedHomeSupport: "No extra drill needed tonight — a short 5-minute check before Wednesday's quiz is planned.",
    },
  },
  {
    id: "nz-10-11-english",
    studentName: "Sienna Brooks",
    age: 10,
    ageBand: "10-11",
    nzYear: "Year 6",
    subject: "english",
    subjectDisplay: "English",
    guardianName: "Rachel Brooks (Synthetic Guardian)",
    tutorName: "Pip",
    homeGreeting: "Hi Sienna — ready to hunt for clues in today's passage?",
    continuityLine:
      "Last session you spotted direct facts quickly. Today we're practising inference — backing up your own interpretation with lines from the text.",
    uploadedMaterial: {
      filename: "fictional-y6-reading-comprehension-pack.pdf",
      pageCount: 3,
      assessmentDate: "In 2 weeks",
      extractedTeacherMethodOrRubric:
        "Reading rubric: 1) Clear inference in own words, 2) Specific quote or line from text, 3) Explain how the evidence supports your view.",
      uncertaintyConfirmed: "All passages legible; rubric criteria confirmed.",
    },
    adaptiveStudyPlan: [
      "1. Read 'The Harbour Lantern' and highlight two clues",
      "2. Explain what those clues imply about Tane",
      "3. Write an independent evidence-backed answer",
    ],
    tutorInteraction: {
      tutorOpening:
        "Highlight the sentence that shows Tane knows the jetty well — there's more than one good clue here.",
      interactiveVisualTool: "reading_comprehension",
      studentReasoningAttempt: "He is brave because he likes boats.",
      misconceptionIdentified:
        "Unsupported generalisation: making a claim without anchoring it to specific text evidence.",
      alternativeExplanation:
        "Your idea could work, but the reader needs to see which exact words made you think that. Look at sentence 4: he counted fourteen paces in the dark without a torch — what does that tell us?",
      independentAssessmentPrompt:
        "Using your own words and one detail from the passage, explain how the author shows the weather is rough.",
      independentStudentResponse:
        "The author shows rough weather when the southerly gust rattles the boatshed roof and salt mist blurs the ferry light.",
      independentOutcome: "INDEPENDENTLY_DEMONSTRATED",
    },
    sessionReview: {
      whatClicked: "Pairing an inference with exact evidence from the passage.",
      nextRevisit: "Vocabulary in context next session.",
      studentFeedback: "Highlighting the line first made writing the answer way easier.",
    },
    guardianProgressSummary: {
      overview:
        "Sienna practised evidence-based reading inference using her Year 6 rubric.",
      independentVsAssisted:
        "Moved from general statements to independently citing two specific textual details.",
      retentionNote: "Building steady consistency; rubric evaluation flagged 0 uncertainty.",
      suggestedHomeSupport: "When reading together, ask 'which sentence gave you that clue?'",
    },
  },
  {
    id: "nz-12-13-maths",
    studentName: "Liam Patel",
    age: 13,
    ageBand: "12-13",
    nzYear: "Year 9",
    subject: "mathematics",
    subjectDisplay: "Mathematics",
    guardianName: "Dev Patel (Synthetic Guardian)",
    tutorName: "Pip",
    homeGreeting: "Welcome back, Liam — let's balance two-step equations.",
    continuityLine:
      "You solved one-step equations cleanly last week. Today we'll tackle 3x + 4 = 19 and check why the order of inverse operations matters.",
    uploadedMaterial: {
      filename: "fictional-y9-algebra-practice-sheet.png",
      pageCount: 2,
      assessmentDate: "Next Thursday",
      extractedTeacherMethodOrRubric:
        "Show balanced inverse operations on both sides of the equals sign and substitute back to verify.",
      uncertaintyConfirmed: "Confirmed negative sign on Q7 after zoom check.",
    },
    adaptiveStudyPlan: [
      "1. Retrieval check: solve x - 7 = 12",
      "2. Balance 3x + 4 = 19 step-by-step",
      "3. Independent check: 4x - 5 = 23 with substitution proof",
    ],
    tutorInteraction: {
      tutorOpening:
        "We've got 3x + 4 = 19. To keep both sides balanced, what's the cleanest first move?",
      interactiveVisualTool: "introductory_algebra",
      studentReasoningAttempt: "Divide by 3 first, so x + 4 = 19/3.",
      misconceptionIdentified:
        "Partial division error: dividing only the 3x term by 3 instead of the entire left-hand side.",
      alternativeExplanation:
        "If you divide the left side by 3, the +4 gets divided by 3 too — which gives messy fractions. Subtracting 4 from both sides first isolates 3x cleanly as 15.",
      independentAssessmentPrompt:
        "Try 4x - 5 = 23 independently and check your answer by substituting x back in.",
      independentStudentResponse:
        "Add 5 to both sides -> 4x = 28 -> divide by 4 -> x = 7. Check: 4(7) - 5 = 23.",
      independentOutcome: "INDEPENDENTLY_DEMONSTRATED",
    },
    sessionReview: {
      whatClicked: "Undo addition/subtraction before division, then verify by substitution.",
      nextRevisit: "Equations with brackets next session.",
      studentFeedback: "Clear and fast — liked that it didn't over-explain once I got it.",
    },
    guardianProgressSummary: {
      overview:
        "Liam worked on Year 9 two-step linear equations using his teacher's balanced-sides method.",
      independentVsAssisted:
        "Resolved a partial-division mistake with one counter-example, then solved and verified 4x - 5 = 23 independently.",
      retentionNote: "Strong independent accuracy on today's check; spaced retrieval scheduled in 4 days.",
      suggestedHomeSupport: "Liam is working independently; no additional intervention needed.",
    },
  },
  {
    id: "nz-12-13-english",
    studentName: "Chloe Wiremu",
    age: 12,
    ageBand: "12-13",
    nzYear: "Year 8",
    subject: "english",
    subjectDisplay: "English",
    guardianName: "Kiri Wiremu (Synthetic Guardian)",
    tutorName: "Pip",
    homeGreeting: "Kia ora Chloe — let's sharpen your persuasive paragraph.",
    continuityLine:
      "Your argument outline on native planting had a strong point. Today we'll build the PEEL structure and test whether your evidence actually persuades a sceptical reader.",
    uploadedMaterial: {
      filename: "fictional-y8-persuasive-rubric.pdf",
      pageCount: 2,
      assessmentDate: "In 9 days",
      extractedTeacherMethodOrRubric:
        "PEEL paragraph rubric: Point, specific Evidence, Explanation linking to audience impact, Link sentence, formal tone.",
      uncertaintyConfirmed: "Rubric weighting verified cleanly.",
    },
    adaptiveStudyPlan: [
      "1. Review teacher PEEL rubric criteria",
      "2. Draft your own Point + Evidence sentences",
      "3. Revise independently using constructive rubric feedback",
    ],
    tutorInteraction: {
      tutorOpening:
        "You're arguing for native flax along the field boundary. Draft your Point and Evidence — I won't write it for you, I'll help you stress-test it.",
      interactiveVisualTool: "sentence_paragraph_structure",
      studentReasoningAttempt:
        "Our school should plant flax because plants are good and it will look nice.",
      misconceptionIdentified:
        "Vague evidence ('plants are good') without connecting to a concrete audience benefit.",
      alternativeExplanation:
        "Imagine the school board reading 'plants are good' — they'll ask 'good how?'. What specific problem does flax solve on a windy New Zealand sports field?",
      independentAssessmentPrompt:
        "Revise your Point and Evidence in your own words with one concrete benefit for students or wildlife.",
      independentStudentResponse:
        "Planting native harakeke along the southern fence would shelter students from winter southerlies while giving tūī a reliable nectar source.",
      independentOutcome: "INDEPENDENTLY_DEMONSTRATED",
    },
    sessionReview: {
      whatClicked: "Replacing vague claims with concrete NZ-specific evidence.",
      nextRevisit: "Counter-argument paragraph in next relay.",
      studentFeedback: "Thinking about a sceptical school board actually made my writing sharper.",
    },
    guardianProgressSummary: {
      overview:
        "Chloe drafted and revised a Year 8 PEEL persuasive paragraph using her teacher's rubric (100% student-authored).",
      independentVsAssisted:
        "Strengthened vague evidence into a concrete, audience-aware argument independently.",
      retentionNote: "Demonstrated strong revision skill; rubric evaluator confirms high evidence clarity.",
      suggestedHomeSupport: "Ask Chloe to share her harakeke argument at dinner and test a friendly counter-question.",
    },
  },
] as const;

export function getFictionalJourneyById(id: string): FictionalStudentJourney {
  return (
    SIX_FICTIONAL_STUDENT_JOURNEYS.find((j) => j.id === id) ??
    SIX_FICTIONAL_STUDENT_JOURNEYS[2] // default Tama Kauri (10-11 Maths)
  );
}
