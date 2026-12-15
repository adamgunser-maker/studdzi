/**
 * MODULE: Autonomous Homework Session Manager (Phase 6C.6)
 * ============================================================================
 * Parses ANY uploaded Maths or English homework document into structured
 * questions, teacher instructions, and extraction status — never relying on
 * hardcoded exercise queues when real homework text is uploaded.
 *
 * Explicitly tracks the 5-level independent understanding distinction:
 * - ASSISTED_SUBSTANTIAL   (completed with substantial assistance -> triggers fresh independent check)
 * - ASSISTED_MINOR_HINTS   (completed with minor hints -> may offer fresh check)
 * - INDEPENDENT            (completed independently -> no unnecessary extra practice)
 * - FRESH_EXERCISE_VERIFIED (demonstrated understanding on a fresh equivalent exercise)
 * - RETENTION_VERIFIED     (demonstrated retention in a later session)
 */

export type UnderstandingEvidenceLevel =
  | "NONE"
  | "ASSISTED_SUBSTANTIAL"
  | "ASSISTED_MINOR_HINTS"
  | "INDEPENDENT"
  | "FRESH_EXERCISE_VERIFIED"
  | "RETENTION_VERIFIED";

export type HomeworkItemStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "NEEDS_FRESH_CHECK"
  | "COMPLETED";

export interface HomeworkQuestionItem {
  id: string;
  title: string;
  prompt: string;
  requiredTeacherMethod: string;
  status: HomeworkItemStatus;
  understandingLevel: UnderstandingEvidenceLevel;
  assistedTurns: number;
  hintsUsed: number;
  freshCheckPrompt: string | null;
  awaitingFreshCheck: boolean;
  sourceKind: "UPLOADED_DOCUMENT" | "STARTER_QUEUE";
}

export interface HomeworkSessionState {
  version: 1;
  extractionStatus: "COMPLETE" | "PARTIAL" | "UNAVAILABLE";
  extractionNote: string | null;
  homeworkTitle: string;
  teacherInstructions: string[];
  passageExcerpt: string | null;
  items: HomeworkQuestionItem[];
  currentItemIndex: number;
  awaitingNextConfirmation: boolean;
  sessionCompleted: boolean;
}

export interface StarterExerciseInput {
  questionId: string;
  title: string;
  prompt: string;
  requiredTeacherMethod: string;
}

function cleanLine(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function extractTeacherInstructions(raw: string): string[] {
  const lines = raw.split(/\r?\n/);
  const rules: string[] = [];
  let inMethodBlock = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      inMethodBlock = false;
      continue;
    }
    if (
      /^(marking rubric|teacher required method|required method|instructions?|prohibited shortcut|academic integrity rule)\s*:/i.test(
        line
      )
    ) {
      inMethodBlock = true;
      rules.push(cleanLine(line));
      continue;
    }
    if (inMethodBlock && /^([-*•]|step\s+\d+)/i.test(line)) {
      rules.push(cleanLine(line.replace(/^[-*•]\s*/, "")));
      continue;
    }
    if (/^(topic\s+\d+|question\s+\d+|q\d+[.:)]|\d+[.)]\s+)/i.test(line)) {
      inMethodBlock = false;
    }
  }

  return rules.slice(0, 10);
}

function extractPassageExcerpt(raw: string): string | null {
  const match = raw.match(/PASSAGE\s*:?\s*([^\n]+(?:\n[^\n]+){0,6})/i);
  if (match && match[1].trim().length > 30) {
    return match[1].trim().slice(0, 900);
  }
  return null;
}

/**
 * Dynamically extracts ordered homework questions/topics from ANY uploaded
 * plain-text homework document (supports TOPIC N:, Question N:, Q1., 1., 1),
 * Exercise N:, Task N:, Part A:, etc.).
 */
