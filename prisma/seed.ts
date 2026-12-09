import {
  PrismaClient,
  Role,
  EducationalStage,
  AgeBand,
  GuardianLinkStatus,
  ResourceTrustLevel,
  AssessmentStatus,
  StudySessionStatus,
  ConsentType,
  ConsentStatus,
  VaultBoundary,
  AuditOutcome,
  ModelLifecycleStatus,
} from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

export const SYNTHETIC_DEMO_PASSWORD = "Studdzi-Synthetic-Demo-2026!";

async function main() {
  console.log("Seeding Studdzi Phase 1 synthetic database...");

  const passwordHash = await bcrypt.hash(SYNTHETIC_DEMO_PASSWORD, 10);

  // ==========================================================================
  // VAULT 3 — PROPRIETARY TEACHING STRATEGIES & MODEL METADATA
  // ==========================================================================
  const strategies = [
    {
      key: "worked-example-scaffolding",
      name: "Worked Example Scaffolding",
      pedagogicalFamily: "Cognitive Load Theory",
      description:
        "Presents a structured, curriculum-approved worked example before fading steps to guided practice.",
      applicableStages: ["PRIMARY", "SECONDARY", "UNIVERSITY"],
      evidenceSummary:
        "Reduces extraneous cognitive load during initial schema acquisition (Sweller et al.).",
      promptTemplateRef: "vault3://templates/worked-example-v1",
      version: "1.0.0",
    },
    {
      key: "socratic-guided-inquiry",
      name: "Socratic Guided Inquiry",
      pedagogicalFamily: "Dialogic Pedagogy",
      description:
        "Uses targeted diagnostic questions to help students surface misconceptions and derive steps independently.",
      applicableStages: ["SECONDARY", "UNIVERSITY"],
      evidenceSummary:
        "Strengthens metacognitive monitoring and transfer when prior schema exists.",
      promptTemplateRef: "vault3://templates/socratic-inquiry-v1",
      version: "1.0.0",
    },
    {
      key: "spaced-retrieval-check",
      name: "Spaced Retrieval Practice",
      pedagogicalFamily: "Memory Consolidation",
      description:
        "Short, low-stakes recall checks spaced across sessions to reinforce durable long-term retention.",
      applicableStages: ["PRIMARY", "SECONDARY", "UNIVERSITY"],
      evidenceSummary:
        "Retrieval practice consistently outperforms passive re-reading across age groups (Roediger & Karpicke).",
      promptTemplateRef: "vault3://templates/retrieval-check-v1",
      version: "1.0.0",
    },
    {
      key: "stepwise-hint-ladder",
      name: "Stepwise Hint Ladder",
      pedagogicalFamily: "Zone of Proximal Development",
      description:
        "Provides graduated hints from conceptual cue to structural scaffold without giving away the full answer.",
      applicableStages: ["PRIMARY", "SECONDARY", "UNIVERSITY"],
      evidenceSummary:
        "Preserves productive struggle while preventing frustration loops.",
      promptTemplateRef: "vault3://templates/hint-ladder-v1",
      version: "1.0.0",
    },
    {
      key: "contrasting-cases",
      name: "Contrasting Cases Analysis",
      pedagogicalFamily: "Conceptual Change",
      description:
        "Pairs a correct curriculum method with a common misconception so learners identify the critical boundary.",
      applicableStages: ["SECONDARY", "UNIVERSITY"],
      evidenceSummary:
        "Effective for repairing entrenched misconceptions in mathematics and sciences.",
      promptTemplateRef: "vault3://templates/contrasting-cases-v1",
      version: "1.0.0",
    },
  ];

  for (const strategy of strategies) {
    await prisma.teachingStrategy.upsert({
      where: { key: strategy.key },
      update: strategy,
      create: strategy,
    });
  }

  await prisma.modelVersionMetadata.upsert({
    where: { version: "slm-heuristic-0.1.0" },
    update: {},
    create: {
      modelFamily: "studdzi-learning-model",
      version: "slm-heuristic-0.1.0",
      status: ModelLifecycleStatus.ACTIVE,
      algorithmSpec:
        "Deterministic rule-based strategy selector (Phase 1 placeholder; no ML training performed).",
      trainingDataProvenance: "NONE — hand-authored pedagogical heuristics only",
      validationMetricsJson: {
        deterministicContractPassRate: 1.0,
        piiDependencyCount: 0,
        liveTrainingEnabled: false,
      },
      safetyAuditPassed: true,
      rollbackTargetVersion: null,
      activatedAt: new Date("2026-12-01T00:00:00.000Z"),
    },
  });

  // ==========================================================================
  // VAULT 1 — SYNTHETIC ACCOUNTS (STUDENTS, GUARDIAN, ADMIN)
  // ==========================================================================
  const guardianAccount = await prisma.account.upsert({
    where: { email: "claire.guardian@studdzi.demo" },
    update: { displayName: "Claire Mercer (Synthetic Guardian)" },
    create: {
      email: "claire.guardian@studdzi.demo",
      displayName: "Claire Mercer (Synthetic Guardian)",
      role: Role.GUARDIAN,
      passwordHash,
      isSynthetic: true,
    },
  });

  const adminAccount = await prisma.account.upsert({
    where: { email: "admin.synthetic@studdzi.demo" },
    update: { displayName: "Platform Steward (Synthetic Admin)" },
    create: {
      email: "admin.synthetic@studdzi.demo",
      displayName: "Platform Steward (Synthetic Admin)",
      role: Role.ADMIN,
      passwordHash,
      isSynthetic: true,
    },
  });

  const mayaAccount = await prisma.account.upsert({
    where: { email: "maya.synthetic@studdzi.demo" },
    update: { displayName: "Maya Mercer (Synthetic Student)" },
    create: {
      email: "maya.synthetic@studdzi.demo",
      displayName: "Maya Mercer (Synthetic Student)",
      role: Role.STUDENT,
      passwordHash,
      isSynthetic: true,
    },
  });

  const leoAccount = await prisma.account.upsert({
    where: { email: "leo.synthetic@studdzi.demo" },
    update: { displayName: "Leo Mercer (Synthetic Student)" },
    create: {
      email: "leo.synthetic@studdzi.demo",
      displayName: "Leo Mercer (Synthetic Student)",
      role: Role.STUDENT,
      passwordHash,
      isSynthetic: true,
    },
  });

  const samiraAccount = await prisma.account.upsert({
    where: { email: "samira.synthetic@studdzi.demo" },
    update: { displayName: "Samira Patel (Synthetic University Student)" },
    create: {
      email: "samira.synthetic@studdzi.demo",
      displayName: "Samira Patel (Synthetic University Student)",
      role: Role.STUDENT,
      passwordHash,
      isSynthetic: true,
    },
  });

  // ==========================================================================
  // STUDENT PROFILES
  // ==========================================================================
  const mayaProfile = await prisma.studentProfile.upsert({
    where: { accountId: mayaAccount.id },
    update: {},
    create: {
      accountId: mayaAccount.id,
      educationalStage: EducationalStage.SECONDARY,
      ageBand: AgeBand.AGE_15_17,
      country: "New Zealand",
      curriculumFramework: "NCEA Level 1",
      learningGoals: [
        "Build fluency with quadratic factorisation before Term 4 mocks",
        "Strengthen balanced chemical equation explanations",
        "Structure analytical essay paragraphs with textual evidence",
      ],
      preferredInteractionMethods: [
        "Step-by-step worked examples",
        "Short diagnostic check-ins",
        "Written explanations with clear headings",
      ],
      optionalSupportPreferences: [
        "Break multi-part questions into smaller checkpoints",
        "Highlight key vocabulary definitions inline",
      ],
      onboardingCompleted: true,
      guardianApprovalRequired: true,
      retentionPolicyDays: 365,
    },
  });

  const leoProfile = await prisma.studentProfile.upsert({
    where: { accountId: leoAccount.id },
    update: {},
    create: {
      accountId: leoAccount.id,
      educationalStage: EducationalStage.PRIMARY,
      ageBand: AgeBand.AGE_9_11,
      country: "United Kingdom",
      curriculumFramework: "UK National Curriculum (Key Stage 2)",
      learningGoals: [
        "Compare equivalent fractions using visual number lines",
        "Explain life cycles and habitats accurately",
      ],
      preferredInteractionMethods: [
        "Guided examples with simple prompts",
        "Quick practice checks",
      ],
      optionalSupportPreferences: [
        "Use shorter sentences and clear numbered steps",
      ],
      onboardingCompleted: true,
      guardianApprovalRequired: true,
      retentionPolicyDays: 365,
    },
  });

  const samiraProfile = await prisma.studentProfile.upsert({
    where: { accountId: samiraAccount.id },
    update: {},
    create: {
      accountId: samiraAccount.id,
      educationalStage: EducationalStage.UNIVERSITY,
      ageBand: AgeBand.AGE_18_PLUS,
      country: "Australia",
      curriculumFramework: "Undergraduate STEM & Economics",
      learningGoals: [
        "Master eigenvalues, eigenvectors, and diagonalisation proofs",
        "Apply elasticity and welfare analysis to policy scenarios",
      ],
      preferredInteractionMethods: [
        "Socratic questioning",
        "Contrasting cases and proof verification",
      ],
      optionalSupportPreferences: [],
      onboardingCompleted: true,
      guardianApprovalRequired: false,
      retentionPolicyDays: 730,
    },
  });

  // ==========================================================================
  // GUARDIAN RELATIONSHIPS (Claire -> Maya & Leo; NOT Samira)
  // ==========================================================================
  await prisma.guardianRelationship.upsert({
    where: {
      guardianAccountId_studentProfileId: {
        guardianAccountId: guardianAccount.id,
        studentProfileId: mayaProfile.id,
      },
    },
    update: { status: GuardianLinkStatus.ACTIVE },
    create: {
      guardianAccountId: guardianAccount.id,
      studentProfileId: mayaProfile.id,
      relationshipType: "PARENT_OR_GUARDIAN",
      status: GuardianLinkStatus.ACTIVE,
      canViewProgress: true,
      canManageConsent: true,
      canManageResources: true,
      verifiedAt: new Date("2026-11-15T09:00:00.000Z"),
    },
  });

  await prisma.guardianRelationship.upsert({
    where: {
      guardianAccountId_studentProfileId: {
        guardianAccountId: guardianAccount.id,
        studentProfileId: leoProfile.id,
      },
    },
    update: { status: GuardianLinkStatus.ACTIVE },
    create: {
      guardianAccountId: guardianAccount.id,
      studentProfileId: leoProfile.id,
      relationshipType: "PARENT_OR_GUARDIAN",
      status: GuardianLinkStatus.ACTIVE,
      canViewProgress: true,
      canManageConsent: true,
      canManageResources: true,
      verifiedAt: new Date("2026-11-15T09:00:00.000Z"),
    },
  });

  // ==========================================================================
  // RESEARCH ELIGIBILITY — STRICTLY DISABLED BY DEFAULT (researchOptIn: false)
  // ==========================================================================
  for (const profile of [mayaProfile, leoProfile, samiraProfile]) {
    await prisma.researchEligibility.upsert({
      where: { studentProfileId: profile.id },
      update: {},
      create: {
        studentProfileId: profile.id,
        researchOptIn: false,
        guardianCoSigned: false,
        consentPolicyVersion: null,
        pseudonymousCohortToken: null,
      },
    });
  }

  // ==========================================================================
  // CONSENT RECORDS (VERSIONED)
  // ==========================================================================
  const existingConsents = await prisma.consentRecord.count();
  if (existingConsents === 0) {
    await prisma.consentRecord.createMany({
      data: [
        {
          accountId: mayaAccount.id,
          studentProfileId: mayaProfile.id,
          grantedByAccountId: guardianAccount.id,
          consentType: ConsentType.GUARDIAN_SUPERVISION,
          policyVersion: "2026.1-synthetic",
          status: ConsentStatus.GRANTED,
          provenance: "SYNTHETIC_SEED",
        },
        {
          accountId: mayaAccount.id,
          studentProfileId: mayaProfile.id,
          grantedByAccountId: guardianAccount.id,
          consentType: ConsentType.PRIVACY_NOTICE,
          policyVersion: "2026.1-synthetic",
          status: ConsentStatus.GRANTED,
          provenance: "SYNTHETIC_SEED",
        },
        {
          accountId: leoAccount.id,
          studentProfileId: leoProfile.id,
          grantedByAccountId: guardianAccount.id,
          consentType: ConsentType.GUARDIAN_SUPERVISION,
          policyVersion: "2026.1-synthetic",
          status: ConsentStatus.GRANTED,
          provenance: "SYNTHETIC_SEED",
        },
        {
          accountId: samiraAccount.id,
          studentProfileId: samiraProfile.id,
          grantedByAccountId: samiraAccount.id,
          consentType: ConsentType.PRIVACY_NOTICE,
          policyVersion: "2026.1-synthetic",
          status: ConsentStatus.GRANTED,
          provenance: "SYNTHETIC_SEED",
        },
      ],
    });
  }

  // ==========================================================================
  // SUBJECTS, OBJECTIVES, TEACHER INSTRUCTIONS, ASSESSMENTS, MASTERY
  // ==========================================================================
  const existingSubjects = await prisma.subject.count();
  if (existingSubjects === 0) {
    // --- Maya's Subjects ---
    const mayaMath = await prisma.subject.create({
      data: {
        studentProfileId: mayaProfile.id,
        name: "Mathematics — Algebra & Reasoning",
        code: "NCEA-L1-MATH",
        curriculumFramework: "NCEA Level 1",
        educationalStage: EducationalStage.SECONDARY,
        targetLevel: "Merit / Excellence",
        accentToken: "forest",
      },
    });

    const mayaChem = await prisma.subject.create({
      data: {
        studentProfileId: mayaProfile.id,
        name: "Chemistry & Physical Sciences",
        code: "NCEA-L1-CHEM",
        curriculumFramework: "NCEA Level 1",
        educationalStage: EducationalStage.SECONDARY,
        targetLevel: "Achieved / Merit",
        accentToken: "amber",
      },
    });

    const mayaEnglish = await prisma.subject.create({
      data: {
        studentProfileId: mayaProfile.id,
        name: "English Literature & Analytical Writing",
        code: "NCEA-L1-ENG",
        curriculumFramework: "NCEA Level 1",
        educationalStage: EducationalStage.SECONDARY,
        targetLevel: "Merit",
        accentToken: "slate",
      },
    });

    const mathObj1 = await prisma.curriculumObjective.create({
      data: {
        subjectId: mayaMath.id,
        code: "AS91947-A",
        title: "Factorise monic and non-monic quadratics",
        description:
          "Use factor pairs and grouping methods to factorise quadratic expressions and solve quadratic equations.",
        strand: "Algebraic Methods",
        approvedMethods: [
          "Product-sum factor pairs",
          "Splitting the middle term (grouping)",
          "Checking by expansion",
        ],
        prohibitedShortcuts: [
          "Returning final roots without showing algebraic steps",
        ],
      },
    });

    const mathObj2 = await prisma.curriculumObjective.create({
      data: {
        subjectId: mayaMath.id,
        code: "AS91947-B",
        title: "Interpret linear and quadratic graphs in context",
        description:
          "Connect intercepts, turning points, and gradients to contextual word problems.",
        strand: "Graphing & Modelling",
        approvedMethods: [
          "Identifying vertex via symmetry",
          "Substituting boundary values with units",
        ],
        prohibitedShortcuts: ["Unsubstantiated graphical estimates"],
      },
    });

    const chemObj1 = await prisma.curriculumObjective.create({
      data: {
        subjectId: mayaChem.id,
        code: "AS92023-A",
        title: "Balance chemical equations and explain conservation of mass",
        description:
          "Balance word and symbol equations for acid-base and precipitation reactions.",
        strand: "Chemical Reactions",
        approvedMethods: [
          "Atom inventory table for reactants and products",
          "Adjusting stoichiometric coefficients only (never subscripts)",
        ],
        prohibitedShortcuts: ["Altering chemical formula subscripts"],
      },
    });

    const engObj1 = await prisma.curriculumObjective.create({
      data: {
        subjectId: mayaEnglish.id,
        code: "AS91925-A",
        title: "Integrate textual evidence using structured analytical paragraphs",
        description:
          "Construct clear topic sentences, embed brief quotations, and analyse authorial intent.",
        strand: "Written Text Analysis",
        approvedMethods: [
          "Claim-Evidence-Technique-Impact paragraph structure",
          "Linking techniques back to the essay prompt",
        ],
        prohibitedShortcuts: ["Ghost-writing full student essay paragraphs"],
      },
    });

    await prisma.teacherInstruction.createMany({
      data: [
        {
          studentProfileId: mayaProfile.id,
          subjectId: mayaMath.id,
          title: "Show factor-grouping steps for non-monic quadratics",
          instructionText:
            "Students must show the ac-product split and common-factor grouping before stating solutions. Do not skip directly to the quadratic formula in Unit 2.",
          approvedMethods: ["ac-method grouping", "verification by expansion"],
          assessmentCriteria: [
            "Clear intermediate algebraic lines",
            "Explicit solution check",
          ],
          verifiedByTeacherOrSchool: true,
        },
        {
          studentProfileId: mayaProfile.id,
          subjectId: mayaChem.id,
          title: "Always state ion charges when writing ionic formulae",
          instructionText:
            "Require students to confirm net neutral charge before balancing the full symbol equation.",
          approvedMethods: ["Ion charge cross-check", "Atom count table"],
          assessmentCriteria: [
            "Accurate subscripts",
            "Balanced stoichiometric coefficients",
          ],
          verifiedByTeacherOrSchool: true,
        },
      ],
    });

    await prisma.assessment.createMany({
      data: [
        {
          studentProfileId: mayaProfile.id,
          subjectId: mayaMath.id,
          title: "Algebraic Methods Internal Checkpoint",
          assessmentType: "Written Exam",
          dueDate: new Date("2026-12-22T09:00:00.000Z"),
          weightingPercent: 30,
          readinessScore: 0.72,
          status: AssessmentStatus.IN_PREPARATION,
          notes: "Focus on non-monic factorisation and contextual quadratic roots.",
        },
        {
          studentProfileId: mayaProfile.id,
          subjectId: mayaChem.id,
          title: "Chemical Reactions Practical & Written Report",
          assessmentType: "Lab Analysis",
          dueDate: new Date("2027-01-14T14:00:00.000Z"),
          weightingPercent: 25,
          readinessScore: 0.58,
          status: AssessmentStatus.UPCOMING,
          notes: "Practice balancing carbonate + acid symbol equations.",
        },
        {
          studentProfileId: mayaProfile.id,
          subjectId: mayaEnglish.id,
          title: "Unfamiliar Text Analytical Essay",
          assessmentType: "Timed Essay",
          dueDate: new Date("2027-01-21T10:30:00.000Z"),
          weightingPercent: 20,
          readinessScore: 0.81,
          status: AssessmentStatus.IN_PREPARATION,
          notes: "Keep quotations concise and focus on structural contrast.",
        },
      ],
    });

    await prisma.masteryEstimate.createMany({
      data: [
        {
          studentProfileId: mayaProfile.id,
          subjectId: mayaMath.id,
          objectiveId: mathObj1.id,
          masteryLevel: 0.74,
          confidenceInterval: 0.11,
          evidenceCount: 6,
          misconceptionNotes: [
            "Occasionally drops negative sign when grouping middle terms",
          ],
        },
        {
          studentProfileId: mayaProfile.id,
          subjectId: mayaMath.id,
          objectiveId: mathObj2.id,
          masteryLevel: 0.63,
          confidenceInterval: 0.14,
          evidenceCount: 4,
          misconceptionNotes: ["Confuses y-intercept with vertex on shifted parabolas"],
        },
        {
          studentProfileId: mayaProfile.id,
          subjectId: mayaChem.id,
          objectiveId: chemObj1.id,
          masteryLevel: 0.56,
          confidenceInterval: 0.16,
          evidenceCount: 3,
          misconceptionNotes: ["Tempted to change subscript on O2 instead of coefficient"],
        },
        {
          studentProfileId: mayaProfile.id,
          subjectId: mayaEnglish.id,
          objectiveId: engObj1.id,
          masteryLevel: 0.82,
          confidenceInterval: 0.09,
          evidenceCount: 5,
          misconceptionNotes: [],
        },
      ],
    });

    const mayaSession = await prisma.studySession.create({
      data: {
        studentProfileId: mayaProfile.id,
        subjectId: mayaMath.id,
        objectiveId: mathObj1.id,
        status: StudySessionStatus.COMPLETED,
        selectedStrategyKey: "worked-example-scaffolding",
        aiProviderId: "deterministic-mock-v1",
        safetyChecksPassed: true,
        safetyFlagsCount: 0,
        turnCount: 4,
        endedAt: new Date("2026-12-08T16:30:00.000Z"),
        summaryJson: {
          focus: "Factorising 2x^2 + 7x + 3 using grouping",
          outcomeSummary: "Solved 3 of 4 guided items with step verification",
        },
      },
    });

    await prisma.learningOutcome.createMany({
      data: [
        {
          studentProfileId: mayaProfile.id,
          subjectId: mayaMath.id,
          objectiveId: mathObj1.id,
          studySessionId: mayaSession.id,
          outcomeType: "GUIDED_PRACTICE",
          scoreNormalized: 0.78,
          confidenceBand: "MODERATE_HIGH",
          misconceptionTags: ["sign-error-grouping"],
          strategyKeyUsed: "worked-example-scaffolding",
        },
        {
          studentProfileId: mayaProfile.id,
          subjectId: mayaChem.id,
          objectiveId: chemObj1.id,
          outcomeType: "RETRIEVAL_CHECK",
          scoreNormalized: 0.6,
          confidenceBand: "DEVELOPING",
          misconceptionTags: ["subscript-vs-coefficient"],
          strategyKeyUsed: "contrasting-cases",
        },
      ],
    });

    await prisma.educationalResource.create({
      data: {
        studentProfileId: mayaProfile.id,
        subjectId: mayaMath.id,
        title: "Unit 2 Algebra Practice Sheet (Synthetic Sample).pdf",
        resourceType: "WORKSHEET",
        storageKey: `vault1/${mayaProfile.id}/synthetic-unit2-algebra.txt`,
        mimeType: "text/plain",
        byteSize: 2480,
        sha256Checksum: "synthetic-placeholder-sha256-unit2-algebra",
        provenance: "SYNTHETIC_SEED_PLACEHOLDER",
        trustLevel: ResourceTrustLevel.SCANNED_CURRICULUM_ALIGNED,
      },
    });

    // --- Leo's Subjects (Primary) ---
    const leoMath = await prisma.subject.create({
      data: {
        studentProfileId: leoProfile.id,
        name: "Key Stage 2 Mathematics",
        code: "UK-KS2-MATH",
        curriculumFramework: "UK National Curriculum (Key Stage 2)",
        educationalStage: EducationalStage.PRIMARY,
        targetLevel: "Expected Standard",
        accentToken: "forest",
      },
    });

    const leoObj = await prisma.curriculumObjective.create({
      data: {
        subjectId: leoMath.id,
        code: "KS2-FRAC-01",
        title: "Identify and compare equivalent fractions",
        description:
          "Recognise equivalent fractions using visual fraction walls and number lines.",
        strand: "Fractions",
        approvedMethods: ["Visual bar model", "Multiply numerator and denominator equally"],
        prohibitedShortcuts: ["Decimal calculator conversion"],
      },
    });

    await prisma.masteryEstimate.create({
      data: {
        studentProfileId: leoProfile.id,
        subjectId: leoMath.id,
        objectiveId: leoObj.id,
        masteryLevel: 0.68,
        confidenceInterval: 0.13,
        evidenceCount: 4,
        misconceptionNotes: ["Compares denominators without checking numerator size"],
      },
    });

    // --- Samira's Subjects (University — isolated from Maya/Leo/Claire) ---
    const samiraLinAlg = await prisma.subject.create({
      data: {
        studentProfileId: samiraProfile.id,
        name: "Linear Algebra II",
        code: "MATH2010",
        curriculumFramework: "Undergraduate STEM & Economics",
        educationalStage: EducationalStage.UNIVERSITY,
        targetLevel: "High Distinction",
        accentToken: "slate",
      },
    });

    const samiraObj = await prisma.curriculumObjective.create({
      data: {
        subjectId: samiraLinAlg.id,
        code: "MATH2010-EIG",
        title: "Compute eigenvalues and prove diagonalisability conditions",
        description:
          "Use characteristic polynomials and geometric vs algebraic multiplicity to establish diagonalisability.",
        strand: "Spectral Theory",
        approvedMethods: [
          "Characteristic polynomial det(A - lambda I) = 0",
          "Basis verification for eigenspaces",
        ],
        prohibitedShortcuts: ["Stating diagonalisability without checking geometric multiplicity"],
      },
    });

    await prisma.masteryEstimate.create({
      data: {
        studentProfileId: samiraProfile.id,
        subjectId: samiraLinAlg.id,
        objectiveId: samiraObj.id,
        masteryLevel: 0.84,
        confidenceInterval: 0.08,
        evidenceCount: 7,
        misconceptionNotes: [],
      },
    });

    await prisma.assessment.create({
      data: {
        studentProfileId: samiraProfile.id,
        subjectId: samiraLinAlg.id,
        title: "Spectral Decomposition Problem Set 4",
        assessmentType: "Proof Assignment",
        dueDate: new Date("2026-12-19T17:00:00.000Z"),
        weightingPercent: 15,
        readinessScore: 0.85,
        status: AssessmentStatus.IN_PREPARATION,
        notes: "Verify orthogonality of eigenvectors for symmetric matrices.",
      },
    });
  }

  // ==========================================================================
  // INITIAL AUDIT EVENT
  // ==========================================================================
  const auditCount = await prisma.auditEvent.count();
  if (auditCount === 0) {
    await prisma.auditEvent.create({
      data: {
        actorAccountId: adminAccount.id,
        actorRole: Role.ADMIN,
        vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
        action: "PHASE1_SYNTHETIC_SEED_INITIALISED",
        resourceType: "SYSTEM",
        outcome: AuditOutcome.ALLOWED,
        reason: "Initialised Phase 1 database with synthetic demonstration records only",
        metadataJson: {
          syntheticOnly: true,
          researchOptInDefault: false,
          vault2Rows: 0,
        },
      },
    });
  }

  console.log("Studdzi Phase 1 synthetic seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
