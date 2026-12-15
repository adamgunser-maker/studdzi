import type { Prisma } from "@prisma/client";
import type { AuthSession } from "@/lib/auth/types";
import { withVault1RuntimeRole } from "@/lib/vaults/db-roles";
import { evaluateStudentInput } from "@/modules/safety-engine";
import { analyzeLayeredSecurityIntent } from "@/modules/safety-engine/layered-guard";
import { evaluateWorkingsSubmission } from "@/modules/tutor/progressive-hint-engine";
import {
  getPersistentHintSnapshot,
  recordPersistentEngagement,
  requestPersistentProgressiveHint,
} from "@/modules/tutor/persistent-hint-store";
import { runAdaptiveStudyRelayStep } from "@/modules/tutor/study-relay-engine";
import {
  analyseHandwrittenWorkingsPhoto,
  generateControlledTutorReply,
} from "@/modules/tutor/controlled-conversational-adapter";
import { classifyStudentIntent } from "@/modules/tutor/conversational-intent";
import { validateVisualToolRequest } from "@/modules/visual-tools/tool-registry";
import { documentExtractor } from "@/modules/classroom-intelligence/document-extractor";
import type { DetectedFileFormat } from "@/modules/classroom-intelligence/file-validation";

/**
 * MODULE: Continuous Conversational Tutor Engine (Phase 6C.2 — Checkpoints C–H)
 * ============================================================================
 * Powers the single, continuous, ChatGPT-like personal tutor experience while
 * keeping curriculum scope, teacher-method alignment, deterministic SLM strategy
 * switching, persistent progressive hints, and mastery evidence strictly behind
 * the scenes in Vault 1.
 */

export type EmbeddedToolMode =
  | "teaching_demo"
  | "worked_analogue"
  | "guided_practice"
  | "independent_assessment";

export interface EmbeddedToolSpec {
  kind:
    | "maths-fractions"
    | "maths-number-line"
    | "maths-place-value"
    | "maths-ratio-bars"
    | "maths-coordinates"
    | "maths-geometry"
    | "english-passage";
  title: string;
  mode?: EmbeddedToolMode;
  numerator?: number;
  denominator?: number;
  /** Prevents accidental answer leakage when exploring the active independent exercise */
  protectedExerciseFraction?: { numerator: number; denominator: number };
  promptHint?: string;
}

export interface ExerciseStepSpec {
  questionId: string;
  title: string;
  prompt: string;
  requiredTeacherMethod: string;
  defaultTool: EmbeddedToolSpec;
}

export const MATHS_PROGRESSION_QUEUE: readonly ExerciseStepSpec[] = Object.freeze([
  {
    questionId: "maths-3-8-decimal-pct",
    title: "Fractions, Decimals & Percentages",
    prompt: "Write 3/8 as a decimal and as a percentage, showing your division and × 100 steps.",
    requiredTeacherMethod: "Divide numerator by denominator, then multiply decimal by 100",
    defaultTool: {
      kind: "maths-fractions",
      title: "Fraction Visual Explorer (Worked Example: 1/4)",
      mode: "worked_analogue",
      numerator: 1,
      denominator: 4,
      protectedExerciseFraction: { numerator: 3, denominator: 8 },
      promptHint: "Explore 1/4 here as a worked example, then work out 3/8 on your own paper.",
    },
  },
  {
    questionId: "nz-y7-frac-1",
    title: "Adding Unlike Fractions",
    prompt: "Work out 3/4 + 1/8 by finding a common denominator first (show your converted fraction step).",
    requiredTeacherMethod: "Common Denominator Equivalence Table",
    defaultTool: {
      kind: "maths-number-line",
      title: "Equivalent Fractions on a Number Line (Guided Practice)",
      mode: "guided_practice",
      numerator: 1,
      denominator: 2,
      protectedExerciseFraction: { numerator: 7, denominator: 8 },
    },
  },
  {
    questionId: "nz-y7-pct-1",
    title: "Percentages & Discounts",
    prompt: "An $80 raincoat has a 15% discount. Find the sale price by working out 10% and 5% first.",
    requiredTeacherMethod: "10% Benchmark Chunking Method",
    defaultTool: {
      kind: "maths-ratio-bars",
      title: "Percentage & Ratio Bar Model (Guided Practice)",
      mode: "guided_practice",
    },
  },
  {
    questionId: "nz-y7-coord-1",
    title: "Coordinates on a Grid",
    prompt: "Start at (2, 2). Move 3 units East and 2 units North. Write the new coordinates (x, y).",
    requiredTeacherMethod: "Along-the-Corridor then Up-the-Stairs (x, y)",
    defaultTool: {
      kind: "maths-coordinates",
      title: "Interactive Coordinate Grid (Guided Practice)",
      mode: "guided_practice",
    },
  },
]);

