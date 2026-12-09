import type { EducationalStage } from "@prisma/client";

/**
 * MODULE: Evidence-Based Pedagogy Library (Vault 3 — Proprietary IP)
 * ============================================================================
 * Structured, versioned catalogue of 13 instructional approaches.
 *
 * Epistemic Integrity Notice:
 * - Contains original engineering summaries of established educational research
 *   traditions without invented citations, fabricated efficacy percentages, or
 *   claimed expert endorsements.
 * - All entries are marked `UNREVIEWED_PENDING_EDUCATOR_REVIEW`.
 * - This initial library is NOT represented as clinically or academically
 *   validated.
 */

export const PEDAGOGY_LIBRARY_META = Object.freeze({
  libraryVersion: "1.0.0-phase3a",
  vault: "VAULT_3_IP",
  clinicallyOrAcademicallyValidated: false,
  educatorReviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
});

export interface PedagogyStrategySpec {
  readonly key: string;
  readonly name: string;
  readonly version: string;
  readonly reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW";
  readonly educationalPurpose: string;
  readonly appropriateUseCases: readonly string[];
  readonly prerequisiteKnowledge: string;
  readonly potentialLimitations: readonly string[];
  readonly ageAndDevelopmentalConsiderations: Record<EducationalStage, string>;
  readonly subjectSpecificAdaptations: Record<string, string>;
  readonly exampleTeachingSequence: readonly string[];
  readonly expectedMeasurableOutcomes: readonly string[];
  readonly evidenceSummary: string;
}