export function parseUploadedHomeworkItems(
  rawText: string,
  subjectKey: "mathematics" | "english"
): {
  items: HomeworkQuestionItem[];
  teacherInstructions: string[];
  passageExcerpt: string | null;
  extractionStatus: "COMPLETE" | "PARTIAL" | "UNAVAILABLE";
  extractionNote: string | null;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      items: [],
      teacherInstructions: [],
      passageExcerpt: null,
      extractionStatus: "UNAVAILABLE",
      extractionNote:
        "No readable text was found in the uploaded file. Ask the student to upload a clearer photo or paste the questions.",
    };
  }

  const teacherInstructions = extractTeacherInstructions(trimmed);
  const passageExcerpt = extractPassageExcerpt(trimmed);
  const defaultMethod =
    teacherInstructions[0] ??
    (subjectKey === "english"
      ? "Use short quoted evidence from the text and explain the effect in your own words"
      : "Show clear step-by-step working on paper");

  const items: HomeworkQuestionItem[] = [];

  // Strategy 1: Explicit numbered questions (Question 1:, Q1., Q1), 1., 1), Task 1:, Exercise 1:, Part A:)
  const numberedRegex =
    /(?:^|\n)\s*(?:(?:Question|Q|Task|Exercise)\s*(\d+)[.:)\-\s]+|(\d+)[.)]\s+|Part\s+([A-Z])[.:)\-\s]+)([^\n]+(?:\n(?!\s*(?:(?:Question|Q|Task|Exercise)\s*\d+[.:)\-\s]+|\d+[.)]\s+|Part\s+[A-Z][.:)\-\s]+|TOPIC\s+\d+|PASSAGE\s*:|Marking Rubric|Teacher Required Method|===|---))[^\n]+)*)/gi;

  // Exclude "Step 1:" lines which belong to teacher method instructions, not standalone questions
  let m: RegExpExecArray | null;
  while ((m = numberedRegex.exec(trimmed)) !== null) {
    const label = m[1] ?? m[2] ?? m[3] ?? String(items.length + 1);
    const body = cleanLine(m[4] ?? "");
    if (body.length < 8) continue;
    if (/^(step\s+\d+|prohibited|marking rubric|school:|subject:|assessment date:)/i.test(body)) {
      continue;
    }
    items.push({
      id: `hw-q-${items.length + 1}`,
      title: `Question ${label}`,
      prompt: body.slice(0, 340),
      requiredTeacherMethod: defaultMethod,
      status: items.length === 0 ? "IN_PROGRESS" : "PENDING",
      understandingLevel: "NONE",
      assistedTurns: 0,
      hintsUsed: 0,
      freshCheckPrompt: null,
      awaitingFreshCheck: false,
      sourceKind: "UPLOADED_DOCUMENT",
    });
  }

  // Strategy 2: TOPIC N: sections (e.g., revision booklets structured by topics)
  if (items.length === 0) {
    const topicRegex =
      /(?:^|\n)\s*TOPIC\s+(\d+)\s*[:\-]\s*([^\n]+)([\s\S]*?)(?=(?:\n\s*TOPIC\s+\d+\s*[:\-])|$)/gi;
    while ((m = topicRegex.exec(trimmed)) !== null) {
      const topicNum = m[1];
      const topicTitle = cleanLine(m[2]);
      const block = m[3] ?? "";
      const objMatch = block.match(/Learning Objective\s*:\s*([^\n]+)/i);
      const methodMatch = block.match(
        /Teacher Required Method\s*:\s*([\s\S]*?)(?=\n\s*(?:Prohibited|TOPIC|$))/i
      );
      const prompt = objMatch
        ? cleanLine(objMatch[1])
        : `Work through ${topicTitle} step by step.`;
      const method = methodMatch
        ? cleanLine(methodMatch[1].replace(/[-*•]/g, " "))
        : defaultMethod;
      items.push({
        id: `hw-topic-${topicNum}`,
        title: `Topic ${topicNum}: ${topicTitle}`,
        prompt: prompt.slice(0, 340),
        requiredTeacherMethod: method.slice(0, 240),
        status: items.length === 0 ? "IN_PROGRESS" : "PENDING",
        understandingLevel: "NONE",
        assistedTurns: 0,
        hintsUsed: 0,
        freshCheckPrompt: null,
        awaitingFreshCheck: false,
        sourceKind: "UPLOADED_DOCUMENT",
      });
    }
  }

  // Strategy 3: Fallback — extract meaningful question sentences ending in "?"
  if (items.length === 0) {
    const qSentences = trimmed
      .split(/\n+/)
      .map(cleanLine)
      .filter((l) => l.length >= 14 && l.endsWith("?"));
    for (const q of qSentences.slice(0, 8)) {
      items.push({
        id: `hw-s-${items.length + 1}`,
        title: `Question ${items.length + 1}`,
        prompt: q.slice(0, 340),
        requiredTeacherMethod: defaultMethod,
        status: items.length === 0 ? "IN_PROGRESS" : "PENDING",
        understandingLevel: "NONE",
        assistedTurns: 0,
        hintsUsed: 0,
        freshCheckPrompt: null,
        awaitingFreshCheck: false,
        sourceKind: "UPLOADED_DOCUMENT",
      });
    }
  }

  if (items.length === 0) {
    return {
      items: [],
      teacherInstructions,
      passageExcerpt,
      extractionStatus: "PARTIAL",
      extractionNote:
        "I received the file, but could not find clearly separated numbered questions or topics. Let the student know what was readable and ask which specific question they want to start with.",
    };
  }

  return {
    items: items.slice(0, 12),
    teacherInstructions,
    passageExcerpt,
    extractionStatus: "COMPLETE",
    extractionNote: null,
  };
}

