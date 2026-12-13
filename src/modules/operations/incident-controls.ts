import { PRODUCTION_VAULT2_INGESTION_ENABLED } from "@/modules/collective-intelligence/consent-gateway";
import { getProviderActivationState } from "@/lib/ai/provider-gate";

/**
 * MODULE: Incident Response & Operational Security Kill Switches (Phase 6A Section 11)
 * ====================================================================================
 * Centralises emergency disablement controls and operational readiness checks.
 */

export interface OperationalControlState {
  emergencyServiceDisabled: boolean;
  liveAiEnabled: boolean;
  productionResearchIngestionEnabled: boolean;
  experimentalModelActiveTutoringAllowed: false;
  requiresHumanInterventionFor: string[];
}

export function getOperationalControlState(
  env: Record<string, string | undefined> = process.env
): OperationalControlState {
  const aiState = getProviderActivationState();
  return {
    emergencyServiceDisabled: env.STUDDZI_EMERGENCY_SERVICE_DISABLED === "true",
    liveAiEnabled: aiState.liveProviderActive,
    productionResearchIngestionEnabled: PRODUCTION_VAULT2_INGESTION_ENABLED,
    experimentalModelActiveTutoringAllowed: false,
    requiresHumanInterventionFor: [
      "Suspected child safeguarding disclosure or failure",
      "Suspected cross-student data exposure or unauthorised account access",
      "Privacy breach notification under New Zealand Privacy Act 2020 (Office of the Privacy Commissioner)",
      "External AI vendor incident or unexpected API billing anomaly",
      "Credential rotation & post-incident recovery verification",
    ],
  };
}