export const PEDAGOGY_LIBRARY: readonly PedagogyStrategySpec[] = Object.freeze([
  {
    key: "explicit-instruction",
    name: "Explicit Instruction",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Clearly model a new concept or required teacher procedure step by step before asking the learner to perform it independently.",
    appropriateUseCases: [
      "Introducing an unfamiliar curriculum concept or teacher-mandated algorithm",
      "Repairing foundational gaps when mastery is low",
    ],
    prerequisiteKnowledge: "Minimal prior schema for the target objective.",
    potentialLimitations: [
      "Can become overly passive if not quickly followed by active practice",
      "Redundant for learners who already demonstrate strong fluency",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Use short sentences, concrete numbers, and one micro-step per turn.",
      SECONDARY: "State the rule concisely, show the required working format, then check understanding.",
      UNIVERSITY: "State formal definitions, assumptions, and boundary conditions clearly before derivation.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Demonstrate each algebraic or arithmetic transformation explicitly in the teacher's required notation.",
      science: "Define variables, units, and physical relationships before applying equations.",
      humanities: "Model paragraph structure (claim, evidence, analysis) on a short excerpt.",
    },
    exampleTeachingSequence: [
      "State the objective and required classroom method.",
      "Demonstrate one concise step clearly.",
      "Ask a quick check-for-understanding question.",
    ],
    expectedMeasurableOutcomes: [
      "Accurate reproduction of the required procedure on a parallel problem",
    ],
    evidenceSummary:
      "Grounded in the explicit/direct instruction research tradition (e.g. Rosenshine's principles of instruction); requires educator review for Studdzi curriculum contexts.",
  },
  {
    key: "worked-example-scaffolding",
    name: "Worked Examples",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Reduce extraneous cognitive load during early skill acquisition by showing a complete, annotated solution before fading into practice.",
    appropriateUseCases: [
      "Early mastery bands where unguided trial-and-error causes overload",
      "Demonstrating required teacher working formats",
    ],
    prerequisiteKnowledge: "Basic familiarity with the underlying notation.",
    potentialLimitations: [
      "Expertise reversal effect: less effective or distracting for high-mastery learners",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Keep worked examples to 2–3 clearly numbered steps with familiar contexts.",
      SECONDARY: "Annotate why each step preserves equivalence or meets rubric criteria.",
      UNIVERSITY: "Highlight proof structure and key lemmas rather than routine algebra.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Show a parallel problem solved using the exact teacher-mandated method.",
      science: "Walk through unit conversion and formula substitution step by step.",
      humanities: "Show one annotated analytical sentence before asking the learner to draft their own.",
    },
    exampleTeachingSequence: [
      "Present a parallel worked example aligned to the teacher's method.",
      "Highlight the critical decision step.",
      "Invite the learner to complete the next parallel step independently.",
    ],
    expectedMeasurableOutcomes: [
      "Reduced procedural errors on subsequent guided practice items",
    ],
    evidenceSummary:
      "Draws on Cognitive Load Theory worked-example research (Sweller et al.); unreviewed pending Studdzi educator evaluation.",
  },
  {
    key: "graduated-scaffolding",
    name: "Scaffolding",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Provide temporary, calibrated hints and structural prompts that fade as the learner gains independence.",
    appropriateUseCases: [
      "Learner is stuck mid-problem after an initial attempt",
      "Multi-step problems where the learner knows the rule but struggles with sequencing",
    ],
    prerequisiteKnowledge: "Partial exposure to the target concept.",
    potentialLimitations: [
      "Over-scaffolding can mask weak independent recall; assisted answers must not count as independent mastery",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Break tasks into single concrete cues with encouraging neutral tone.",
      SECONDARY: "Start with a conceptual cue before offering a structural step hint.",
      UNIVERSITY: "Offer strategic or theorem-level hints while preserving independent derivation.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Provide Level 1 conceptual hint, Level 2 first-step setup, Level 3 partial worked line.",
      science: "Prompt identification of known quantities and target units first.",
      humanities: "Provide a structural prompt for linking evidence to argument.",
    },
    exampleTeachingSequence: [
      "Acknowledge the learner's current step.",
      "Offer the lightest hint needed to unblock progress.",
      "Fade assistance on the next item to verify independence.",
    ],
    expectedMeasurableOutcomes: [
      "Decreasing hint count across successive items on the same objective",
    ],
    evidenceSummary:
      "Rooted in instructional scaffolding and Zone of Proximal Development frameworks; unreviewed pending educator review.",
  },
  {
    key: "guided-practice",
    name: "Guided Practice",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Bridge explanation and independent work through interactive step-by-step practice with immediate feedback.",
    appropriateUseCases: [
      "Immediately following explicit instruction or a worked example",
      "Developing mastery bands (45%–70%)",
    ],
    prerequisiteKnowledge: "Has seen at least one model of the required method.",
    potentialLimitations: [
      "Must transition to independent practice to confirm durable competence",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Check each step promptly with clear visual spacing.",
      SECONDARY: "Check method compliance and intermediate working lines.",
      UNIVERSITY: "Collaboratively verify key steps of a derivation or argument.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Prompt the learner for the next transformation step and verify working.",
      science: "Check setup of equations and conservation/unit logic before calculation.",
      humanities: "Guide selection of a brief quotation and technique identification.",
    },
    exampleTeachingSequence: [
      "Present one focused problem.",
      "Ask the learner for the first step using the required method.",
      "Verify and guide to completion.",
    ],
    expectedMeasurableOutcomes: [
      "Correct completion of guided items with decreasing prompt dependency",
    ],
    evidenceSummary:
      "Reflects gradual release of responsibility instructional models; unreviewed pending educator review.",
  },
  {
    key: "independent-practice",
    name: "Independent Practice",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Verify that the learner can solve a curriculum-aligned item accurately and with required working without hints.",
    appropriateUseCases: [
      "After guided practice succeeds",
      "When evaluating whether estimated mastery has become demonstrated mastery",
    ],
    prerequisiteKnowledge: "Demonstrated ability to complete guided steps.",
    potentialLimitations: [
      "Premature independent practice can reinforce misconceptions if errors go unchecked",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Keep independent sets short (1–2 questions at a time).",
      SECONDARY: "Mirror assessment rubric working requirements.",
      UNIVERSITY: "Require complete, self-contained justification or proof.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Require final answer plus explicit working steps without hints.",
      science: "Require units, significant figures, and reasoning.",
      humanities: "Require an unassisted analytical paragraph or structured response.",
    },
    exampleTeachingSequence: [
      "Present a fresh curriculum item without pre-filled hints.",
      "Evaluate correctness, working, and method compliance.",
      "Record independent performance separately from assisted performance.",
    ],
    expectedMeasurableOutcomes: [
      "Independent accuracy and full method compliance without assistance",
    ],
    evidenceSummary:
      "Aligned with mastery-learning and deliberate practice principles; unreviewed pending educator review.",
  },
  {
    key: "spaced-retrieval-check",
    name: "Retrieval Practice",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Strengthen long-term memory by asking the learner to recall a concept or procedure from memory before reviewing notes.",
    appropriateUseCases: [
      "High-mastery topics needing consolidation",
      "Assessment preparation review checks",
    ],
    prerequisiteKnowledge: "Prior study of the objective.",
    potentialLimitations: [
      "Ineffective if the learner has never encoded the underlying concept",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Frame as low-stakes quick memory check with calm encouragement.",
      SECONDARY: "Mix brief recall questions with short method explanations.",
      UNIVERSITY: "Prompt recall of definitions, theorem conditions, and counterexamples.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Recall the required method steps and solve one fresh item cold.",
      science: "Recall definitions, formulas, and unit relationships without cues.",
      humanities: "Recall key themes, evidence, and structural criteria.",
    },
    exampleTeachingSequence: [
      "Prompt recall without hints.",
      "Evaluate accuracy and completeness.",
      "Provide concise corrective feedback on any missed element.",
    ],
    expectedMeasurableOutcomes: [
      "Sustained independent recall across sessions",
    ],
    evidenceSummary:
      "Informed by retrieval-practice (testing effect) cognitive psychology literature; unreviewed pending educator review.",
  },
  {
    key: "spaced-repetition",
    name: "Spaced Repetition",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Revisit previously practised objectives across expanding time intervals to counter forgetting before assessments.",
    appropriateUseCases: [
      "Multi-day assessment preparation schedules",
      "Re-checking topics mastered earlier in a term",
    ],
    prerequisiteKnowledge: "At least one prior practice session on the topic.",
    potentialLimitations: [
      "Requires realistic assessment lead time; compressed schedules limit spacing",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Short 5–10 minute revisit blocks across days.",
      SECONDARY: "Schedule retrieval checks 2+ days after initial practice.",
      UNIVERSITY: "Space conceptual synthesis and problem sets across weeks.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Revisit multi-step procedures after a delay without showing worked examples first.",
      science: "Re-test terminology and equation application across sessions.",
      humanities: "Revisit argument structure and textual evidence recall.",
    },
    exampleTeachingSequence: [
      "Surface a previously practised objective after a delay.",
      "Run a brief independent recall item.",
      "Adjust next review interval based on independent accuracy.",
    ],
    expectedMeasurableOutcomes: [
      "Delayed retention accuracy matching or exceeding immediate practice",
    ],
    evidenceSummary:
      "Grounded in distributed-practice (spacing effect) memory research; unreviewed pending educator review.",
  },
  {
    key: "interleaved-practice",
    name: "Interleaving",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Mix related problem types so the learner practises choosing the right method rather than repeating one procedure mechanically.",
    appropriateUseCases: [
      "Pre-assessment revision when multiple related topics are already learned",
      "High-mastery learners preparing for mixed exam papers",
    ],
    prerequisiteKnowledge: "Basic competence in each individual topic being mixed.",
    potentialLimitations: [
      "Can confuse beginners if introduced before individual methods are stable",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Mix at most 2 closely related skills (e.g. fractions and percentages).",
      SECONDARY: "Mix objectives from the same approved assessment scope.",
      UNIVERSITY: "Mix problem types requiring discrimination of applicable theorems.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Alternate between fraction addition, percentage discounts, and ratios so method selection is practised.",
      science: "Mix reaction types or physical principles within one revision set.",
      humanities: "Alternate analysis across contrasting unseen excerpts.",
    },
    exampleTeachingSequence: [
      "Present a question without labelling which sub-method applies.",
      "Ask the learner to identify the appropriate class method first.",
      "Verify both method choice and execution.",
    ],
    expectedMeasurableOutcomes: [
      "Improved method discrimination on mixed assessment items",
    ],
    evidenceSummary:
      "Informed by interleaved-practice discrimination research in mathematics and STEM education; unreviewed pending educator review.",
  },
  {
    key: "formative-diagnostic-check",
    name: "Formative Assessment",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Use brief, low-stakes diagnostic questions to identify current understanding and pinpoint specific misconceptions before teaching.",
    appropriateUseCases: [
      "Start of a study session when mastery is only estimated",
      "Checking whether a misconception has been resolved",
    ],
    prerequisiteKnowledge: "None required; designed to diagnose entry state.",
    potentialLimitations: [
      "Single items carry measurement uncertainty and should not over-classify ability",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Keep diagnostic checks friendly, brief, and clearly non-graded.",
      SECONDARY: "Target one specific objective or common error at a time.",
      UNIVERSITY: "Use conceptual boundary questions to probe depth of understanding.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Ask one short item that surfaces sign, place-value, or method errors.",
      science: "Check conceptual understanding before algebraic manipulation.",
      humanities: "Check thesis clarity or evidence relevance.",
    },
    exampleTeachingSequence: [
      "Pose one targeted diagnostic item.",
      "Classify response correctness and misconception pattern.",
      "Route to worked example, corrective feedback, or independent practice.",
    ],
    expectedMeasurableOutcomes: [
      "Accurate identification of misconceptions and next instructional step",
    ],
    evidenceSummary:
      "Reflects formative assessment literature (Black & Wiliam); unreviewed pending educator review.",
  },
  {
    key: "targeted-corrective-feedback",
    name: "Targeted Corrective Feedback",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Address a specific error or prohibited shortcut directly, explain why it broke the rule, and guide an immediate retry.",
    appropriateUseCases: [
      "Incorrect or partially correct student answer",
      "Correct final answer produced with wrong working or a prohibited method",
    ],
    prerequisiteKnowledge: "Student has submitted an attempt to evaluate.",
    potentialLimitations: [
      "Overly verbose feedback can overwhelm working memory; must stay focused on one error",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Affirm what was right first, then gently pinpoint one concrete fix.",
      SECONDARY: "Reference the specific rubric or teacher working requirement.",
      UNIVERSITY: "Pinpoint the exact logical gap or invalid assumption.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Highlight the specific line where calculation or required method diverged.",
      science: "Flag missing units, unbalanced terms, or conceptual slips.",
      humanities: "Point out where evidence needs explicit analytical linkage.",
    },
    exampleTeachingSequence: [
      "Acknowledge accurate parts of the attempt.",
      "Explain the exact misconception or method mismatch concisely.",
      "Invite a corrected retry on the same or parallel step.",
    ],
    expectedMeasurableOutcomes: [
      "Error correction on retry and reduction of repeat misconceptions",
    ],
    evidenceSummary:
      "Informed by formative feedback research (Hattie & Timperley; Shute); unreviewed pending educator review.",
  },
  {
    key: "socratic-guided-inquiry",
    name: "Socratic Questioning",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Use focused probing questions to help learners articulate reasoning, test assumptions, and derive steps actively.",
    appropriateUseCases: [
      "Secondary and university learners with existing foundational schema",
      "Repairing subtle conceptual misunderstandings through self-explanation",
    ],
    prerequisiteKnowledge: "Foundational familiarity with the topic; not ideal for complete novices.",
    potentialLimitations: [
      "Can frustrate novices or younger learners if used without sufficient scaffolding",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Use sparingly and pair with concrete choices rather than open-ended probing.",
      SECONDARY: "Use focused 'why' and 'what happens next' prompts grounded in class methods.",
      UNIVERSITY: "Probe proof validity, edge cases, and counterexamples.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Ask why a step preserves equivalence or which rule applies next.",
      science: "Ask what physical principle predicts the observed relationship.",
      humanities: "Ask how a specific textual choice supports the broader claim.",
    },
    exampleTeachingSequence: [
      "Anchor to the learner's statement or problem.",
      "Ask one targeted guiding question.",
      "Build on the learner's reply toward the curriculum objective.",
    ],
    expectedMeasurableOutcomes: [
      "Improved self-explanation accuracy and conceptual transfer",
    ],
    evidenceSummary:
      "Draws on dialogic pedagogy and self-explanation research; unreviewed pending educator review.",
  },
  {
    key: "dual-coding-visual-verbal",
    name: "Dual Coding",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Pair concise verbal explanations with structured spatial layouts (tables, bar models, grids, step columns) to support comprehension.",
    appropriateUseCases: [
      "Fractions, place value, ratios, coordinates, and multi-step science processes",
      "Learners who request structured visual layout preferences",
    ],
    prerequisiteKnowledge: "Ability to read simple structured text layouts or tables.",
    potentialLimitations: [
      "Decorative clutter harms learning; visual structure must map directly to the concept",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "Use simple text bar models, number lines, and labelled grids.",
      SECONDARY: "Use structured comparison tables and aligned equation columns.",
      UNIVERSITY: "Use structured matrices, state diagrams, and proof outlines.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Pair verbal steps with aligned place-value or area-model tables.",
      science: "Pair written mechanisms with structured input/output tables.",
      humanities: "Pair essay plans with structured Claim / Evidence / Impact columns.",
    },
    exampleTeachingSequence: [
      "Present a clean structured representation alongside brief text.",
      "Connect each verbal rule to its position in the layout.",
      "Ask the learner to fill in one missing cell or step.",
    ],
    expectedMeasurableOutcomes: [
      "Clearer structural organisation in student working",
    ],
    evidenceSummary:
      "Draws on dual-coding cognitive theory (Paivio) as an instructional design principle (NOT a fixed learning-style label); unreviewed pending educator review.",
  },
  {
    key: "metacognitive-reflection",
    name: "Metacognitive Reflection",
    version: "1.0.0-phase3a",
    reviewStatus: "UNREVIEWED_PENDING_EDUCATOR_REVIEW",
    educationalPurpose:
      "Prompt brief reflection on what strategy worked, where errors happened, and what to check next time.",
    appropriateUseCases: [
      "End of a study session or after correcting a recurring misconception",
    ],
    prerequisiteKnowledge: "Completion of at least one practice exchange.",
    potentialLimitations: [
      "Must remain brief and actionable; excessive reflection distracts from core practice",
    ],
    ageAndDevelopmentalConsiderations: {
      PRIMARY: "One simple check-in question (e.g. 'What step helped most today?').",
      SECONDARY: "Prompt identification of one check to use in the upcoming assessment.",
      UNIVERSITY: "Prompt evaluation of proof/method selection and error-checking habits.",
    },
    subjectSpecificAdaptations: {
      mathematics: "Reflect on the verification step (e.g. checking division by multiplication).",
      science: "Reflect on unit checks and reasonableness of magnitude.",
      humanities: "Reflect on whether evidence directly answered the prompt.",
    },
    exampleTeachingSequence: [
      "Summarise what was practised independently vs with hints.",
      "Ask one brief reflection question.",
      "Translate into a concrete next-session focus.",
    ],
    expectedMeasurableOutcomes: [
      "Improved self-monitoring and voluntary error-checking behaviour",
    ],
    evidenceSummary:
      "Informed by metacognition and self-regulated learning research; unreviewed pending educator review.",
  },
]);

export function getPedagogyStrategyByKey(
  key: string
): PedagogyStrategySpec | undefined {
  return PEDAGOGY_LIBRARY.find((s) => s.key === key);
}