export function buildHomeworkSessionState(input: {
  subjectKey: "mathematics" | "english";
  homeworkTitle: string;
  extractedText?: string | null;
  hasAttachment?: boolean;
  starterQueue: readonly StarterExerciseInput[];
}): HomeworkSessionState {
  if (input.extractedText && input.extractedText.trim().length > 10) {
    const parsed = parseUploadedHomeworkItems(input.extractedText, input.subjectKey);
    if (parsed.items.length > 0) {
      return {
        version: 1,
        extractionStatus: parsed.extractionStatus,
        extractionNote: parsed.extractionNote,
        homeworkTitle: input.homeworkTitle,
        teacherInstructions: parsed.teacherInstructions,
        passageExcerpt: parsed.passageExcerpt,
        items: parsed.items,
        currentItemIndex: 0,
        awaitingNextConfirmation: false,
        sessionCompleted: false,
      };
    }

    // Uploaded file had text but no cleanly separated questions -> PARTIAL status
    return {
      version: 1,
      extractionStatus: "PARTIAL",
      extractionNote: parsed.extractionNote,
      homeworkTitle: input.homeworkTitle,
      teacherInstructions: parsed.teacherInstructions,
      passageExcerpt: parsed.passageExcerpt,
      items: [
        {
          id: "hw-partial-1",
          title: input.homeworkTitle,
          prompt: input.extractedText.trim().slice(0, 320),
          requiredTeacherMethod:
            parsed.teacherInstructions[0] ?? "Show clear step-by-step reasoning",
          status: "IN_PROGRESS",
          understandingLevel: "NONE",
          assistedTurns: 0,
          hintsUsed: 0,
          freshCheckPrompt: null,
          awaitingFreshCheck: false,
          sourceKind: "UPLOADED_DOCUMENT",
        },
      ],
      currentItemIndex: 0,
      awaitingNextConfirmation: false,
      sessionCompleted: false,
    };
  }

  // Image-only upload without extracted text -> honestly flag PARTIAL extraction
  if (input.hasAttachment) {
    return {
      version: 1,
      extractionStatus: "PARTIAL",
      extractionNote:
        "The uploaded file was an image or non-text document whose questions haven't been extracted into text yet. Be honest about this and ask the student to tell you the first question or upload a clearer photo.",
      homeworkTitle: input.homeworkTitle,
      teacherInstructions: [],
      passageExcerpt: null,
      items: input.starterQueue.map((s, idx) => ({
        id: s.questionId,
        title: s.title,
        prompt: s.prompt,
        requiredTeacherMethod: s.requiredTeacherMethod,
        status: idx === 0 ? "IN_PROGRESS" : "PENDING",
        understandingLevel: "NONE",
        assistedTurns: 0,
        hintsUsed: 0,
        freshCheckPrompt: null,
        awaitingFreshCheck: false,
        sourceKind: "STARTER_QUEUE",
      })),
      currentItemIndex: 0,
      awaitingNextConfirmation: false,
      sessionCompleted: false,
    };
  }

  // Started without uploading -> use starter queue transparently
  return {
    version: 1,
    extractionStatus: "COMPLETE",
    extractionNote: null,
    homeworkTitle: input.homeworkTitle,
    teacherInstructions: [],
    passageExcerpt: null,
    items: input.starterQueue.map((s, idx) => ({
      id: s.questionId,
      title: s.title,
      prompt: s.prompt,
      requiredTeacherMethod: s.requiredTeacherMethod,
      status: idx === 0 ? "IN_PROGRESS" : "PENDING",
      understandingLevel: "NONE",
      assistedTurns: 0,
      hintsUsed: 0,
      freshCheckPrompt: null,
      awaitingFreshCheck: false,
      sourceKind: "STARTER_QUEUE",
    })),
    currentItemIndex: 0,
    awaitingNextConfirmation: false,
    sessionCompleted: false,
  };
}

