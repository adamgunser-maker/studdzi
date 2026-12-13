import type { PrivateObjectStorageAdapter } from "@/lib/storage/object-storage-adapter";

/**
 * MODULE: Privacy & Data Lifecycle Controls (Phase 6A Section 9)
 * ==============================================================
 * Implements configurable retention proposals (pending legal counsel approval),
 * synthetic self-service data export, verified deletion across database +
 * object storage, honest backup-retention disclosure, and honest irreversible-
 * aggregate disclosure.
 */

export const PROPOSED_RETENTION_SCHEDULE = Object.freeze({
  status: "CONFIGURABLE_PROPOSAL_PENDING_NZ_LEGAL_APPROVAL",
  categories: [
    { category: "Student educational records (Vault 1)", proposedDays: 365, note: "Deleted immediately upon guardian deletion request" },
    { category: "Uploaded educational documents (Private Storage)", proposedDays: 180, note: "Hard-deleted from object store on request or expiry" },
    { category: "Tutoring conversation histories (Vault 1)", proposedDays: 180, note: "Never used to train external AI models" },
    { category: "Guardian account & verification records", proposedDays: 365, note: "Retained while linked student is active" },
    { category: "Consent & assent records", proposedDays: 1095, note: "Legal proof of consent history (configurable)" },
    { category: "Security & access audit events", proposedDays: 730, note: "Append-only security trail; minimised PII" },
    { category: "Minimised research signals (Vault 2)", proposedDays: 0, note: "Hard-disabled in Phase 6A (0 rows)" },
    { category: "Proprietary educational findings (Vault 3)", proposedDays: 1825, note: "Irreversible aggregate findings contain zero PII" },
    { category: "Experimental model artifacts (Vault 3)", proposedDays: 1825, note: "Synthetic-trained only; zero student PII" },
  ],
  backupRetentionLimitation:
    "Encrypted database backups roll off automatically within 35 days; deleted records cannot be individually excised from immutable point-in-time snapshots prior to expiry, and are suppressed on any disaster recovery restore.",
  irreversibleAggregateDisclosure:
    "Deleting a student account immediately purges private Vault 1 records and object-storage files, and excludes any pseudonymised records from future analyses, but cannot retroactively reverse genuinely irreversible aggregate summary statistics.",
  researchNeverConditionOfTutoring: true,
});

export interface SyntheticDataExportBundle {
  exportedAt: string;
  isSyntheticData: true;
  studentProfileId: string;
  includedCategories: string[];
  records: {
    educationalRecords: Record<string, unknown>[];
    uploadedObjectKeys: string[];
    consentHistory: Record<string, unknown>[];
  };
  limitationsDisclosure: string;
}

export async function executeSyntheticDataExport(input: {
  studentProfileId: string;
  educationalRecords: Record<string, unknown>[];
  uploadedObjectKeys: string[];
  consentHistory: Record<string, unknown>[];
}): Promise<SyntheticDataExportBundle> {
  return {
    exportedAt: new Date().toISOString(),
    isSyntheticData: true,
    studentProfileId: input.studentProfileId,
    includedCategories: [
      "student_educational_records",
      "uploaded_document_metadata",
      "consent_and_assent_history",
    ],
    records: {
      educationalRecords: input.educationalRecords,
      uploadedObjectKeys: input.uploadedObjectKeys,
      consentHistory: input.consentHistory,
    },
    limitationsDisclosure:
      `${PROPOSED_RETENTION_SCHEDULE.backupRetentionLimitation} ${PROPOSED_RETENTION_SCHEDULE.irreversibleAggregateDisclosure}`,
  };
}

export async function executeVerifiedSyntheticDeletion(input: {
  studentProfileId: string;
  objectKeys: string[];
  storage: PrivateObjectStorageAdapter;
  deleteDatabaseRecords: () => Promise<number>;
}): Promise<{
  studentProfileId: string;
  databaseRecordsDeleted: number;
  storageObjectsDeleted: number;
  allStorageObjectsVerifiedRemoved: boolean;
  backupLimitationNoted: string;
}> {
  let storageDeleted = 0;
  let allVerified = true;
  for (const key of input.objectKeys) {
    const res = await input.storage.deletePrivateObject({
      objectKey: key,
      requestingStudentProfileId: input.studentProfileId,
    });
    if (res.deleted) storageDeleted += 1;
    if (!res.verifiedRemoved) allVerified = false;
  }
  const dbCount = await input.deleteDatabaseRecords();
  return {
    studentProfileId: input.studentProfileId,
    databaseRecordsDeleted: dbCount,
    storageObjectsDeleted: storageDeleted,
    allStorageObjectsVerifiedRemoved: allVerified,
    backupLimitationNoted: PROPOSED_RETENTION_SCHEDULE.backupRetentionLimitation,
  };
}
