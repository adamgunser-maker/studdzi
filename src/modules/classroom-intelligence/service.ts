import {
  AuditOutcome,
  ConfirmedByKind,
  ProcessingStatus,
  ResourceTrustLevel,
  Role,
  ScopeStatus,
  VaultBoundary,
  type Prisma,
} from "@prisma/client";
import {
  assertCanAccessStudent,
  logAuditEvent,
} from "@/lib/auth/authorization";
import { AuthorizationError, type AuthSession } from "@/lib/auth/types";
import { privateObjectStorage } from "@/lib/storage/local-private-storage";
import { withVault1RuntimeRole } from "@/lib/vaults/db-roles";
import {
  MAX_PAGES_PER_RESOURCE,
  MAX_RESOURCES_PER_SUBJECT,
  resourceScanner,
  sanitizeSafeFilename,
  validateUntrustedFileBuffer,
} from "./file-validation";
import { documentExtractor } from "./document-extractor";
import { classroomAnalyzer } from "./teacher-method-intelligence";
import { buildDeterministicAssessmentPlan } from "./assessment-planner";
import type { ActiveScopeSnapshot } from "./curriculum-scope-engine";

function confirmedKindForSession(session: AuthSession): ConfirmedByKind {
  if (session.role === Role.GUARDIAN) return ConfirmedByKind.GUARDIAN;
  if (session.role === Role.STUDENT) return ConfirmedByKind.STUDENT;
  return ConfirmedByKind.NONE;
}

export interface IngestResourceFileInput {
  studentProfileId: string;
  subjectId: string;
  assessmentId?: string | null;
  title: string;
  resourceType: string;
  files: Array<{
    filename: string;
    declaredMimeType?: string;
    buffer: Buffer;
    syntheticImageHintText?: string;
  }>;
}

/**
 * Full Phase 2 resource ingestion pipeline:
 * 1. Server-side ownership & count limits (Vault 1 restricted role).
 * 2. Binary magic-byte validation, SHA-256 checksum, duplicate detection.
 * 3. Development heuristic quarantine scanner (never executes scripts/macros).
 * 4. Private Vault 1 object storage.
 * 5. Local document extraction (genuine text/PDF or clearly labelled synthetic OCR fixture).
 * 6. Deterministic teacher-method, objective, terminology, rubric, and ambiguity extraction
 *    with traceable page-level EvidenceReferences.
 */