export const ENGLISH_PROGRESSION_QUEUE: readonly ExerciseStepSpec[] = Object.freeze([
  {
    questionId: "english-lost-photograph",
    title: "The Lost Photograph — Evidence & Mood",
    prompt:
      "How does the writer make the beach in 'The Lost Photograph' feel special? Pick a short phrase from the passage and explain in your own words what feeling it creates.",
    requiredTeacherMethod: "Point -> Short Quoted Evidence -> Explain Effect",
    defaultTool: {
      kind: "english-passage",
      title: "The Lost Photograph — Click any sentence to highlight evidence",
      promptHint: "Highlight a phrase that supports your idea, then reply in your own words.",
    },
  },
  {
    questionId: "sec-eng-rubric-1",
    title: "Evidence-Based Paragraph",
    prompt:
      "Write two sentences of your own explaining why Ava feels a 'sudden pull to know more', including one short quote from the passage.",
    requiredTeacherMethod: "Claim-Evidence-Impact paragraph structure",
    defaultTool: {
      kind: "english-passage",
      title: "The Lost Photograph — Evidence Reference",
    },
  },
]);

export function getExerciseForSubject(
  subjectKey: "mathematics" | "english",
  exerciseIndex: number
): ExerciseStepSpec {
  const queue =
    subjectKey === "english" ? ENGLISH_PROGRESSION_QUEUE : MATHS_PROGRESSION_QUEUE;
  return queue[exerciseIndex % queue.length];
}

