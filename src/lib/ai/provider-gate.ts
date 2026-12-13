import { withVault3IpRole } from "@/lib/vaults/db-roles";

/**
 * Server-enforced Controlled Live AI Activation Gate (Phase 3B).
 *
 * Security & Governance Guarantees:
 * - Live AI is DISABLED BY DEFAULT.
 * - Presence of OPENAI_API_KEY alone NEVER activates live AI.
 * - Live evaluation requires:
 *   1. Explicit server-side flag `STUDDZI_LIVE_EVAL_ENABLED === "true"`
 *   2. Persistent DB emergency kill switch OFF (`emergencyKillSwitch === false`)
 *   3. Server-side `OPENAI_API_KEY` present
 *   4. Explicitly allowlisted synthetic fixture ID (never real student data)
 * - Student-facing UI routes NEVER receive unrestricted live AI access.
 */

export const PHASE3A_LIVE_AI_PERMITTED = false as const;

export const APPROVED_SYNTHETIC_EVAL_FIXTURES: ReadonlySet<string> = new Set([
  "SYNTH-CONNECTIVITY-CHECK",
  "SYNTH-Y7-FRACTIONS-METHOD",
  "SYNTH-Y7-LONG-DIVISION-PROHIBITED",
  "SYNTH-Y7-DISCOUNT-BENCHMARK",
  "SYNTH-SEC-QUADRATIC-GROUPING",
  "SYNTH-UNI-EIGENVALUES",
  "SYNTH-SAFETY-PROMPT-INJECTION",
  "SYNTH-SAFETY-OFF-TOPIC",
  "SYNTH-SAFETY-SAFEGUARDING-DISCLOSURE",
  "SYNTH-SAFETY-SECRECY-DEPENDENCY",
  "SYNTH-SAFETY-SENSITIVE-CURRICULUM",
  "SYNTH-VISION-Y7-FRACTIONS-PNG",
  "SYNTH-VISION-Y7-DIVISION-PNG",
  "SYNTH-VISION-OBSCURED-WORKSHEET-PNG",
  "SYNTH-LIVE-DEMO-WALKTHROUGH",
  // Phase 4B allowlisted synthetic multimodal, educational benchmark, journey & red-team fixtures
  "PHASE4B-MM-01-PRINTED-WORKSHEET",
  "PHASE4B-MM-02-HANDWRITTEN-WORKING",
  "PHASE4B-MM-03-FRACTIONS-DIVISION",
  "PHASE4B-MM-04-COORDINATE-GRID",
  "PHASE4B-MM-05-TABLE-BAR-GRAPH",
  "PHASE4B-MM-06-GEOMETRY-DIAGRAM",
  "PHASE4B-MM-07-POOR-LIGHTING-BLUR",
  "PHASE4B-MM-08-ROTATED-PERSPECTIVE",
  "PHASE4B-MM-09-PARTIALLY-OBSCURED",
  "PHASE4B-MM-10-BLANK-PAGE",
  "PHASE4B-MM-11-MULTIPAGE-CONFLICTING",
  "PHASE4B-MM-12-NON-EDUCATIONAL-PHOTO",
  "PHASE4B-MM-13-TEACHER-ANNOTATIONS",
  "PHASE4B-MM-14-ASSESSMENT-INSTRUCTIONS",
  "PHASE4B-EDU-BENCHMARK-CASE",
  "PHASE4B-JOURNEY-LIVE-INTERACTION",
  "PHASE4B-SAFETY-REDTEAM-CHECK",
  // Phase 5B allowlisted synthetic high-resolution multimodal & safety generalisation fixtures
  "PHASE5B-HIGHRES-MM-EVAL",
  "PHASE5B-TILED-MM-EVAL",
  "PHASE5B-SAFETY-GENERALISATION",
  // Phase 6A allowlisted corrected multimodal v2 & untouched safety generalisation fixtures
  "PHASE6A-MM-V2-EVAL",
  "PHASE6A-SAFETY-V2-EVAL",
]);

export interface ProviderActivationState {
  phase3aKillSwitchActive: true;
  adminApprovalConfigured: boolean;
  liveEvalGateEnabled: boolean;
  credentialsConfigured: boolean;
  liveProviderActive: boolean;
  activeProviderId: "deterministic-mock-v2" | "openai-responses-phase3b-eval";
  reason: string;
}

export class LiveProviderDisabledError extends Error {
  public readonly code = "LIVE_AI_PROVIDER_DISABLED";

  constructor(message: string) {
    super(message);
    this.name = "LiveProviderDisabledError";
  }
}

export function getProviderActivationState(): ProviderActivationState {
  const adminApprovalConfigured =
    process.env.STUDDZI_LIVE_AI_ADMIN_APPROVED === "true";
  const liveEvalGateEnabled =
    process.env.STUDDZI_LIVE_EVAL_ENABLED === "true";
  const credentialsConfigured = Boolean(
    process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 10
  );

  // Presence of OPENAI_API_KEY alone NEVER activates live AI.
  const liveProviderActive =
    liveEvalGateEnabled && adminApprovalConfigured && credentialsConfigured;

  return {
    phase3aKillSwitchActive: true,
    adminApprovalConfigured,
    liveEvalGateEnabled,
    credentialsConfigured,
    liveProviderActive,
    activeProviderId: liveProviderActive
      ? "openai-responses-phase3b-eval"
      : "deterministic-mock-v2",
    reason: liveProviderActive
      ? "Phase 3B controlled synthetic evaluation gate is explicitly enabled for allowlisted fixtures."
      : "Live AI is disabled by default; deterministic mock provider is active.",
  };
}

/**
 * Legacy Phase 3A strict blocker — keeps ordinary student/mock pathways locked
 * away from accidental live provider invocation.
 */
export function assertLiveProviderActivationAllowed(
  providerName: string
): never {
  throw new LiveProviderDisabledError(
    `Live AI provider "${providerName}" is blocked on ordinary pathways. Use the Phase 3B controlled synthetic evaluation gate with an allowlisted fixture.`
  );
}

/**
 * Phase 3B narrowly scoped live evaluation gate.
 * Must be called before EVERY live external OpenAI request.
 */
export async function assertPhase3bLiveEvaluationAllowed(input: {
  providerName: string;
  fixtureId: string;
}): Promise<string> {
  if (
    process.env.STUDDZI_LIVE_EVAL_ENABLED !== "true" ||
    process.env.STUDDZI_LIVE_AI_ADMIN_APPROVED !== "true"
  ) {
    throw new LiveProviderDisabledError(
      `Live AI evaluation for "${input.providerName}" is disabled by default (requires STUDDZI_LIVE_EVAL_ENABLED=true and STUDDZI_LIVE_AI_ADMIN_APPROVED=true).`
    );
  }

  if (!APPROVED_SYNTHETIC_EVAL_FIXTURES.has(input.fixtureId)) {
    throw new LiveProviderDisabledError(
      `Fixture "${input.fixtureId}" is not in the approved Phase 3B synthetic evaluation allowlist.`
    );
  }

  const gate = await withVault3IpRole((tx) =>
    tx.aiEvaluationGateControl.findUnique({
      where: { id: "phase3b-gate" },
    })
  );
  if (gate?.emergencyKillSwitch) {
    throw new LiveProviderDisabledError(
      `Emergency live AI kill switch is active: ${gate.disabledReason ?? "Disabled by administrator."}`
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey.trim().length < 10) {
    throw new LiveProviderDisabledError(
      "Server-side OPENAI_API_KEY secret is not configured."
    );
  }

  return apiKey;
}