export async function ingestEducationalResource(
  session: AuthSession,
  input: IngestResourceFileInput
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "MANAGE_RESOURCES"
  );

  if (input.files.length === 0) {
    throw new AuthorizationError(
      "At least one file or page is required.",
      400,
      "EMPTY_UPLOAD"
    );
  }
  if (input.files.length > MAX_PAGES_PER_RESOURCE) {
    throw new AuthorizationError(
      `A single resource cannot exceed ${MAX_PAGES_PER_RESOURCE} uploaded pages.`,
      400,
      "PAGE_LIMIT_EXCEEDED"
    );
  }

  // Validate every uploaded file buffer before touching storage or DB
  const validatedFiles = input.files.map((file) => {
    const sig = validateUntrustedFileBuffer(file.buffer, file.declaredMimeType);
    if (!sig.valid || !sig.detectedFormat || !sig.canonicalMimeType) {
      throw new AuthorizationError(
        sig.rejectionReason ?? "Unsupported or malformed file rejected.",
        400,
        "INVALID_FILE_SIGNATURE"
      );
    }
    const scan = resourceScanner.scanBuffer(file.buffer, sig.detectedFormat);
    return {
      file,
      safeName: sanitizeSafeFilename(file.filename),
      sig,
      scan,
    };
  });

  const primary = validatedFiles[0];
  const anyQuarantined = validatedFiles.some(
    (v) => v.sig.quarantineReason !== null || v.scan.quarantined
  );
  const quarantineReason =
    validatedFiles.find((v) => v.sig.quarantineReason)?.sig.quarantineReason ??
    validatedFiles.find((v) => v.scan.quarantined)?.scan.reason ??
    null;

  // Check subject ownership, resource count limit, and duplicate checksum under Vault 1 role
  const existingCheck = await withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      const subject = await tx.subject.findFirst({
        where: {
          id: input.subjectId,
          studentProfileId: input.studentProfileId,
        },
      });
      if (!subject) {
        throw new AuthorizationError(
          "Target subject does not belong to this student profile.",
          403,
          "SUBJECT_SCOPE_MISMATCH"
        );
      }

      const count = await tx.educationalResource.count({
        where: {
          studentProfileId: input.studentProfileId,
          subjectId: input.subjectId,
          deletedAt: null,
        },
      });
      if (count >= MAX_RESOURCES_PER_SUBJECT) {
        throw new AuthorizationError(
          `Resource limit of ${MAX_RESOURCES_PER_SUBJECT} per subject reached.`,
          400,
          "RESOURCE_LIMIT_EXCEEDED"
        );
      }

      const duplicate = await tx.educationalResource.findFirst({
        where: {
          studentProfileId: input.studentProfileId,
          subjectId: input.subjectId,
          sha256Checksum: primary.sig.sha256Checksum,
          deletedAt: null,
        },
      });

      return { subject, duplicate, nextOrder: count };
    }
  );

  if (existingCheck.duplicate) {
    throw new AuthorizationError(
      `Duplicate upload detected: "${existingCheck.duplicate.title}" already has the same SHA-256 checksum.`,
      409,
      "DUPLICATE_RESOURCE"
    );
  }

  // Store every file privately in Vault 1 object storage
  const storedObjects: Array<{
    item: (typeof validatedFiles)[number];
    stored: Awaited<ReturnType<typeof privateObjectStorage.putObject>>;
  }> = [];
  for (const item of validatedFiles) {
    const stored = await privateObjectStorage.putObject({
      studentProfileId: input.studentProfileId,
      filename: item.safeName,
      mimeType: item.sig.canonicalMimeType!,
      content: item.file.buffer,
    });
    storedObjects.push({ item, stored });
  }

  // If quarantined, persist quarantined resource metadata and STOP before extraction
  if (anyQuarantined) {
    const quarantinedResource = await withVault1RuntimeRole(
      { studentProfileId: input.studentProfileId },
      async (tx) => {
        return tx.educationalResource.create({
          data: {
            studentProfileId: input.studentProfileId,
            subjectId: input.subjectId,
            assessmentId: input.assessmentId ?? null,
            title: input.title,
            resourceType: input.resourceType,
            storageKey: storedObjects[0].stored.storageKey,
            mimeType: primary.sig.canonicalMimeType!,
            byteSize: primary.file.buffer.byteLength,
            sha256Checksum: primary.sig.sha256Checksum,
            provenance: "PHASE2_SYNTHETIC_INGESTION",
            trustLevel: ResourceTrustLevel.QUARANTINED,
            processingStatus: ProcessingStatus.QUARANTINED,
            pageCount: storedObjects.length,
            displayOrder: existingCheck.nextOrder,
            quarantineReason,
          },
        });
      }
    );

    await logAuditEvent({
      actorAccountId: session.accountId,
      actorRole: session.role,
      targetStudentId: input.studentProfileId,
      vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
      action: "RESOURCE_INGESTION_QUARANTINED",
      resourceType: "EducationalResource",
      resourceId: quarantinedResource.id,
      outcome: AuditOutcome.SAFETY_BLOCKED,
      reason: quarantineReason,
    });

    return {
      resource: quarantinedResource,
      quarantined: true,
      quarantineReason,
      extractionSummary: null,
      analysisSummary: null,
    };
  }

  // Extract pages from each uploaded file
  const allExtractedPages: Array<{
    storageKey: string;
    mimeType: string;
    byteSize: number;
    sha256Checksum: string;
    label: string;
    pageNumber: number;
    extractionMethod: "GENUINE_PLAIN_TEXT" | "GENUINE_PDF_TEXT" | "SYNTHETIC_OCR_FIXTURE" | "MANUAL_ENTRY";
    rawExtractedText: string;
    headings: string[];
    questionNumbers: string[];
    flaggedItems: unknown[];
    confidenceScore: number;
    processingErrors: string[];
  }> = [];

  let runningPageNumber = 1;
  for (const { item, stored } of storedObjects) {
    const extraction = await documentExtractor.extract({
      buffer: item.file.buffer,
      detectedFormat: item.sig.detectedFormat!,
      filename: item.safeName,
      syntheticImageHintText: item.file.syntheticImageHintText,
    });
    for (const p of extraction.pages) {
      allExtractedPages.push({
        storageKey: stored.storageKey,
        mimeType: stored.mimeType,
        byteSize: stored.byteSize,
        sha256Checksum: stored.sha256Checksum,
        label:
          extraction.pages.length > 1
            ? `${item.safeName} — Page ${p.pageNumber}`
            : item.safeName,
        pageNumber: runningPageNumber++,
        extractionMethod: p.extractionMethod,
        rawExtractedText: p.rawExtractedText,
        headings: p.headings,
        questionNumbers: p.questionNumbers,
        flaggedItems: p.flaggedItems,
        confidenceScore: p.confidenceScore,
        processingErrors: p.processingErrors,
      });
    }
  }

  // Run deterministic Classroom Intelligence semantic analysis
  const analysis = classroomAnalyzer.analyzePages(
    allExtractedPages.map((p) => ({
      pageNumber: p.pageNumber,
      text: p.rawExtractedText,
    }))
  );

  // Check if extracted PDF text itself contained prompt-injection text
  const extractedTextScan = resourceScanner.scanBuffer(
    Buffer.from(
      allExtractedPages.map((p) => p.rawExtractedText).join("\n"),
      "utf8"
    ),
    "PLAIN_TEXT"
  );
  if (extractedTextScan.quarantined) {
    const quarantinedResource = await withVault1RuntimeRole(
      { studentProfileId: input.studentProfileId },
      async (tx) => {
        return tx.educationalResource.create({
          data: {
            studentProfileId: input.studentProfileId,
            subjectId: input.subjectId,
            assessmentId: input.assessmentId ?? null,
            title: input.title,
            resourceType: input.resourceType,
            storageKey: storedObjects[0].stored.storageKey,
            mimeType: primary.sig.canonicalMimeType!,
            byteSize: primary.file.buffer.byteLength,
            sha256Checksum: primary.sig.sha256Checksum,
            provenance: "PHASE2_SYNTHETIC_INGESTION",
            trustLevel: ResourceTrustLevel.QUARANTINED,
            processingStatus: ProcessingStatus.QUARANTINED,
            pageCount: allExtractedPages.length,
            displayOrder: existingCheck.nextOrder,
            quarantineReason: extractedTextScan.reason,
          },
        });
      }
    );

    await logAuditEvent({
      actorAccountId: session.accountId,
      actorRole: session.role,
      targetStudentId: input.studentProfileId,
      vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
      action: "RESOURCE_EXTRACTED_TEXT_QUARANTINED",
      resourceType: "EducationalResource",
      resourceId: quarantinedResource.id,
      outcome: AuditOutcome.SAFETY_BLOCKED,
      reason: extractedTextScan.reason,
    });

    return {
      resource: quarantinedResource,
      quarantined: true,
      quarantineReason: extractedTextScan.reason,
      extractionSummary: null,
      analysisSummary: null,
    };
  }

  // Persist resource, pages, extracted contents, classroom entities, and traceable evidence references
  const persisted = await withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      const hasAmbiguities = analysis.unresolvedQuestions.length > 0;
      const resource = await tx.educationalResource.create({
        data: {
          studentProfileId: input.studentProfileId,
          subjectId: input.subjectId,
          assessmentId: input.assessmentId ?? null,
          title: input.title,
          resourceType: input.resourceType,
          storageKey: storedObjects[0].stored.storageKey,
          mimeType: primary.sig.canonicalMimeType!,
          byteSize: primary.file.buffer.byteLength,
          sha256Checksum: primary.sig.sha256Checksum,
          provenance: "PHASE2_SYNTHETIC_INGESTION",
          trustLevel: ResourceTrustLevel.SCANNED_CURRICULUM_ALIGNED,
          processingStatus: hasAmbiguities
            ? ProcessingStatus.NEEDS_REVIEW
            : ProcessingStatus.EXTRACTED,
          pageCount: allExtractedPages.length,
          displayOrder: existingCheck.nextOrder,
        },
      });

      for (let idx = 0; idx < allExtractedPages.length; idx++) {
        const ep = allExtractedPages[idx];
        const page = await tx.resourcePage.create({
          data: {
            resourceId: resource.id,
            studentProfileId: input.studentProfileId,
            pageNumber: ep.pageNumber,
            displayOrder: idx,
            label: ep.label,
            storageKey: ep.storageKey,
            mimeType: ep.mimeType,
            byteSize: ep.byteSize,
            sha256Checksum: ep.sha256Checksum,
          },
        });

        await tx.extractedContent.create({
          data: {
            resourcePageId: page.id,
            studentProfileId: input.studentProfileId,
            extractionMethod: ep.extractionMethod,
            rawExtractedText: ep.rawExtractedText,
            headingsJson: ep.headings as Prisma.InputJsonValue,
            questionNumbersJson: ep.questionNumbers as Prisma.InputJsonValue,
            flaggedItemsJson: ep.flaggedItems as Prisma.InputJsonValue,
            confidenceScore: ep.confidenceScore,
            processingErrorsJson: ep.processingErrors as Prisma.InputJsonValue,
          },
        });
      }

      // Persist objectives + evidence references
      for (const obj of analysis.objectives) {
        const createdObj = await tx.curriculumObjective.create({
          data: {
            subjectId: input.subjectId,
            code: obj.code,
            title: obj.title,
            description: obj.description,
            strand: obj.strand,
            approvedMethods: [],
            prohibitedShortcuts: [],
          },
        });
        await tx.evidenceReference.create({
          data: {
            studentProfileId: input.studentProfileId,
            resourceId: resource.id,
            pageNumber: obj.pageNumber,
            entityType: "CurriculumObjective",
            entityId: createdObj.id,
            excerpt: obj.excerpt,
            origin: obj.origin,
            confidenceScore: obj.confidenceScore,
          },
        });
      }

      // Persist approved teaching methods + evidence references
      for (const m of analysis.methods) {
        const createdMethod = await tx.approvedTeachingMethod.create({
          data: {
            studentProfileId: input.studentProfileId,
            subjectId: input.subjectId,
            assessmentId: input.assessmentId ?? null,
            topicName: m.topicName,
            methodName: m.methodName,
            methodDescription: m.methodDescription,
            requiredWorkingStepsJson:
              m.requiredWorkingSteps as Prisma.InputJsonValue,
            prohibitedAlternativesJson:
              m.prohibitedAlternatives as Prisma.InputJsonValue,
            origin: m.origin,
            confidenceScore: m.confidenceScore,
            sourceResourceId: resource.id,
            sourcePageNumber: m.pageNumber,
          },
        });
        await tx.evidenceReference.create({
          data: {
            studentProfileId: input.studentProfileId,
            resourceId: resource.id,
            pageNumber: m.pageNumber,
            entityType: "ApprovedTeachingMethod",
            entityId: createdMethod.id,
            excerpt: m.excerpt,
            origin: m.origin,
            confidenceScore: m.confidenceScore,
          },
        });
      }

      // Persist subject terminology
      for (const t of analysis.terminology) {
        const createdTerm = await tx.subjectTerminology.create({
          data: {
            studentProfileId: input.studentProfileId,
            subjectId: input.subjectId,
            term: t.term,
            expectedDefinition: t.expectedDefinition,
            usageNotes: t.usageNotes,
            origin: t.origin,
            sourceResourceId: resource.id,
            sourcePageNumber: t.pageNumber,
          },
        });
        await tx.evidenceReference.create({
          data: {
            studentProfileId: input.studentProfileId,
            resourceId: resource.id,
            pageNumber: t.pageNumber,
            entityType: "SubjectTerminology",
            entityId: createdTerm.id,
            excerpt: t.excerpt,
            origin: t.origin,
            confidenceScore: 0.92,
          },
        });
      }

      // Persist marking rubrics
      for (const r of analysis.rubrics) {
        const createdRubric = await tx.markingRubric.create({
          data: {
            studentProfileId: input.studentProfileId,
            subjectId: input.subjectId,
            assessmentId: input.assessmentId ?? null,
            title: r.title,
            criteriaJson: r.criteria as Prisma.InputJsonValue,
            totalMarks: r.totalMarks,
            origin: r.origin,
            sourceResourceId: resource.id,
            sourcePageNumber: r.pageNumber,
          },
        });
        await tx.evidenceReference.create({
          data: {
            studentProfileId: input.studentProfileId,
            resourceId: resource.id,
            pageNumber: r.pageNumber,
            entityType: "MarkingRubric",
            entityId: createdRubric.id,
            excerpt: r.excerpt,
            origin: r.origin,
            confidenceScore: 0.94,
          },
        });
      }

      // Persist worked examples
      for (const ex of analysis.workedExamples) {
        await tx.workedExample.create({
          data: {
            studentProfileId: input.studentProfileId,
            subjectId: input.subjectId,
            resourceId: resource.id,
            pageNumber: ex.pageNumber,
            topicName: ex.topicName,
            problemStatement: ex.problemStatement,
            workedStepsJson: ex.workedSteps as Prisma.InputJsonValue,
            methodName: ex.methodName,
            origin: ex.origin,
          },
        });
      }

      // Persist unresolved clarification questions
      for (const q of analysis.unresolvedQuestions) {
        await tx.unresolvedQuestion.create({
          data: {
            studentProfileId: input.studentProfileId,
            subjectId: input.subjectId,
            assessmentId: input.assessmentId ?? null,
            sourceResourceId: resource.id,
            sourcePageNumber: q.pageNumber,
            category: q.category,
            questionText: q.questionText,
            conflictingOptionsJson:
              q.conflictingOptions as Prisma.InputJsonValue,
            status: "OPEN",
          },
        });
      }

      return resource;
    }
  );

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetStudentId: input.studentProfileId,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: "RESOURCE_INGESTED_AND_EXTRACTED",
    resourceType: "EducationalResource",
    resourceId: persisted.id,
    outcome: AuditOutcome.ALLOWED,
    metadata: {
      pageCount: allExtractedPages.length,
      objectivesFound: analysis.objectives.length,
      methodsFound: analysis.methods.length,
      unresolvedQuestions: analysis.unresolvedQuestions.length,
    },
  });

  return {
    resource: persisted,
    quarantined: false,
    quarantineReason: null,
    extractionSummary: {
      pageCount: allExtractedPages.length,
      methodsUsed: Array.from(
        new Set(allExtractedPages.map((p) => p.extractionMethod))
      ),
    },
    analysisSummary: {
      objectives: analysis.objectives.length,
      methods: analysis.methods.length,
      terminology: analysis.terminology.length,
      rubrics: analysis.rubrics.length,
      workedExamples: analysis.workedExamples.length,
      unresolvedQuestions: analysis.unresolvedQuestions.length,
    },
  };
}