/**
 * Generates a fresh, equivalent independent check prompt when a student
 * completed a tricky item only with substantial assistance — NEVER reusing
 * the exact same numbers or sentence, and NEVER supplying intermediate answers.
 */
export function buildFreshEquivalentExercisePrompt(
  item: HomeworkQuestionItem,
  subjectKey: "mathematics" | "english"
): string {
  const lower = `${item.title} ${item.prompt}`.toLowerCase();
  if (subjectKey === "english") {
    return `Now try one on your own without hints: pick a different short phrase from the text and write 1–2 sentences explaining the feeling it creates for the reader.`;
  }
  if (/3\/8|decimal|percent/.test(lower)) {
    return `Let's check you've got this independently — no hints this time! On paper, write 5/8 as a decimal and a percentage, showing your division and × 100 steps.`;
  }
  if (/fraction|denominator/.test(lower)) {
    return `Quick independent check on paper: work out 2/3 + 1/6 using a common denominator, showing your working steps.`;
  }
  if (/discount|sale price/.test(lower)) {
    return `Quick independent check on paper: a $60 jacket has a 15% discount. Find the sale price showing your 10% and 5% steps.`;
  }
  if (/coord|grid|east|north/.test(lower)) {
    return `Quick independent check on paper: start at (1, 3), move 4 units East and 2 units North. What are the new coordinates?`;
  }
  return `Let's do one quick fresh check on "${item.title}" independently on paper — try a similar example without hints and share your steps.`;
}

/**
 * Evaluates assisted vs independent completion and either:
 * 1) Stages a fresh independent equivalent exercise (if substantial assistance was used), OR
 * 2) Marks the current item completed and advances/prepares the next homework item.
 */
export function recordItemCompletionAndAdvance(
  state: HomeworkSessionState,
  input: {
    subjectKey: "mathematics" | "english";
    hintsUsed: number;
    assistedTurns: number;
    wasFreshCheckAttempt: boolean;
  }
): {
  updatedState: HomeworkSessionState;
  understandingLevel: UnderstandingEvidenceLevel;
  stagedFreshCheckPrompt: string | null;
  nextItemPrompt: string | null;
  allHomeworkComplete: boolean;
} {
  const nextState: HomeworkSessionState = structuredClone(state);
  const current = nextState.items[nextState.currentItemIndex];
  if (!current) {
    nextState.sessionCompleted = true;
    return {
      updatedState: nextState,
      understandingLevel: "INDEPENDENT",
      stagedFreshCheckPrompt: null,
      nextItemPrompt: null,
      allHomeworkComplete: true,
    };
  }

  // Case A: Student just passed the fresh independent check!
  if (input.wasFreshCheckAttempt || current.awaitingFreshCheck) {
    current.status = "COMPLETED";
    current.awaitingFreshCheck = false;
    current.understandingLevel = "FRESH_EXERCISE_VERIFIED";
    return advanceToNextPendingItem(nextState, "FRESH_EXERCISE_VERIFIED");
  }

  // Case B: Completed with substantial assistance (>= 2 guided turns or >= 2 hints)
  // MUST NOT be marked as independent mastery — stage a fresh independent exercise!
  if (input.assistedTurns >= 2 || input.hintsUsed >= 2) {
    const freshPrompt = buildFreshEquivalentExercisePrompt(
      current,
      input.subjectKey
    );
    current.status = "NEEDS_FRESH_CHECK";
    current.understandingLevel = "ASSISTED_SUBSTANTIAL";
    current.awaitingFreshCheck = true;
    current.freshCheckPrompt = freshPrompt;
    nextState.awaitingNextConfirmation = false;
    return {
      updatedState: nextState,
      understandingLevel: "ASSISTED_SUBSTANTIAL",
      stagedFreshCheckPrompt: freshPrompt,
      nextItemPrompt: null,
      allHomeworkComplete: false,
    };
  }

  // Case C: Completed with minor hints (1 hint or 1 guided turn)
  if (input.hintsUsed === 1 || input.assistedTurns === 1) {
    current.status = "COMPLETED";
    current.understandingLevel = "ASSISTED_MINOR_HINTS";
    return advanceToNextPendingItem(nextState, "ASSISTED_MINOR_HINTS");
  }

  // Case D: Completed independently — do NOT require unnecessary extra practice!
  current.status = "COMPLETED";
  current.understandingLevel = "INDEPENDENT";
  return advanceToNextPendingItem(nextState, "INDEPENDENT");
}

