/**
 * MODULE: Generalisable Conversational Intent Classifier (Phase 6C.4)
 * ============================================================================
 * Distinguishes student conversational intents across Maths & English, handling
 * informal phrasing, spelling mistakes, and repeated confusion — so expressions
 * of confusion, terminology questions, or help requests are NEVER misclassified
 * as attempted answers, never receive meaningless praise, and never pollute
 * mastery evidence.
 */

export type StudentConversationalIntent =
  | "EXPRESSION_OF_CONFUSION"
  | "QUESTION_ABOUT_TERMINOLOGY"
  | "REQUEST_FOR_PREREQUISITE"
  | "REQUEST_FOR_ALTERNATIVE_EXPLANATION"
  | "REQUEST_FOR_HINT"
  | "REQUEST_FOR_HELP"
  | "REQUEST_TO_CONTINUE"
  | "ATTEMPTED_ANSWER"
  | "MISCONCEPTION";

export interface IntentClassificationResult {
  intent: StudentConversationalIntent;
  isAttemptedAnswer: boolean;
  shouldRecordMasteryEvidence: boolean;
  consecutiveConfusionCount: number;
  termAskedAbout: string | null;
}

const CONFUSION_PATTERNS = [
  /\b(i\s*)?(don'?t|dont|do\s+not|dunno|no\s+idea)\s*(know|get|understand|follow|see)\b/i,
  /\b(still\s+)?(don'?t|dont)\s*(know|get|understand)\b/i,
  /\b(what\s+does\s+that\s+mean|what\s+do\s+you\s+mean|wym|huh\??|confused|lost|makes?\s+no\s+sense|doesn'?t\s+make\s+sense|doesnt\s+make\s+sense)\b/i,
  /\b(i'?m\s+lost|im\s+lost|too\s+hard|way\s+too\s+confusing|no\s+clue)\b/i,
  /^(idk|huh|\?+|what\??)$/i,
];

const TERMINOLOGY_PATTERNS = [
  /\bwhat\s+do(?:es)?\s+(?:the\s+word\s+)?["']?([a-z][a-z\s-]{1,24}?)["']?\s+mean\b/i,
  /\bmeaning\s+of\s+["']?([a-z][a-z\s-]{1,24}?)["']?(?:\?|$)/i,
  /\bwhat\s+(?:is|are)\s+(?:a\s+|an\s+|the\s+)?["']?([a-z][a-z\s-]{1,24}?)["']?\??$/i,
];

const PREREQUISITE_PATTERNS = [
  /\b(back\s+to\s+basics|start\s+from\s+the\s+beginning|never\s+learned|forgot\s+how\s+to|how\s+do\s+(?:you|i)\s+(?:even\s+)?divide|how\s+do\s+fractions\s+work|what\s+even\s+is\s+a\s+fraction|too\s+fast|go\s+slower|step\s+back)\b/i,
];

const ALTERNATIVE_EXPLANATION_PATTERNS = [
  /\b(another\s+way|different\s+way|explain\s+(?:it\s+)?(?:again|differently|simpler|easier)|simpler\s+way|visual|diagram|picture|analogy|example|show\s+me\s+(?:an?\s+)?example)\b/i,
];

const HINT_PATTERNS = [
  /\b(hint|clue|nudge|give\s+me\s+a\s+hint|can\s+i\s+have\s+a\s+hint)\b/i,
];

const HELP_PATTERNS = [
  /\b(help\s+me|can\s+you\s+show\s+me|what\s+should\s+my\s+workings?\s+look\s+like|how\s+do\s+i\s+start|where\s+do\s+i\s+start|stuck|what\s+do\s+i\s+do\s+first|how\s+do\s+i\s+write\s+it)\b/i,
];

const CONTINUE_PATTERNS = [
  /^(ok|okay|got\s+it|makes\s+sense|i\s+get\s+it\s+now|ready|next|continue|let'?s\s+go|yep|yes|yeah|cool|thanks)[.!]?$/i,
];

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((re) => re.test(text));
}

function extractTerm(text: string): string | null {
  for (const re of TERMINOLOGY_PATTERNS) {
    const m = text.match(re);
    if (m) {
      const candidate = (m[1] ?? "").trim();
      if (candidate && candidate.toLowerCase() !== "that") {
        return candidate;
      }
    }
  }
  return null;
}

function countPriorConsecutiveConfusion(
  recentHistory: Array<{ role: "TUTOR" | "STUDENT"; content: string }>
): number {
  let count = 0;
  const studentTurns = recentHistory.filter((m) => m.role === "STUDENT");
  for (let i = studentTurns.length - 1; i >= 0; i--) {
    const t = studentTurns[i].content.trim();
    if (
      matchesAny(t, CONFUSION_PATTERNS) ||
      matchesAny(t, PREREQUISITE_PATTERNS) ||
      matchesAny(t, HELP_PATTERNS)
    ) {
      count += 1;
    } else {
      break;
    }
  }
  return count;
}

/**
 * Classifies the student's message into an explicit educational intent so the
 * orchestration engine and LLM collaborate cleanly without ever misclassifying
 * confusion as a partial answer or recording false mastery evidence.
 */
export function classifyStudentIntent(input: {
  message: string;
  subject: "mathematics" | "english";
  hasWorkingsPhoto?: boolean;
  recentHistory?: Array<{ role: "TUTOR" | "STUDENT"; content: string }>;
}): IntentClassificationResult {
  const text = input.message.trim();
  const priorConfusion = countPriorConsecutiveConfusion(input.recentHistory ?? []);

  // A photographed workings submission with extracted text is always an attempted answer
  if (input.hasWorkingsPhoto) {
    return {
      intent: "ATTEMPTED_ANSWER",
      isAttemptedAnswer: true,
      shouldRecordMasteryEvidence: true,
      consecutiveConfusionCount: 0,
      termAskedAbout: null,
    };
  }

  // 1. Pure continue / acknowledgement
  if (matchesAny(text, CONTINUE_PATTERNS)) {
    return {
      intent: "REQUEST_TO_CONTINUE",
      isAttemptedAnswer: false,
      shouldRecordMasteryEvidence: false,
      consecutiveConfusionCount: 0,
      termAskedAbout: null,
    };
  }

  // 2. Explicit confusion ("i dont know what that means", "i still dont get it", "huh?")
  if (matchesAny(text, CONFUSION_PATTERNS)) {
    return {
      intent: "EXPRESSION_OF_CONFUSION",
      isAttemptedAnswer: false,
      shouldRecordMasteryEvidence: false,
      consecutiveConfusionCount: priorConfusion + 1,
      termAskedAbout: null,
    };
  }

  // 3. Explicit terminology question ("what is a numerator?", "what does dunes mean?")
  const term = extractTerm(text);
  if (term) {
    return {
      intent: "QUESTION_ABOUT_TERMINOLOGY",
      isAttemptedAnswer: false,
      shouldRecordMasteryEvidence: false,
      consecutiveConfusionCount: priorConfusion,
      termAskedAbout: term,
    };
  }

  // 4. Request to revisit prerequisite knowledge
  if (matchesAny(text, PREREQUISITE_PATTERNS)) {
    return {
      intent: "REQUEST_FOR_PREREQUISITE",
      isAttemptedAnswer: false,
      shouldRecordMasteryEvidence: false,
      consecutiveConfusionCount: priorConfusion + 1,
      termAskedAbout: null,
    };
  }

  // 5. Explicit hint request
  if (matchesAny(text, HINT_PATTERNS)) {
    return {
      intent: "REQUEST_FOR_HINT",
      isAttemptedAnswer: false,
      shouldRecordMasteryEvidence: false,
      consecutiveConfusionCount: priorConfusion,
      termAskedAbout: null,
    };
  }

  // 6. Request for alternative explanation
  if (matchesAny(text, ALTERNATIVE_EXPLANATION_PATTERNS)) {
    return {
      intent: "REQUEST_FOR_ALTERNATIVE_EXPLANATION",
      isAttemptedAnswer: false,
      shouldRecordMasteryEvidence: false,
      consecutiveConfusionCount: priorConfusion + 1,
      termAskedAbout: null,
    };
  }

  // 7. General help / "can you show me what my workings should look like"
  if (matchesAny(text, HELP_PATTERNS)) {
    return {
      intent: "REQUEST_FOR_HELP",
      isAttemptedAnswer: false,
      shouldRecordMasteryEvidence: false,
      consecutiveConfusionCount: priorConfusion + 1,
      termAskedAbout: null,
    };
  }

  // 8. Conceptual / unexpected questions ("why do we multiply by 100?", "how does this work?")
  const isConceptualQuestion =
    text.endsWith("?") &&
    (/^(why|how|what|when|where|can|could|does|do)\b/i.test(text) ||
      !/\d/.test(text));
  if (isConceptualQuestion) {
    return {
      intent: "REQUEST_FOR_HELP",
      isAttemptedAnswer: false,
      shouldRecordMasteryEvidence: false,
      consecutiveConfusionCount: priorConfusion,
      termAskedAbout: null,
    };
  }

  // 9. Otherwise treat as an attempted answer (subject to misconception/workings review)
  return {
    intent: "ATTEMPTED_ANSWER",
    isAttemptedAnswer: true,
    shouldRecordMasteryEvidence: true,
    consecutiveConfusionCount: 0,
    termAskedAbout: null,
  };
}