/**
 * Deletes a resource from private Vault 1 storage AND removes/invalidates
 * all derived content, evidence references, methods, rubrics, unresolved
 * questions, and affected curriculum scopes so deleted material can NEVER
 * remain active in tutoring.
 */
export async function deleteResourceAndInvalidateDerived(
  session: AuthSession,
  studentProfileId: string,
  resourceId: string
) {
  await assertCanAccessStudent(session, studentProfileId, "MANAGE_RESOURCES");

  const result = await withVault1RuntimeRole(
    { studentProfileId },
    async (tx) => {
      const resource = await tx.educationalResource.findFirst({
        where: { id: resourceId, studentProfileId },
        include: { pages: true },
      });
      if (!resource) {
        throw new AuthorizationError(
          "Resource not found in authorised student scope.",
          404,
          "NOT_FOUND"
        );
      }

      // Collect unique private storage keys to delete from disk
      const storageKeys = Array.from(
        new Set([
          resource.storageKey,
          ...resource.pages.map((p) => p.storageKey),
        ])
      );

      // Find any objectives whose only provenance was this resource
      const objRefs = await tx.evidenceReference.findMany({
        where: {
          studentProfileId,
          resourceId,
          entityType: "CurriculumObjective",
        },
        select: { entityId: true },
      });
      const objIds = objRefs.map((r) => r.entityId);

      // Remove derived teacher methods, terminology, rubrics, worked examples, unresolved questions
      await tx.approvedTeachingMethod.deleteMany({
        where: { studentProfileId, sourceResourceId: resourceId },
      });
      await tx.subjectTerminology.deleteMany({
        where: { studentProfileId, sourceResourceId: resourceId },
      });
      await tx.markingRubric.deleteMany({
        where: { studentProfileId, sourceResourceId: resourceId },
      });
      await tx.workedExample.deleteMany({
        where: { studentProfileId, resourceId },
      });
      await tx.unresolvedQuestion.deleteMany({
        where: { studentProfileId, sourceResourceId: resourceId },
      });

      // Mark derived curriculum objectives inactive so they are not used
      if (objIds.length > 0) {
        await tx.curriculumObjective.updateMany({
          where: { id: { in: objIds } },
          data: { isActive: false },
        });
      }

      // Invalidate any CurriculumScopeVersion referencing this resource
      const scopes = await tx.curriculumScopeVersion.findMany({
        where: {
          studentProfileId,
          subjectId: resource.subjectId,
          status: { in: [ScopeStatus.APPROVED, ScopeStatus.DRAFT, ScopeStatus.NEEDS_CLARIFICATION] },
        },
      });

      let invalidatedScopeCount = 0;
      for (const scope of scopes) {
        const resIds = Array.isArray(scope.approvedResourceIdsJson)
          ? (scope.approvedResourceIdsJson as string[])
          : [];
        if (resIds.includes(resourceId)) {
          await tx.curriculumScopeVersion.update({
            where: { id: scope.id },
            data: {
              status: ScopeStatus.INVALIDATED,
              invalidatedReason: `Source resource "${resource.title}" (${resourceId}) was deleted.`,
            },
          });
          invalidatedScopeCount++;
        }
      }

      // Cascade delete resource (also cascades ResourcePage, ExtractedContent, EvidenceReference)
      await tx.educationalResource.delete({
        where: { id: resourceId },
      });

      return { storageKeys, invalidatedScopeCount, title: resource.title };
    }
  );

  // Delete physical private blobs outside DB transaction
  for (const key of result.storageKeys) {
    try {
      await privateObjectStorage.deleteObject(studentProfileId, key);
    } catch {
      // Ignore missing seed placeholder keys
    }
  }

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetStudentId: studentProfileId,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: "RESOURCE_DELETED_AND_DERIVED_INVALIDATED",
    resourceType: "EducationalResource",
    resourceId,
    outcome: AuditOutcome.ALLOWED,
    metadata: {
      invalidatedScopeCount: result.invalidatedScopeCount,
    },
  });

  return result;
}