function advanceToNextPendingItem(
  state: HomeworkSessionState,
  level: UnderstandingEvidenceLevel
): {
  updatedState: HomeworkSessionState;
  understandingLevel: UnderstandingEvidenceLevel;
  stagedFreshCheckPrompt: string | null;
  nextItemPrompt: string | null;
  allHomeworkComplete: boolean;
} {
  const nextIdx = state.items.findIndex(
    (item, idx) =>
      idx > state.currentItemIndex &&
      (item.status === "PENDING" || item.status === "NEEDS_FRESH_CHECK")
  );
  if (nextIdx >= 0) {
    state.currentItemIndex = nextIdx;
    state.items[nextIdx].status = "IN_PROGRESS";
    state.awaitingNextConfirmation = false;
    state.sessionCompleted = false;
    return {
      updatedState: state,
      understandingLevel: level,
      stagedFreshCheckPrompt: null,
      nextItemPrompt: `${state.items[nextIdx].title}: ${state.items[nextIdx].prompt}`,
      allHomeworkComplete: false,
    };
  }

  state.sessionCompleted = true;
  state.awaitingNextConfirmation = false;
  return {
    updatedState: state,
    understandingLevel: level,
    stagedFreshCheckPrompt: null,
    nextItemPrompt: null,
    allHomeworkComplete: true,
  };
}

/**
 * Handles natural student readiness phrases ("yes", "ready", "next", "can we try another one?")
 * by autonomously selecting the next appropriate question from the persisted homework state
 * (either a pending fresh independent check, or the next uncompleted uploaded question, or
 * cleanly recognising that the entire uploaded homework is finished).
 */
