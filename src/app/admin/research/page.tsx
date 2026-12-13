import Link from "next/link";
import { Role } from "@prisma/client";
import { Lock } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { AppShell, UnauthenticatedGate } from "@/components/AppShell";
import { AdminResearchWorkspace } from "@/components/AdminResearchWorkspace";
import { DEFAULT_SYNTHETIC_PROTOCOLS } from "@/modules/collective-intelligence/research-engine";
import { runSection15EducationalResearchDemo } from "@/modules/collective-intelligence/shadow-mode";
import {
  listVault3ExperimentalModels,
  syncStatisticalPrototypeToVault3Registry,
} from "@/modules/slm/model-registry";
import { runFourWayStrategyBenchmark } from "@/modules/evaluation/phase5b-strategy-benchmark";
import { runMultiSeedScientificValidation } from "@/modules/collective-intelligence/scientific-validation";

export default async function AdminResearchPage() {
  const session = await getServerSession();

  if (!session) {
    return (
      <AppShell session={null}>
        <UnauthenticatedGate screenName="Collective Learning Intelligence Workspace" />
      </AppShell>
    );
  }

  if (session.role !== Role.ADMIN) {
    return (
      <AppShell session={session}>
        <div className="max-w-xl mx-auto px-4 py-20 text-center">
          <div className="bg-white border border-[#E7E2D8] rounded-2xl p-8 space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#FBF3E4] text-[#8A5A20] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-2xl font-medium text-[#181A19]">
              Administrator Role Required
            </h1>
            <p className="text-sm text-[#575B58]">
              Server-side RBAC denied this{" "}
              <span className="font-mono">{session.role}</span> session from
              accessing the Collective Learning Intelligence workspace.
            </p>
            <Link
              href="/auth"
              className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#1E4D45] text-white text-sm font-medium hover:bg-[#163B35]"
            >
              Switch Synthetic Persona
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const demo = runSection15EducationalResearchDemo();
  await syncStatisticalPrototypeToVault3Registry();
  const models = await listVault3ExperimentalModels();
  const benchmark = runFourWayStrategyBenchmark();
  const validation = runMultiSeedScientificValidation({
    repetitions: 3,
    cohortSizes: [100, 1000],
  });

  return (
    <AppShell session={session}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#1E4D45]">
            ADMIN-Only · Vault 2 / Vault 3 Synthetic Research &amp; Model Sandbox
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#181A19] mt-1">
            Collective Learning Intelligence &amp; Model Registry
          </h1>
          <p className="text-sm text-[#575B58] mt-1">
            Scientifically validate synthetic teaching strategies, compare
            deterministic vs experimental statistical models in shadow mode, and
            audit Vault 3 governance restrictions.
          </p>
        </div>

        <AdminResearchWorkspace
          initialValid={demo.validDiscovery}
          initialConfounded={demo.confoundedRejection}
          protocolsCount={DEFAULT_SYNTHETIC_PROTOCOLS.length}
          experimentalModels={models.map((m) => ({
            modelName: m.modelName,
            modelVersion: m.modelVersion,
            architecture: m.architecture,
            datasetProvenance: m.datasetProvenance,
            artifactSha256: m.artifactSha256,
            deploymentEligibility: m.deploymentEligibility,
          }))}
          strategyBenchmark={benchmark}
          scientificValidation={validation.aggregateMetrics}
        />
      </div>
    </AppShell>
  );
}