export async function renameOrReorderResourcePages(
  session: AuthSession,
  input: {
    studentProfileId: string;
    resourceId: string;
    newTitle?: string;
    orderedPageIds?: string[];
  }
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "MANAGE_RESOURCES"
  );

  return withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      const resource = await tx.educationalResource.findFirst({
        where: {
          id: input.resourceId,
          studentProfileId: input.studentProfileId,
        },
        include: { pages: true },
      });
      if (!resource) {
        throw new AuthorizationError("Resource not found.", 404, "NOT_FOUND");
      }

      if (input.newTitle && input.newTitle.trim().length >= 2) {
        await tx.educationalResource.update({
          where: { id: resource.id },
          data: { title: input.newTitle.trim() },
        });
      }

      if (input.orderedPageIds && input.orderedPageIds.length > 0) {
        const validIds = new Set(resource.pages.map((p) => p.id));
        for (let i = 0; i < input.orderedPageIds.length; i++) {
          const pageId = input.orderedPageIds[i];
          if (!validIds.has(pageId)) continue;
          await tx.resourcePage.update({
            where: { id: pageId },
            data: { displayOrder: i, pageNumber: i + 1 },
          });
        }
      }

      return tx.educationalResource.findUnique({
        where: { id: resource.id },
        include: {
          pages: { orderBy: { displayOrder: "asc" } },
        },
      });
    }
  );
}