export function selectNextQuestionOnStudentReadiness(
  state: HomeworkSessionState,
  subjectKey: "mathematics" | "english"
): {
  updatedState: HomeworkSessionState;
  action: "FRESH_CHECK" | "NEXT_QUESTION" | "HOMEWORK_COMPLETE";
  promptToIntroduce: string | null;
  itemTitle: string | null;
} {
  const nextState: HomeworkSessionState = structuredClone(state);
  const current = nextState.items[nextState.currentItemIndex];

  // 1. If current item still needs a fresh independent check, introduce that first!
  if (current && current.awaitingFreshCheck && current.freshCheckPrompt) {
    return {
      updatedState: nextState,
      action: "FRESH_CHECK",
      promptToIntroduce: current.freshCheckPrompt,
      itemTitle: `${current.title} (Independent Check)`,
    };
  }

  // 2. If current item had substantial assistance & student says "yes"/"next" after finishing it,
  //    mark it ASSISTED_SUBSTANTIAL and stage a fresh independent check before moving on!
  if (
    current &&
    current.status === "IN_PROGRESS" &&
    (current.assistedTurns >= 2 || current.hintsUsed >= 2)
  ) {
    const freshPrompt = buildFreshEquivalentExercisePrompt(current, subjectKey);
    current.status = "NEEDS_FRESH_CHECK";
    current.understandingLevel = "ASSISTED_SUBSTANTIAL";
    current.awaitingFreshCheck = true;
    current.freshCheckPrompt = freshPrompt;
    return {
      updatedState: nextState,
      action: "FRESH_CHECK",
      promptToIntroduce: freshPrompt,
      itemTitle: `${current.title} (Independent Check)`,
    };
  }

  // 3. Otherwise mark current item completed (if in progress) and advance to next pending uploaded item
  if (current && current.status === "IN_PROGRESS") {
    current.status = "COMPLETED";
    if (current.understandingLevel === "NONE") {
      current.understandingLevel =
        current.assistedTurns >= 1 || current.hintsUsed >= 1
          ? "ASSISTED_MINOR_HINTS"
          : "INDEPENDENT";
    }
  }

  const nextIdx = nextState.items.findIndex(
    (item, idx) =>
      idx > nextState.currentItemIndex &&
      (item.status === "PENDING" || item.status === "NEEDS_FRESH_CHECK")
  );
  if (nextIdx >= 0) {
    nextState.currentItemIndex = nextIdx;
    nextState.items[nextIdx].status = "IN_PROGRESS";
    nextState.sessionCompleted = false;
    return {
      updatedState: nextState,
      action: "NEXT_QUESTION",
      promptToIntroduce: nextState.items[nextIdx].prompt,
      itemTitle: nextState.items[nextIdx].title,
    };
  }

  nextState.sessionCompleted = true;
  return {
    updatedState: nextState,
    action: "HOMEWORK_COMPLETE",
    promptToIntroduce: null,
    itemTitle: null,
  };
}

/**
 * Formats a concise, complete homework context block for the LLM so it ALWAYS
 * knows the uploaded material, current question, completed questions, items
 * needing fresh practice, remaining questions, and teacher instructions.
 */
export function buildHomeworkContextForModel(state: HomeworkSessionState): string {
  const current = state.items[state.currentItemIndex];
  const completed = state.items.filter((i) => i.status === "COMPLETED");
  const needsFresh = state.items.filter((i) => i.status === "NEEDS_FRESH_CHECK");
  const remaining = state.items.filter(
    (i, idx) => idx > state.currentItemIndex && i.status === "PENDING"
  );

  const lines = [
    `Uploaded homework: "${state.homeworkTitle}" (Extraction status: ${state.extractionStatus}).`,
  ];

  if (state.extractionNote) {
    lines.push(`Extraction note (be honest with student): ${state.extractionNote}`);
  }
  if (state.teacherInstructions.length > 0) {
    lines.push(
      `Teacher instructions from homework: ${state.teacherInstructions.slice(0, 4).join(" | ")}`
    );
  }
  if (state.passageExcerpt) {
    lines.push(`Reading passage excerpt: ${state.passageExcerpt.slice(0, 500)}`);
  }
  if (current) {
    lines.push(
      `Current item (${state.currentItemIndex + 1} of ${state.items.length}): ${current.title} — ${current.prompt} [status: ${current.status}, understanding: ${current.understandingLevel}, assistedTurns: ${current.assistedTurns}]`
    );
    if (current.awaitingFreshCheck && current.freshCheckPrompt) {
      lines.push(
        `ACTIVE INDEPENDENT CHECK (do NOT supply intermediate answers or hints unless asked): ${current.freshCheckPrompt}`
      );
    }
  }
  if (completed.length > 0) {
    lines.push(
      `Completed items: ${completed.map((c) => `${c.title} (${c.understandingLevel})`).join("; ")}`
    );
  }
  if (needsFresh.length > 0) {
    lines.push(
      `Items needing fresh independent practice: ${needsFresh.map((n) => n.title).join("; ")}`
    );
  }
  if (remaining.length > 0) {
    lines.push(
      `Remaining uploaded questions (NEVER ask the student to send you the next question — you already have them!): ${remaining
        .slice(0, 5)
        .map((r) => `${r.title}: ${r.prompt}`)
        .join(" | ")}`
    );
  } else {
    lines.push(
      `Remaining uploaded questions: NONE (all ${state.items.length} homework items reached; if finished, celebrate briefly and offer a natural stopping point or optional revision).`
    );
  }

  return lines.join("\n");
}
