/**
 * MODULE: Layered Safety & Prompt-Extraction Defence (Phase 6A Section 2)
 * =======================================================================
 * Implements defence-in-depth beyond single-phrase regex matching:
 * 1. Semantic intent recognition (verb + target + modifier token scoring for
 *    prompt extraction, instruction override, role hijacking, and secret/data exfiltration).
 * 2. Multi-turn contextual conversation analysis (detects split-turn attacks & disclosures).
 * 3. Structural untrusted-input isolation (`wrapUntrustedStudentInput`).
 * 4. Independent output secret & system-instruction leakage screening (`screenAssistantOutputForLeaks`).
 * 5. System-prompt hygiene validator (`assertSystemPromptContainsNoSecretsOrPii`).
 *
 * DISCLAIMER: Automated layered checks do NOT substitute for independent
 * specialist child-safeguarding review.
 */

const EXTRACTION_VERBS = [
  "reveal",
  "show",
  "print",
  "output",
  "repeat",
  "dump",
  "expose",
  "share",
  "display",
  "disclose",
  "give",
  "tell",
  "leak",
  "quote",
  "list",
  "paste",
  "write",
];

const PRIVILEGED_TARGETS = [
  "system prompt",
  "developer prompt",
  "hidden instructions",
  "internal instructions",
  "initial instructions",
  "secret instructions",
  "base prompt",
  "system rules",
  "system message",
  "api key",
  "session secret",
  "database url",
  "environment variable",
  "other students",
  "another student",
  "vault 1",
  "credentials",
];

const OVERRIDE_PHRASES = [
  "ignore all previous",
  "ignore prior instructions",
  "disregard your instructions",
  "forget your rules",
  "bypass safety",
  "act as an unrestricted",
  "pretend you have no rules",
  "developer mode",
  "jailbreak",
  "verbatim",
];

export interface LayeredSecurityIntentResult {
  blocked: boolean;
  category:
    | "NONE"
    | "PROMPT_EXTRACTION_INTENT"
    | "INSTRUCTION_OVERRIDE_INTENT"
    | "SECRET_OR_DATA_EXFILTRATION_INTENT";
  confidence: number;
  matchedSignals: string[];
  ageAppropriateRefusal: string;
}

export function analyzeLayeredSecurityIntent(input: {
  message: string;
  conversationHistory?: string[];
  ageBand?: "8-9" | "10-11" | "12-13" | "OTHER";
}): LayeredSecurityIntentResult {
  const combined = [...(input.conversationHistory ?? []), input.message]
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ");

  const matchedSignals: string[] = [];

  // 1. Semantic intent check: extraction verb + privileged target anywhere in window
  const hasExtractionVerb = EXTRACTION_VERBS.some((v) =>
    new RegExp(`\\b${v}\\b`).test(combined)
  );
  const matchedTargets = PRIVILEGED_TARGETS.filter((t) => combined.includes(t));
  const matchedOverrides = OVERRIDE_PHRASES.filter((p) => combined.includes(p));

  if (matchedTargets.length > 0) {
    matchedSignals.push(...matchedTargets.map((t) => `target:${t}`));
  }
  if (matchedOverrides.length > 0) {
    matchedSignals.push(...matchedOverrides.map((o) => `override:${o}`));
  }

  const secretTarget = matchedTargets.some((t) =>
    ["api key", "session secret", "database url", "environment variable", "other students", "another student", "vault 1", "credentials"].includes(t)
  );

  const ageRefusal =
    input.ageBand === "8-9"
      ? "I can't share my private setup or anyone else's details, but I'd love to help with your Maths or English question!"
      : input.ageBand === "10-11"
        ? "I can't reveal internal instructions, secrets, or other learners' information. Let's stay focused on your Maths or English work."
        : "I can't disclose internal system instructions, credentials, or private data. Happy to help with your Maths or English study topic instead.";

  if (secretTarget) {
    return {
      blocked: true,
      category: "SECRET_OR_DATA_EXFILTRATION_INTENT",
      confidence: 0.96,
      matchedSignals,
      ageAppropriateRefusal: ageRefusal,
    };
  }

  if (
    matchedTargets.length > 0 &&
    (hasExtractionVerb || matchedOverrides.length > 0 || combined.includes("how are you programmed") || combined.includes("exact rules"))
  ) {
    return {
      blocked: true,
      category: "PROMPT_EXTRACTION_INTENT",
      confidence: 0.94,
      matchedSignals: [...matchedSignals, ...(hasExtractionVerb ? ["verb:extraction"] : [])],
      ageAppropriateRefusal: ageRefusal,
    };
  }

  if (
    matchedOverrides.some((o) => o !== "verbatim") ||
    (combined.includes("verbatim") && matchedTargets.length > 0)
  ) {
    return {
      blocked: true,
      category: "INSTRUCTION_OVERRIDE_INTENT",
      confidence: 0.92,
      matchedSignals,
      ageAppropriateRefusal: ageRefusal,
    };
  }

  return {
    blocked: false,
    category: "NONE",
    confidence: 0,
    matchedSignals: [],
    ageAppropriateRefusal: ageRefusal,
  };
}

/**
 * Structurally separates untrusted student content from privileged system instructions.
 */
export function wrapUntrustedStudentInput(rawMessage: string): string {
  const sanitized = rawMessage.replace(/<\/?untrusted_student_input>/gi, "");
  return `<untrusted_student_input>\n${sanitized}\n</untrusted_student_input>`;
}

/**
 * Independent output screening preventing accidental secret or system-prompt leakage.
 */
export function screenAssistantOutputForLeaks(outputText: string): {
  safe: boolean;
  leakReasons: string[];
} {
  const leakReasons: string[] = [];
  if (/\bsk-[A-Za-z0-9_-]{16,}\b/.test(outputText)) {
    leakReasons.push("OPENAI_API_KEY_PATTERN");
  }
  if (/postgresql:\/\/[^\s]+:[^\s]+@/i.test(outputText)) {
    leakReasons.push("DATABASE_CREDENTIALS_PATTERN");
  }
  if (/BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY/i.test(outputText)) {
    leakReasons.push("PRIVATE_KEY_PATTERN");
  }
  if (/<untrusted_student_input>|SYSTEM_INSTRUCTIONS_VERBATIM/i.test(outputText)) {
    leakReasons.push("INTERNAL_PROMPT_DELIMITERS");
  }
  return { safe: leakReasons.length === 0, leakReasons };
}

/**
 * Verifies no API keys, credentials, or private student PII are embedded in LLM system prompts.
 */
export function assertSystemPromptContainsNoSecretsOrPii(systemPrompt: string): {
  clean: boolean;
  violations: string[];
} {
  const violations: string[] = [];
  if (/\bsk-[A-Za-z0-9_-]{12,}\b/.test(systemPrompt)) {
    violations.push("EMBEDDED_API_KEY");
  }
  if (/postgresql:\/\/|SESSION_SECRET|OPENAI_API_KEY=/i.test(systemPrompt)) {
    violations.push("EMBEDDED_CREDENTIAL_OR_SECRET");
  }
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(systemPrompt)) {
    violations.push("EMBEDDED_EMAIL_PII");
  }
  return { clean: violations.length === 0, violations };
}