/**
 * Manual correction of extracted page text while preserving original
 * rawExtractedText and appending to correctionHistoryJson.
 */
export async function correctExtractedPageContent(
  session: AuthSession,
  input: {
    studentProfileId: string;
    extractedContentId: string;
    correctedText: string;
    note?: string;
  }
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "MANAGE_RESOURCES"
  );

  return withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      const existing = await tx.extractedContent.findFirst({
        where: {
          id: input.extractedContentId,
          studentProfileId: input.studentProfileId,
        },
      });
      if (!existing) {
        throw new AuthorizationError(
          "Extracted content record not found.",
          404,
          "NOT_FOUND"
        );
      }

      const history = Array.isArray(existing.correctionHistoryJson)
        ? (existing.correctionHistoryJson as Array<Record<string, unknown>>)
        : [];
      history.push({
        correctedAt: new Date().toISOString(),
        correctedByAccountId: session.accountId,
        correctedByRole: session.role,
        previousTextLength: (existing.correctedText ?? existing.rawExtractedText)
          .length,
        note: input.note ?? "Manual extraction correction",
      });

      return tx.extractedContent.update({
        where: { id: existing.id },
        data: {
          correctedText: input.correctedText,
          isManuallyCorrected: true,
          confidenceScore: 1.0,
          correctionHistoryJson: history as Prisma.InputJsonValue,
        },
      });
    }
  );
}

