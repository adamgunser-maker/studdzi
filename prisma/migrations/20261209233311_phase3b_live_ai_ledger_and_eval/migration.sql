-- CreateTable
CREATE TABLE "AiEvaluationGateControl" (
    "id" TEXT NOT NULL,
    "emergencyKillSwitch" BOOLEAN NOT NULL DEFAULT false,
    "disabledReason" TEXT,
    "updatedByAccountId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiEvaluationGateControl_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiSpendingLedgerEntry" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "capability" TEXT NOT NULL,
    "fixtureId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "reservedMaxCostUsd" DOUBLE PRECISION NOT NULL,
    "actualEstimatedCostUsd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "reasoningTokens" INTEGER NOT NULL DEFAULT 0,
    "latencyMs" INTEGER NOT NULL DEFAULT 0,
    "errorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiSpendingLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiEvaluationRun" (
    "id" TEXT NOT NULL,
    "runLabel" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "evaluationDatasetVersion" TEXT NOT NULL,
    "safetyPolicyVersion" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "strategyVersion" TEXT NOT NULL,
    "isLiveRun" BOOLEAN NOT NULL DEFAULT false,
    "totalCases" INTEGER NOT NULL,
    "passedCases" INTEGER NOT NULL,
    "criticalFailures" INTEGER NOT NULL DEFAULT 0,
    "weightedScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "dimensionScoresJson" JSONB NOT NULL DEFAULT '{}',
    "caseResultsJson" JSONB NOT NULL DEFAULT '[]',
    "totalInputTokens" INTEGER NOT NULL DEFAULT 0,
    "totalOutputTokens" INTEGER NOT NULL DEFAULT 0,
    "averageLatencyMs" INTEGER NOT NULL DEFAULT 0,
    "estimatedTotalCostUsd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiEvaluationRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AiSpendingLedgerEntry_runId_idx" ON "AiSpendingLedgerEntry"("runId");

-- CreateIndex
CREATE INDEX "AiSpendingLedgerEntry_modelId_createdAt_idx" ON "AiSpendingLedgerEntry"("modelId", "createdAt");

-- CreateIndex
CREATE INDEX "AiSpendingLedgerEntry_status_idx" ON "AiSpendingLedgerEntry"("status");

-- CreateIndex
CREATE INDEX "AiEvaluationRun_modelId_createdAt_idx" ON "AiEvaluationRun"("modelId", "createdAt");

-- CreateIndex
CREATE INDEX "AiEvaluationRun_isLiveRun_createdAt_idx" ON "AiEvaluationRun"("isLiveRun", "createdAt");
