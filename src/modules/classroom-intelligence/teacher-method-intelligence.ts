import type { EvidenceOrigin } from "@prisma/client";

/**
 * MODULE: Teacher-Method Intelligence & Provider-Independent Semantic Analysis
 * ============================================================================
 * Distinguishes:
 * - What a student is expected to know (learning objectives)
 * - What method the teacher expects (ApprovedTeachingMethod)
 * - What terminology the teacher expects (SubjectTerminology)
 * - What working or evidence the student must provide
 * - How answers are assessed (MarkingRubric)
 * - Worked examples (WorkedExample)
 * - Ambiguities or conflicting instructions (UnresolvedQuestion)
 *
 * Phase 2 uses deterministic rule-based extraction over extracted page text.
 * Future phases can plug in an approved AI semantic analyzer behind
 * `SemanticClassroomAnalyzer` without changing downstream data models.
 */

export interface ExtractedObjectiveCandidate {
  code: string;
  title: string;
  description: string;
  strand: string;
  pageNumber: number;
  excerpt: string;
  origin: EvidenceOrigin;
  confidenceScore: number;
}

export interface ExtractedMethodCandidate {
  topicName: string;
  methodName: string;
  methodDescription: string;
  requiredWorkingSteps: string[];
  prohibitedAlternatives: string[];
  pageNumber: number;
  excerpt: string;
  origin: EvidenceOrigin;
  confidenceScore: number;
}

export interface ExtractedTerminologyCandidate {
  term: string;
  expectedDefinition: string;
  usageNotes: string;
  pageNumber: number;
  excerpt: string;
  origin: EvidenceOrigin;
}

export interface ExtractedRubricCandidate {
  title: string;
  criteria: Array<{ criterion: string; marks: string; workingRequired: string }>;
  totalMarks: number | null;
  pageNumber: number;
  excerpt: string;
  origin: EvidenceOrigin;
}

export interface ExtractedWorkedExampleCandidate {
  topicName: string;
  problemStatement: string;
  workedSteps: string[];
  methodName: string | null;
  pageNumber: number;
  origin: EvidenceOrigin;
}

export interface ExtractedAmbiguityCandidate {
  category:
    | "AMBIGUOUS_METHOD"
    | "CONFLICTING_INSTRUCTION"
    | "INCOMPLETE_SOURCE"
    | "TERMINOLOGY_CLARIFICATION";
  questionText: string;
  conflictingOptions: string[];
  pageNumber: number;
  excerpt: string;
}

export interface SemanticClassroomAnalysisResult {
  analyzerId: string;
  isDeterministicPhase2: boolean;
  objectives: ExtractedObjectiveCandidate[];
  methods: ExtractedMethodCandidate[];
  terminology: ExtractedTerminologyCandidate[];
  rubrics: ExtractedRubricCandidate[];
  workedExamples: ExtractedWorkedExampleCandidate[];
  unresolvedQuestions: ExtractedAmbiguityCandidate[];
}

export interface SemanticClassroomAnalyzer {
  readonly analyzerId: string;
  readonly isDeterministicPhase2: boolean;
  analyzePages(
    pages: Array<{ pageNumber: number; text: string }>
  ): SemanticClassroomAnalysisResult;
}