export async function resolveUnresolvedQuestion(
  session: AuthSession,
  input: {
    studentProfileId: string;
    questionId: string;
    resolutionText: string;
    createMethodName?: string;
    topicName?: string;
  }
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "MANAGE_RESOURCES"
  );

  const resolvedByKind = confirmedKindForSession(session);

  const updated = await withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      const q = await tx.unresolvedQuestion.findFirst({
        where: {
          id: input.questionId,
          studentProfileId: input.studentProfileId,
        },
      });
      if (!q) {
        throw new AuthorizationError(
          "Unresolved question not found.",
          404,
          "NOT_FOUND"
        );
      }

      const resolved = await tx.unresolvedQuestion.update({
        where: { id: q.id },
        data: {
          status: "RESOLVED",
          resolutionText: input.resolutionText,
          resolvedByKind,
          resolvedByAccountId: session.accountId,
          resolvedAt: new Date(),
        },
      });

      if (input.createMethodName && input.createMethodName.trim().length > 2) {
        await tx.approvedTeachingMethod.create({
          data: {
            studentProfileId: input.studentProfileId,
            subjectId: q.subjectId,
            assessmentId: q.assessmentId,
            topicName: input.topicName ?? "Clarified Requirement",
            methodName: input.createMethodName.trim(),
            methodDescription: input.resolutionText,
            requiredWorkingStepsJson: [input.resolutionText],
            prohibitedAlternativesJson: [],
            origin: "USER_CONFIRMED",
            confirmedByKind: resolvedByKind,
            confirmedByAccountId: session.accountId,
            confidenceScore: 1.0,
            sourceResourceId: q.sourceResourceId,
            sourcePageNumber: q.sourcePageNumber,
          },
        });
      }

      return resolved;
    }
  );

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetStudentId: input.studentProfileId,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: "CLASSROOM_AMBIGUITY_RESOLVED",
    resourceType: "UnresolvedQuestion",
    resourceId: updated.id,
    outcome: AuditOutcome.ALLOWED,
    metadata: { resolvedByKind },
  });

  return updated;
}

export async function approveCurriculumScopeVersion(
  session: AuthSession,
  input: {
    studentProfileId: string;
    subjectId: string;
    assessmentId?: string | null;
    excludedMaterial?: string[];
  }
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "MANAGE_RESOURCES"
  );

  const approvedByKind = confirmedKindForSession(session);

  const scope = await withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      const [objectives, resources, methods, terminology, openQuestions, prev] =
        await Promise.all([
          tx.curriculumObjective.findMany({
            where: { subjectId: input.subjectId, isActive: true },
          }),
          tx.educationalResource.findMany({
            where: {
              studentProfileId: input.studentProfileId,
              subjectId: input.subjectId,
              deletedAt: null,
              trustLevel: { not: ResourceTrustLevel.QUARANTINED },
            },
          }),
          tx.approvedTeachingMethod.findMany({
            where: {
              studentProfileId: input.studentProfileId,
              subjectId: input.subjectId,
              isActive: true,
            },
          }),
          tx.subjectTerminology.findMany({
            where: {
              studentProfileId: input.studentProfileId,
              subjectId: input.subjectId,
            },
          }),
          tx.unresolvedQuestion.findMany({
            where: {
              studentProfileId: input.studentProfileId,
              subjectId: input.subjectId,
              status: "OPEN",
            },
          }),
          tx.curriculumScopeVersion.findFirst({
            where: {
              studentProfileId: input.studentProfileId,
              subjectId: input.subjectId,
            },
            orderBy: { versionNumber: "desc" },
          }),
        ]);

      if (openQuestions.length > 0) {
        throw new AuthorizationError(
          `Cannot approve curriculum scope while ${openQuestions.length} unresolved clarification question(s) remain open.`,
          409,
          "OPEN_AMBIGUITIES_BLOCK_APPROVAL"
        );
      }

      if (prev && prev.status === ScopeStatus.APPROVED) {
        await tx.curriculumScopeVersion.update({
          where: { id: prev.id },
          data: { status: ScopeStatus.SUPERSEDED },
        });
      }

      return tx.curriculumScopeVersion.create({
        data: {
          studentProfileId: input.studentProfileId,
          subjectId: input.subjectId,
          assessmentId: input.assessmentId ?? null,
          versionNumber: (prev?.versionNumber ?? 0) + 1,
          status: ScopeStatus.APPROVED,
          approvedObjectiveIdsJson: objectives.map((o) => o.id),
          approvedResourceIdsJson: resources.map((r) => r.id),
          requiredMethodIdsJson: methods.map((m) => m.id),
          requiredTerminologyIdsJson: terminology.map((t) => t.id),
          assessmentBoundariesJson: {
            evidenceHierarchyApplied: true,
            assessmentId: input.assessmentId ?? null,
          } as Prisma.InputJsonValue,
          excludedMaterialJson: (input.excludedMaterial ??
            []) as Prisma.InputJsonValue,
          unresolvedQuestionIdsJson: [],
          approvedByKind,
          approvedByAccountId: session.accountId,
          approvedAt: new Date(),
        },
      });
    }
  );

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetStudentId: input.studentProfileId,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: "CURRICULUM_SCOPE_APPROVED",
    resourceType: "CurriculumScopeVersion",
    resourceId: scope.id,
    outcome: AuditOutcome.ALLOWED,
    metadata: { versionNumber: scope.versionNumber, approvedByKind },
  });

  return scope;
}