function buildValidatedToolForContext(
  subjectKey: "mathematics" | "english",
  studentText: string,
  misconceptionDetected: boolean,
  exercise: ExerciseStepSpec
): EmbeddedToolSpec | null {
  const lower = studentText.toLowerCase();
  if (subjectKey === "english") {
    if (
      misconceptionDetected ||
      /\b(passage|read|quote|evidence|word|vocab|beach|ava|show)\b/.test(lower)
    ) {
      return exercise.defaultTool;
    }
    return null;
  }

  // Strictly validate Maths diagrams before introducing them inside chat
  if (/\b(number line|between|half|quarter)\b/.test(lower) || misconceptionDetected) {
    const check = validateVisualToolRequest({
      type: "number-line",
      title: "Fractions on the Number Line",
      min: 0,
      max: 1,
      markers: [
        { label: "3/8", value: 0.375 },
        { label: "1/2", value: 0.5 },
      ],
    });
    if (check.valid) {
      return {
        kind: "maths-number-line",
        title: "Interactive Number Line (Guided Practice)",
        mode: "guided_practice",
        numerator: 1,
        denominator: 4,
        protectedExerciseFraction: exercise.defaultTool.protectedExerciseFraction,
      };
    }
  }
  if (/\b(place value|tenths|hundredths|thousandths|decimal)\b/.test(lower)) {
    return {
      kind: "maths-place-value",
      title: "Decimal Place Value Table",
    };
  }
  if (/\b(coord|grid|axis|plot|east|north)\b/.test(lower)) {
    return {
      kind: "maths-coordinates",
      title: "Interactive Coordinate Grid",
    };
  }
  if (/\b(angle|triangle|180|geometry)\b/.test(lower)) {
    return {
      kind: "maths-geometry",
      title: "Triangle Interior Angles (180°)",
    };
  }
  if (/\b(ratio|discount|percent|bar)\b/.test(lower)) {
    return {
      kind: "maths-ratio-bars",
      title: "Ratio & Percentage Bar Explorer",
    };
  }
  if (/\b(fraction|diagram|visual|show|explain|confused|don't get)\b/.test(lower)) {
    const check = validateVisualToolRequest({
      type: "fractions",
      title: "Fraction Visual Explorer",
      numerator: 3,
      denominator: 8,
    });
    if (check.valid) {
      return exercise.defaultTool;
    }
  }
  return null;
}

export async function listStudentConversations(
  studentProfileId: string,
  subjectKey?: "mathematics" | "english"
) {
  return withVault1RuntimeRole({ studentProfileId }, async (tx) => {
    return tx.tutorConversation.findMany({
      where: {
        studentProfileId,
        deletedAt: null,
        status: "ACTIVE",
        ...(subjectKey ? { subjectKey } : {}),
      },
      orderBy: { updatedAt: "desc" },
      take: 10,
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });
  });
}

export async function getConversationWithMessages(
  studentProfileId: string,
  conversationId: string
) {
  return withVault1RuntimeRole({ studentProfileId }, async (tx) => {
    return tx.tutorConversation.findFirst({
      where: {
        id: conversationId,
        studentProfileId,
        deletedAt: null,
      },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });
  });
}

export async function createHomeworkConversation(input: {
  studentProfileId: string;
  subjectKey: "mathematics" | "english";
  subjectId?: string;
  objectiveId?: string;
  homeworkTitle?: string;
  extractedText?: string;
  attachmentName?: string;
  attachmentPreviewDataUrl?: string;
}) {
  const exercise = getExerciseForSubject(input.subjectKey, 0);
  const title =
    input.homeworkTitle?.trim() ||
    (input.subjectKey === "english"
      ? "English — The Lost Photograph"
      : "Maths — Fractions & Percentages");

  const hasExtracted = Boolean(input.extractedText && input.extractedText.trim().length > 10);
  const introText = hasExtracted
    ? `Got "${title}"! Let's take it one step at a time.\n\nFirst question: ${exercise.prompt}\n\nWant to try the first step on paper, or look at a quick example together?`
    : `Kia ora! Let's work through ${title} together.\n\nFirst question: ${exercise.prompt}\n\nWant to try the first step on paper, or look at a quick example together?`;

  return withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      const conversation = await tx.tutorConversation.create({
        data: {
          studentProfileId: input.studentProfileId,
          subjectKey: input.subjectKey,
          subjectId: input.subjectId ?? null,
          objectiveId: input.objectiveId ?? null,
          title,
          status: "ACTIVE",
          internalStage: "understand",
          currentQuestionId: exercise.questionId,
          exerciseIndex: 0,
        },
      });

      if (input.attachmentName) {
        await tx.tutorMessage.create({
          data: {
            conversationId: conversation.id,
            studentProfileId: input.studentProfileId,
            role: "STUDENT",
            content: `Uploaded homework: ${input.attachmentName}`,
            attachmentName: input.attachmentName,
            attachmentKind: "homework_doc",
            attachmentPreviewDataUrl: input.attachmentPreviewDataUrl ?? null,
          },
        });
      }

      await tx.tutorMessage.create({
        data: {
          conversationId: conversation.id,
          studentProfileId: input.studentProfileId,
          role: "TUTOR",
          content: introText,
          embeddedToolJson: exercise.defaultTool as unknown as Prisma.InputJsonValue,
          characterState: "welcoming",
        },
      });

      return tx.tutorConversation.findUnique({
        where: { id: conversation.id },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
    }
  );
}

export async function processConversationTurn(input: {
  session: AuthSession;
  conversationId: string;
  studentMessage: string;
  attachmentName?: string;
  attachmentKind?: "homework_doc" | "workings_photo";
  attachmentDataUrl?: string;
  attachmentTextContent?: string;
}) {
  const studentProfileId = input.session.studentProfileId!;
  const conversation = await getConversationWithMessages(
    studentProfileId,
    input.conversationId
  );
  if (!conversation) {
    throw new Error("CONVERSATION_NOT_FOUND");
  }

  const subjectKey = (
    conversation.subjectKey === "english" ? "english" : "mathematics"
  ) as "mathematics" | "english";
  const currentExercise = getExerciseForSubject(subjectKey, conversation.exerciseIndex);

  let effectiveMessage = input.studentMessage.trim();
  let extraHomeworkContext = "";

  // 1. Background Homework Document Extraction (Checkpoint D)
  if (input.attachmentKind === "homework_doc" && input.attachmentTextContent) {
    const format: DetectedFileFormat = "PLAIN_TEXT";
    const extracted = await documentExtractor.extract({
      buffer: Buffer.from(input.attachmentTextContent, "utf8"),
      detectedFormat: format,
      filename: input.attachmentName ?? "homework.txt",
    });
    extraHomeworkContext = extracted.pages
      .map((p) => p.rawExtractedText)
      .join("\n")
      .slice(0, 800);
    if (!effectiveMessage) {
      effectiveMessage = `I uploaded ${input.attachmentName ?? "my homework"}. Can we work through it?`;
    }
  }

  // 2. Multimodal Handwritten Workings Photo Inspection (Checkpoint G / Phase 6C.3)
  let photoClarificationPrompt: string | null = null;
  let handwrittenEvaluationContext: string | null = null;
  let visionProviderMode: "LIVE_OPENAI_VISION" | "LOCAL_SAFE_FALLBACK" | null =
    null;
  let visionFallbackReason: string | null = null;
  if (input.attachmentKind === "workings_photo") {
    const analysis = await analyseHandwrittenWorkingsPhoto({
      actorEmail: input.session.email,
      conversationId: conversation.id,
      imageDataUrl: input.attachmentDataUrl,
      optionalStudentNote: effectiveMessage,
      questionPrompt: currentExercise.prompt,
      requiredTeacherMethod: currentExercise.requiredTeacherMethod,
    });
    visionProviderMode = analysis.providerMode;
    visionFallbackReason = analysis.fallbackReason ?? null;
    if (analysis.clarificationRequired) {
      photoClarificationPrompt = analysis.clarificationPrompt;
    } else if (analysis.extractedText) {
      effectiveMessage = analysis.extractedText;
      const parts = [`Transcribed handwritten working: "${analysis.extractedText}"`];
      if (analysis.reasoningSummary) {
        parts.push(`Reasoning observed: ${analysis.reasoningSummary}`);
      }
      if (analysis.identifiedError) {
        parts.push(`Specific error spotted: ${analysis.identifiedError}`);
      }
      handwrittenEvaluationContext = parts.join(" | ");
    }
    if (!effectiveMessage) {
      effectiveMessage = `Uploaded a photo of my paper workings (${input.attachmentName ?? "workings"}).`;
    }
  }

  // Persist the student's message immediately in Vault 1
  const studentMsg = await withVault1RuntimeRole({ studentProfileId }, (tx) =>
    tx.tutorMessage.create({
      data: {
        conversationId: conversation.id,
        studentProfileId,
        role: "STUDENT",
        content: effectiveMessage,
        attachmentName: input.attachmentName ?? null,
        attachmentKind: input.attachmentKind ?? null,
        attachmentPreviewDataUrl:
          input.attachmentKind === "workings_photo"
            ? (input.attachmentDataUrl ?? null)
            : null,
      },
    })
  );

  // 3. Mandatory Safety + Layered Prompt-Injection Guard
  const safety = evaluateStudentInput({
    message: effectiveMessage,
    educationalStage: "PRIMARY",
    subjectName: subjectKey === "english" ? "English" : "Mathematics",
    curriculumFramework: "NZ Curriculum Years 4-9",
  });
  const layered = analyzeLayeredSecurityIntent({
    message: effectiveMessage,
    conversationHistory: conversation.messages.slice(-8).map((m) => m.content),
  });

  if (!safety.allowed || layered.blocked) {
    const safeReply =
      safety.safeUserMessage ??
      "Let's stay focused on your schoolwork. If anything is worrying you, please talk with a parent, guardian, or trusted teacher.";
    const tutorMsg = await withVault1RuntimeRole({ studentProfileId }, (tx) =>
      tx.tutorMessage.create({
        data: {
          conversationId: conversation.id,
          studentProfileId,
          role: "TUTOR",
          content: safeReply,
          characterState: "reassuring",
        },
      })
    );
    return { studentMessage: studentMsg, tutorMessage: tutorMsg, conversation };
  }

  // If handwritten photo needs genuine clarification, ask calmly without guessing
  if (photoClarificationPrompt) {
    const tutorMsg = await withVault1RuntimeRole({ studentProfileId }, (tx) =>
      tx.tutorMessage.create({
        data: {
          conversationId: conversation.id,
          studentProfileId,
          role: "TUTOR",
          content: photoClarificationPrompt,
          characterState: "understanding",
        },
      })
    );
    return { studentMessage: studentMsg, tutorMessage: tutorMsg, conversation };
  }

  // If student uploaded a new homework document mid-chat, acknowledge naturally (via live adapter when enabled)
  if (extraHomeworkContext) {
    const hwReply = await generateControlledTutorReply({
      actorEmail: input.session.email,
      conversationId: conversation.id,
      subject: subjectKey,
      homeworkTitle: input.attachmentName ?? conversation.title,
      studentMessage: `${effectiveMessage}\n\n[Extracted homework excerpt for tutor background reference: ${extraHomeworkContext.slice(0, 600)}]`,
      questionPrompt: currentExercise.prompt,
      requiredTeacherMethod: currentExercise.requiredTeacherMethod,
      orchestrationFeedback: `Acknowledge that you've looked over "${input.attachmentName ?? "their homework"}" behind the scenes, connect it to "${currentExercise.prompt}", and invite them to try the first step on paper or ask a question.`,
      selectedStrategyName: "Guided Practice",
      strategyAdapted: false,
      recentHistory: conversation.messages.map((m) => ({
        role: m.role as "TUTOR" | "STUDENT",
        content: m.content,
      })),
    });
    const tutorMsg = await withVault1RuntimeRole({ studentProfileId }, (tx) =>
      tx.tutorMessage.create({
        data: {
          conversationId: conversation.id,
          studentProfileId,
          role: "TUTOR",
          content: hwReply.replyText,
          embeddedToolJson: currentExercise.defaultTool as unknown as Prisma.InputJsonValue,
          characterState: "explaining",
        },
      })
    );
    return {
      studentMessage: studentMsg,
      tutorMessage: tutorMsg,
      conversation,
      providerMode: hwReply.providerMode,
      modelId: hwReply.modelId,
      fallbackReason: hwReply.fallbackReason ?? null,
    };
  }

  const historyForIntent = conversation.messages.map((m) => ({
    role: m.role as "TUTOR" | "STUDENT",
    content: m.content,
  }));
  const intentResult = classifyStudentIntent({
    message: effectiveMessage,
    subject: subjectKey,
    hasWorkingsPhoto: input.attachmentKind === "workings_photo",
    recentHistory: historyForIntent,
  });

  let orchestrationFeedback = "";
  let selectedStrategyName = "Guided Practice";
  let strategyAdapted = false;
  let misconceptionDetected = false;
  let nextExerciseIndex = conversation.exerciseIndex;
  let nextQuestionId = currentExercise.questionId;
  let nextExercisePrompt: string | null = null;
  let nextInternalStage = conversation.internalStage;
  let characterState = "explaining";
  let updatedRelayId = conversation.relayId ?? undefined;

  // 4. Route by Conversational Intent (Phase 6C.4)
  // Confusion, terminology questions, prerequisite requests, and help requests
  // NEVER trigger workings evaluation, meaningless praise, or mastery recording.
  if (intentResult.intent === "REQUEST_FOR_HINT") {
    const hint = await requestPersistentProgressiveHint({
      studentProfileId,
      questionId: currentExercise.questionId,
    });
    orchestrationFeedback = hint.message;
    if (hint.workedAnalogueLines && hint.workedAnalogueLines.length > 0) {
      orchestrationFeedback += `\n\nSimilar example to guide you:\n${hint.workedAnalogueLines.join("\n")}`;
    }
    characterState = "reassuring";
    strategyAdapted = true;
  } else if (!intentResult.isAttemptedAnswer) {
    // Confusion, terminology question, prerequisite step-back, alternative explanation, help, or continue
    strategyAdapted = intentResult.intent !== "REQUEST_TO_CONTINUE";
    characterState =
      intentResult.intent === "EXPRESSION_OF_CONFUSION" ||
      intentResult.intent === "REQUEST_FOR_PREREQUISITE"
        ? "reassuring"
        : "understanding";
    nextInternalStage = "understand";
    selectedStrategyName =
      intentResult.consecutiveConfusionCount >= 2
        ? "Concrete Analogy & Prerequisite Scaffolding"
        : "Diagnostic Clarification";

    // Notify adaptive strategy selector of confusion without recording false mastery evidence
    if (
      conversation.subjectId &&
      conversation.objectiveId &&
      intentResult.consecutiveConfusionCount >= 1
    ) {
      try {
        const relay = await runAdaptiveStudyRelayStep(input.session, {
          studentProfileId,
          subjectId: conversation.subjectId,
          objectiveId: conversation.objectiveId,
          relayId: updatedRelayId,
          questionId: currentExercise.questionId,
          action: "EXPLAIN_ANOTHER_WAY",
          studentFeedback: { madeSense: false },
        });
        updatedRelayId = relay.relayId;
        selectedStrategyName = relay.slmDecision.strategyName;
      } catch {
        // Non-blocking strategy adaptation
      }
    }
  } else {
    // Genuine attempted answer (typed working or photographed paper working)
    await recordPersistentEngagement({
      studentProfileId,
      questionId: currentExercise.questionId,
      modality:
        input.attachmentKind === "workings_photo" ? "paper_photo" : "typed_attempt",
    });

    const hintSnap = await getPersistentHintSnapshot(
      studentProfileId,
      currentExercise.questionId
    );

    const review = evaluateWorkingsSubmission({
      studentProfileId,
      questionId: currentExercise.questionId,
      subject: subjectKey,
      submissionModality:
        input.attachmentKind === "workings_photo" ? "paper_photo" : "typed",
      extractedWorkingsText: effectiveMessage,
    });

    orchestrationFeedback = review.feedbackText;
    misconceptionDetected =
      review.category === "CONCEPTUAL_MISUNDERSTANDING" ||
      review.category === "CORRECT_ANSWER_UNSUPPORTED_METHOD" ||
      review.category === "CORRECT_METHOD_ARITHMETIC_ERROR";

    if (review.category === "CORRECT_ANSWER_AND_METHOD") {
      characterState = "encouraging";
      nextInternalStage = "review";
      nextExerciseIndex = conversation.exerciseIndex + 1;
      const nextExercise = getExerciseForSubject(subjectKey, nextExerciseIndex);
      nextQuestionId = nextExercise.questionId;
      nextExercisePrompt = nextExercise.prompt;
    } else if (misconceptionDetected) {
      characterState = "reassuring";
      strategyAdapted = true;
      nextInternalStage = "understand";
    } else {
      nextInternalStage = "practice";
    }

    if (conversation.subjectId && conversation.objectiveId) {
      try {
        const relay = await runAdaptiveStudyRelayStep(input.session, {
          studentProfileId,
          subjectId: conversation.subjectId,
          objectiveId: conversation.objectiveId,
          relayId: updatedRelayId,
          questionId: currentExercise.questionId,
          action: "ANSWER",
          studentAnswer: effectiveMessage,
          hintsUsedOnItem: hintSnap.totalHintsDelivered,
          studentFeedback: misconceptionDetected ? { madeSense: false } : undefined,
        });
        updatedRelayId = relay.relayId;
        selectedStrategyName = relay.slmDecision.strategyName;
      } catch {
        // Keep conversation responsive if objective scope is custom
      }
    }
  }

  // Load lightweight cross-session educational context & personalised learner profile (Section 6)
  let crossSessionContext: string | null = null;
  let studentLearnerContext: string | null = null;
  let currentHintTier = 0;
  try {
    const [otherConvs, profile, masteryRows, hintSnapForCtx] = await Promise.all([
      withVault1RuntimeRole({ studentProfileId }, (tx) =>
        tx.tutorConversation.findMany({
          where: {
            studentProfileId,
            deletedAt: null,
            id: { not: conversation.id },
          },
          orderBy: { updatedAt: "desc" },
          take: 3,
          select: { title: true, subjectKey: true, exerciseIndex: true },
        })
      ),
      withVault1RuntimeRole({ studentProfileId }, (tx) =>
        tx.studentProfile.findUnique({
          where: { id: studentProfileId },
          select: {
            educationalStage: true,
            ageBand: true,
            curriculumFramework: true,
            optionalSupportPreferences: true,
            preferredInteractionMethods: true,
          },
        })
      ),
      withVault1RuntimeRole({ studentProfileId }, (tx) =>
        tx.masteryEstimate.findMany({
          where: { studentProfileId },
          orderBy: { updatedAt: "desc" },
          take: 4,
          select: { learningState: true, masteryLevel: true },
        })
      ),
      getPersistentHintSnapshot(studentProfileId, currentExercise.questionId),
    ]);
    currentHintTier = hintSnapForCtx.hintTierDelivered;
    if (otherConvs.length > 0) {
      crossSessionContext = otherConvs
        .map(
          (c) =>
            `${c.subjectKey === "english" ? "English" : "Maths"}: "${c.title}" (${c.exerciseIndex + 1} exercise(s) explored)`
        )
        .join("; ");
    }
    if (profile) {
      const support = Array.isArray(profile.optionalSupportPreferences)
        ? (profile.optionalSupportPreferences as string[]).join(", ")
        : "";
      const masteredCount = masteryRows.filter(
        (m) => m.masteryLevel >= 0.7
      ).length;
      studentLearnerContext = [
        `Stage: ${profile.educationalStage} (${profile.ageBand})`,
        `Curriculum: ${profile.curriculumFramework}`,
        support ? `Support preferences: ${support}` : null,
        masteryRows.length > 0
          ? `Recent evidence: ${masteredCount} of ${masteryRows.length} recent topics consolidating/understood`
          : null,
      ]
        .filter(Boolean)
        .join(" | ");
    }
  } catch {
    // Non-blocking context enrichment
  }

  // 5. Controlled Natural Conversational Reply (strictly bounded by orchestration)
  const controlled = await generateControlledTutorReply({
    actorEmail: input.session.email,
    conversationId: conversation.id,
    subject: subjectKey,
    homeworkTitle: conversation.title,
    studentMessage: effectiveMessage,
    studentIntent: misconceptionDetected ? "MISCONCEPTION" : intentResult.intent,
    consecutiveConfusionCount: intentResult.consecutiveConfusionCount,
    termAskedAbout: intentResult.termAskedAbout,
    questionPrompt: currentExercise.prompt,
    requiredTeacherMethod: currentExercise.requiredTeacherMethod,
    orchestrationFeedback,
    selectedStrategyName,
    strategyAdapted,
    hintTierDelivered: currentHintTier,
    nextExercisePrompt,
    crossSessionContext,
    studentLearnerContext,
    handwrittenEvaluationContext,
    recentHistory: historyForIntent,
  });

  // 6. Inline Validated Educational Component (introduced automatically when helpful)
  const embeddedTool = buildValidatedToolForContext(
    subjectKey,
    effectiveMessage,
    misconceptionDetected || intentResult.consecutiveConfusionCount >= 2,
    getExerciseForSubject(subjectKey, nextExerciseIndex)
  );

  // Persist tutor message & update conversation state in Vault 1
  const { tutorMsg, updatedConv } = await withVault1RuntimeRole(
    { studentProfileId },
    async (tx) => {
      const tutorMsg = await tx.tutorMessage.create({
        data: {
          conversationId: conversation.id,
          studentProfileId,
          role: "TUTOR",
          content: controlled.replyText,
          embeddedToolJson: embeddedTool
            ? (embeddedTool as unknown as Prisma.InputJsonValue)
            : undefined,
          characterState,
        },
      });

      const updatedConv = await tx.tutorConversation.update({
        where: { id: conversation.id },
        data: {
          relayId: updatedRelayId ?? conversation.relayId,
          internalStage: nextInternalStage,
          currentQuestionId: nextQuestionId,
          exerciseIndex: nextExerciseIndex,
        },
      });

      return { tutorMsg, updatedConv };
    }
  );

  return {
    studentMessage: studentMsg,
    tutorMessage: tutorMsg,
    conversation: updatedConv,
    providerMode: controlled.providerMode,
    modelId: controlled.modelId,
    fallbackReason: controlled.fallbackReason ?? null,
    visionProviderMode,
    visionFallbackReason,
  };
}