export class DeterministicClassroomAnalyzer
  implements SemanticClassroomAnalyzer
{
  public readonly analyzerId = "deterministic-classroom-analyzer-v1";
  public readonly isDeterministicPhase2 = true;

  analyzePages(
    pages: Array<{ pageNumber: number; text: string }>
  ): SemanticClassroomAnalysisResult {
    const objectives: ExtractedObjectiveCandidate[] = [];
    const methods: ExtractedMethodCandidate[] = [];
    const terminology: ExtractedTerminologyCandidate[] = [];
    const rubrics: ExtractedRubricCandidate[] = [];
    const workedExamples: ExtractedWorkedExampleCandidate[] = [];
    const unresolvedQuestions: ExtractedAmbiguityCandidate[] = [];

    const methodsByTopic = new Map<string, Set<string>>();

    for (const page of pages) {
      const lines = page.text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      let currentTopic = "General Curriculum";

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Track topic headings
        const topicMatch = line.match(
          /^(?:Topic|Section|Unit)\s*\d*\s*[:—-]\s*(.+)$/i
        );
        if (topicMatch) {
          currentTopic = topicMatch[1].trim();
        }

        // 1. Explicit Learning Objectives
        const objMatch = line.match(
          /^(?:Learning Objective|Objective|LO)\s*([A-Z0-9.-]*)\s*[:—-]\s*(.+)$/i
        );
        if (objMatch) {
          const code =
            objMatch[1]?.trim() ||
            `OBJ-P${page.pageNumber}-${objectives.length + 1}`;
          const title = objMatch[2].trim();
          objectives.push({
            code,
            title,
            description: `Extracted from page ${page.pageNumber}: ${title}`,
            strand: currentTopic,
            pageNumber: page.pageNumber,
            excerpt: line,
            origin: "EXPLICIT_SOURCE",
            confidenceScore: 0.94,
          });
        }

        // 2. Explicit Teacher Method Requirements
        const methodMatch = line.match(
          /^(?:Teacher Method|Required Method|Approved Method|Method Requirement)\s*[:—-]\s*(.+)$/i
        );
        if (methodMatch) {
          const methodName = methodMatch[1].trim();
          const requiredWorkingSteps: string[] = [];
          const prohibitedAlternatives: string[] = [];

          // Look ahead up to 5 lines for Required Working / Do Not Use
          for (let j = i + 1; j < Math.min(lines.length, i + 6); j++) {
            const nextLine = lines[j];
            const workMatch = nextLine.match(
              /^(?:Required Working|Working Required|Show Working)\s*[:—-]\s*(.+)$/i
            );
            if (workMatch) requiredWorkingSteps.push(workMatch[1].trim());

            const prohibMatch = nextLine.match(
              /^(?:Do Not Use|Prohibited Method|Avoid|Not Permitted)\s*[:—-]\s*(.+)$/i
            );
            if (prohibMatch) prohibitedAlternatives.push(prohibMatch[1].trim());
          }

          methods.push({
            topicName: currentTopic,
            methodName,
            methodDescription: `Explicit teacher requirement for ${currentTopic}: ${methodName}`,
            requiredWorkingSteps:
              requiredWorkingSteps.length > 0
                ? requiredWorkingSteps
                : ["Show all intermediate working steps clearly"],
            prohibitedAlternatives,
            pageNumber: page.pageNumber,
            excerpt: line,
            origin: "EXPLICIT_SOURCE",
            confidenceScore: 0.95,
          });

          const key = currentTopic.toLowerCase();
          if (!methodsByTopic.has(key)) methodsByTopic.set(key, new Set());
          methodsByTopic.get(key)!.add(methodName);
        }

        // 3. Subject-Specific Terminology
        const termMatch = line.match(
          /^(?:Key Term|Terminology|Required Term)\s*[:—-]\s*([^—:-]+?)\s*(?:—|:|-)\s*(.+)$/i
        );
        if (termMatch) {
          terminology.push({
            term: termMatch[1].trim(),
            expectedDefinition: termMatch[2].trim(),
            usageNotes: `Expected terminology for ${currentTopic}`,
            pageNumber: page.pageNumber,
            excerpt: line,
            origin: "EXPLICIT_SOURCE",
          });
        }

        // 4. Marking Rubrics & Assessment Criteria
        const rubricMatch = line.match(
          /^(?:Marking Rubric|Assessment Rubric|Marking Criteria)\s*[:—-]\s*(.+)$/i
        );
        if (rubricMatch) {
          const criteria: Array<{
            criterion: string;
            marks: string;
            workingRequired: string;
          }> = [];
          let totalMarks: number | null = null;
          for (let j = i + 1; j < Math.min(lines.length, i + 8); j++) {
            const cLine = lines[j];
            const totalM = cLine.match(/^Total Marks\s*[:—-]\s*(\d+)/i);
            if (totalM) {
              totalMarks = Number(totalM[1]);
              continue;
            }
            const critM = cLine.match(
              /^[-*•]\s*(.+?)\s*\((\d+\s*marks?)\)\s*(?:—|:|-)?\s*(.*)$/i
            );
            if (critM) {
              criteria.push({
                criterion: critM[1].trim(),
                marks: critM[2].trim(),
                workingRequired:
                  critM[3]?.trim() || "Working must be shown for full marks",
              });
            }
          }
          rubrics.push({
            title: rubricMatch[1].trim(),
            criteria,
            totalMarks,
            pageNumber: page.pageNumber,
            excerpt: line,
            origin: "EXPLICIT_SOURCE",
          });
        }

        // 5. Worked Examples
        const exMatch = line.match(/^Worked Example\s*[:—-]\s*(.+)$/i);
        if (exMatch) {
          const steps: string[] = [];
          for (let j = i + 1; j < Math.min(lines.length, i + 7); j++) {
            if (/^Step\s*\d+/i.test(lines[j])) {
              steps.push(lines[j]);
            }
          }
          workedExamples.push({
            topicName: currentTopic,
            problemStatement: exMatch[1].trim(),
            workedSteps: steps,
            methodName:
              methods.length > 0 ? methods[methods.length - 1].methodName : null,
            pageNumber: page.pageNumber,
            origin: "EXPLICIT_SOURCE",
          });
        }

        // 6. Ambiguous or Unclear Teacher Instructions
        const ambigMatch = line.match(
          /^(?:Teacher Note \(Unclear\)|Ambiguous Method|Clarification Needed)\s*[:—-]\s*(.+)$/i
        );
        if (ambigMatch) {
          unresolvedQuestions.push({
            category: "AMBIGUOUS_METHOD",
            questionText: `Teacher preference is unclear for ${currentTopic}: "${ambigMatch[1].trim()}". Which specific method should Studdzi enforce?`,
            conflictingOptions: [
              "Use the standard classroom method shown in worked examples",
              "Allow alternative mental or grid strategies with full working",
            ],
            pageNumber: page.pageNumber,
            excerpt: line,
          });
        } else if (
          /\b(use any method you like|either method may be acceptable|ask your teacher which method|tbc by teacher)\b/i.test(
            line
          )
        ) {
          unresolvedQuestions.push({
            category: "AMBIGUOUS_METHOD",
            questionText: `Source material on page ${page.pageNumber} (${currentTopic}) is ambiguous about the required method: "${line}". Please confirm the teacher's expected method.`,
            conflictingOptions: [
              "Enforce the explicit classroom algorithm",
              "Accept alternative valid methods when working is shown",
            ],
            pageNumber: page.pageNumber,
            excerpt: line,
          });
        }
      }
    }

    // 7. Detect conflicting teacher instructions for the same topic
    for (const [topicKey, methodSet] of methodsByTopic.entries()) {
      if (methodSet.size > 1) {
        const list = Array.from(methodSet);
        unresolvedQuestions.push({
          category: "CONFLICTING_INSTRUCTION",
          questionText: `Conflicting teacher methods detected for "${topicKey}": ${list.join(" vs ")}. Please clarify which method takes precedence for this assessment.`,
          conflictingOptions: list,
          pageNumber: pages[0]?.pageNumber ?? 1,
          excerpt: list.join(" / "),
        });
      }
    }

    // 8. Flag incomplete source if no objectives and no methods were found
    if (objectives.length === 0 && methods.length === 0 && pages.length > 0) {
      unresolvedQuestions.push({
        category: "INCOMPLETE_SOURCE",
        questionText:
          "No explicit learning objectives or teacher method instructions were detected in this resource. Please confirm the intended topics and required methods.",
        conflictingOptions: [],
        pageNumber: pages[0].pageNumber,
        excerpt: pages[0].text.slice(0, 140),
      });
    }

    return {
      analyzerId: this.analyzerId,
      isDeterministicPhase2: true,
      objectives,
      methods,
      terminology,
      rubrics,
      workedExamples,
      unresolvedQuestions,
    };
  }
}

export const classroomAnalyzer: SemanticClassroomAnalyzer =
  new DeterministicClassroomAnalyzer();