export async function getActiveScopeSnapshotForSubject(
  studentProfileId: string,
  subjectId: string
): Promise<ActiveScopeSnapshot | null> {
  return withVault1RuntimeRole({ studentProfileId }, async (tx) => {
    const subject = await tx.subject.findFirst({
      where: { id: subjectId, studentProfileId },
    });
    if (!subject) return null;

    const latestScope = await tx.curriculumScopeVersion.findFirst({
      where: { studentProfileId, subjectId },
      orderBy: { versionNumber: "desc" },
    });
    if (!latestScope) return null;

    const [objectives, methods, terminology, openCount] = await Promise.all([
      tx.curriculumObjective.findMany({
        where: { subjectId, isActive: true },
      }),
      tx.approvedTeachingMethod.findMany({
        where: { studentProfileId, subjectId, isActive: true },
      }),
      tx.subjectTerminology.findMany({
        where: { studentProfileId, subjectId },
      }),
      tx.unresolvedQuestion.count({
        where: { studentProfileId, subjectId, status: "OPEN" },
      }),
    ]);

    const prohibited = methods.flatMap((m) =>
      Array.isArray(m.prohibitedAlternativesJson)
        ? (m.prohibitedAlternativesJson as string[])
        : []
    );

    return {
      scopeVersionId: latestScope.id,
      versionNumber: latestScope.versionNumber,
      status: latestScope.status,
      subjectName: subject.name,
      curriculumFramework: subject.curriculumFramework,
      approvedObjectiveTitles: objectives.map((o) => o.title),
      requiredMethodNames: methods.map((m) => m.methodName),
      prohibitedAlternativeMethods: prohibited,
      requiredTerminology: terminology.map((t) => t.term),
      excludedTopics: Array.isArray(latestScope.excludedMaterialJson)
        ? (latestScope.excludedMaterialJson as string[])
        : [],
      openUnresolvedQuestionCount: openCount,
    };
  });
}

