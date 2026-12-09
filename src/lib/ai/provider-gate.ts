/**
 * Server-enforced AI Provider Activation Gate (Phase 3A).
 *
 * Guarantees:
 * - Zero live external AI calls or billable requests during Phase 3A.
 * - Live activation requires explicit administrative approval flag AND
 *   server-side credentials AND Phase 3B+ release enablement.
 * - Application remains fully operational in deterministic mock mode with
 *   zero API credentials configured.
 */

export const PHASE3A_LIVE_AI_PERMITTED = false as const;

export interface ProviderActivationState {
  phase3aKillSwitchActive: true;
  adminApprovalConfigured: boolean;
  credentialsConfigured: boolean;
  liveProviderActive: false;
  activeProviderId: "deterministic-mock-v2";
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
  const credentialsConfigured = Boolean(
    process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 10
  );

  return {
    phase3aKillSwitchActive: true,
    adminApprovalConfigured,
    credentialsConfigured,
    liveProviderActive: false,
    activeProviderId: "deterministic-mock-v2",
    reason:
      "Phase 3A policy keeps all live external AI providers disabled; deterministic mock provider is active.",
  };
}

export function assertLiveProviderActivationAllowed(
  providerName: string
): never {
  throw new LiveProviderDisabledError(
    `Live AI provider "${providerName}" is blocked by Studdzi's server-enforced Phase 3A activation gate (requires explicit administrative approval in Phase 3B+).`
  );
}