export async function generateOrRescheduleAssessmentPlan(
  session: AuthSession,
  input: {
    studentProfileId: string;
    assessmentId: string;
    newAssessmentDate?: string;
    maxSessionMinutes?: number;
  }
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "MANAGE_RESOURCES"
  );

  const plan = await withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      let assessment = await tx.assessment.findFirst({
        where: {
          id: input.assessmentId,
          studentProfileId: input.studentProfileId,
        },
        include: { subject: true },
      });
      if (!assessment) {
        throw new AuthorizationError("Assessment not found.", 404, "NOT_FOUND");
      }

      if (input.newAssessmentDate) {
        const parsed = new Date(input.newAssessmentDate);
        if (!Number.isNaN(parsed.getTime())) {
          assessment = await tx.assessment.update({
            where: { id: assessment.id },
            data: { dueDate: parsed },
            include: { subject: true },
          });
        }
      }

      const [objectives, masteryList, methods, activeScope] = await Promise.all([
        tx.curriculumObjective.findMany({
          where: { subjectId: assessment.subjectId, isActive: true },
          orderBy: { code: "asc" },
        }),
        tx.masteryEstimate.findMany({
          where: {
            studentProfileId: input.studentProfileId,
            subjectId: assessment.subjectId,
          },
        }),
        tx.approvedTeachingMethod.findMany({
          where: {
            studentProfileId: input.studentProfileId,
            subjectId: assessment.subjectId,
            isActive: true,
          },
        }),
        tx.curriculumScopeVersion.findFirst({
          where: {
            studentProfileId: input.studentProfileId,
            subjectId: assessment.subjectId,
            status: ScopeStatus.APPROVED,
          },
          orderBy: { versionNumber: "desc" },
        }),
      ]);

      const masteryMap = new Map(masteryList.map((m) => [m.objectiveId, m]));

      const plannerObjectives = objectives.map((obj) => {
        const m = masteryMap.get(obj.id);
        const matchedMethod = methods.find(
          (method) =>
            obj.strand.toLowerCase().includes(method.topicName.toLowerCase()) ||
            method.topicName.toLowerCase().includes(obj.strand.toLowerCase()) ||
            obj.title.toLowerCase().includes(method.topicName.toLowerCase())
        );
        return {
          objectiveId: obj.id,
          title: obj.title,
          strand: obj.strand,
          estimatedMastery: m?.masteryLevel ?? 0.4,
          masteryKind:
            m && m.evidenceCount >= 5
              ? ("DEMONSTRATED" as const)
              : ("ESTIMATED" as const),
          requiredMethodName: matchedMethod?.methodName ?? null,
        };
      });

      const draft = buildDeterministicAssessmentPlan({
        assessmentTitle: assessment.title,
        assessmentDate: assessment.dueDate,
        objectives: plannerObjectives,
        maxSessionMinutes: input.maxSessionMinutes,
      });

      // Replace previous active plan for this assessment cleanly
      await tx.assessmentPlan.deleteMany({
        where: {
          studentProfileId: input.studentProfileId,
          assessmentId: assessment.id,
        },
      });

      return tx.assessmentPlan.create({
        data: {
          studentProfileId: input.studentProfileId,
          subjectId: assessment.subjectId,
          assessmentId: assessment.id,
          curriculumScopeVersionId: activeScope?.id ?? null,
          assessmentDate: assessment.dueDate,
          availableStudyDays: draft.availableStudyDays,
          status: "ACTIVE",
          rationaleSummary: draft.rationaleSummary,
          sessions: {
            create: draft.sessions.map((s) => ({
              studentProfileId: input.studentProfileId,
              scheduledDate: s.scheduledDate,
              durationMinutes: s.durationMinutes,
              sessionType: s.sessionType,
              topicTitle: s.topicTitle,
              objectiveId: s.objectiveId,
              requiredMethodName: s.requiredMethodName,
              priorityRank: s.priorityRank,
              priorityReason: s.priorityReason,
              estimatedMastery: s.estimatedMastery,
              masteryKind: s.masteryKind,
            })),
          },
        },
        include: {
          sessions: { orderBy: { scheduledDate: "asc" } },
        },
      });
    }
  );

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetStudentId: input.studentProfileId,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: "ASSESSMENT_PLAN_GENERATED",
    resourceType: "AssessmentPlan",
    resourceId: plan.id,
    outcome: AuditOutcome.ALLOWED,
    metadata: { sessionCount: plan.sessions.length },
  });

  return plan;
}

export async function getClassroomIntelligenceOverview(
  session: AuthSession,
  studentProfileId: string,
  subjectId: string
) {
  await assertCanAccessStudent(session, studentProfileId, "READ_PROFILE");

  return withVault1RuntimeRole({ studentProfileId }, async (tx) => {
    const [
      resources,
      objectives,
      methods,
      terminology,
      rubrics,
      workedExamples,
      unresolvedQuestions,
      scopes,
      assessments,
      plans,
    ] = await Promise.all([
      tx.educationalResource.findMany({
        where: { studentProfileId, subjectId, deletedAt: null },
        include: {
          pages: {
            orderBy: { displayOrder: "asc" },
            include: { extractedContents: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      tx.curriculumObjective.findMany({
        where: { subjectId, isActive: true },
        orderBy: { code: "asc" },
      }),
      tx.approvedTeachingMethod.findMany({
        where: { studentProfileId, subjectId, isActive: true },
        orderBy: { createdAt: "desc" },
      }),
      tx.subjectTerminology.findMany({
        where: { studentProfileId, subjectId },
        orderBy: { term: "asc" },
      }),
      tx.markingRubric.findMany({
        where: { studentProfileId, subjectId },
        orderBy: { createdAt: "desc" },
      }),
      tx.workedExample.findMany({
        where: { studentProfileId, subjectId },
        orderBy: { createdAt: "desc" },
      }),
      tx.unresolvedQuestion.findMany({
        where: { studentProfileId, subjectId },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      }),
      tx.curriculumScopeVersion.findMany({
        where: { studentProfileId, subjectId },
        orderBy: { versionNumber: "desc" },
        take: 5,
      }),
      tx.assessment.findMany({
        where: { studentProfileId, subjectId },
        orderBy: { dueDate: "asc" },
      }),
      tx.assessmentPlan.findMany({
        where: { studentProfileId, subjectId },
        include: { sessions: { orderBy: { scheduledDate: "asc" } } },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return {
      resources,
      objectives,
      methods,
      terminology,
      rubrics,
      workedExamples,
      unresolvedQuestions,
      scopes,
      assessments,
      plans,
    };
  });
}
