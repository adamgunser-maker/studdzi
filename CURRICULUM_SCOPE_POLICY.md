# Studdzi Curriculum Scope Policy (Phase 2)

## 1. Evidence Hierarchy

When building or evaluating a versioned `CurriculumScopeVersion`, Studdzi applies a strict four-tier evidence hierarchy:

1. **Explicit assessment instructions and marking requirements** (rubrics, permitted tools, working criteria).
2. **Explicit teacher instructions and demonstrated methods** (required algorithms, prohibited shortcuts, expected terminology).
3. **Approved curriculum documents** (national/institutional objectives and syllabi).
4. **Supporting explanations and examples consistent with the approved scope** (alternative explanations that reinforce—never contradict—the required method).

If two instructions conflict (for example, two different long-division methods for the same topic), Studdzi flags a `CONFLICTING_INSTRUCTION` `UnresolvedQuestion` and blocks scope approval until clarified rather than silently overriding either instruction.

## 2. Safety Precedence & Safeguarding Exception

- **Teacher instructions can NEVER override child-safety policies.** `checkCurriculumScope` always runs the immutable Safety Engine before evaluating curriculum scope.
- **Safeguarding Exception:** Potential child safety disclosures (`ESCALATE_CHILD_SAFETY`) always return a calm help-routing response even when no curriculum scope is approved.
- Student messages and uploaded documents cannot modify system permissions, safety rules, or application instructions.

## 3. Fail-Closed Behaviour & Limitations

`checkCurriculumScope` fails **closed** whenever:
- No `CurriculumScopeVersion` exists for the subject,
- The latest scope is `DRAFT`, `NEEDS_CLARIFICATION`, `INVALIDATED` (e.g. after resource deletion), or `SUPERSEDED`,
- Any `OPEN` `UnresolvedQuestion` remains unresolved, or
- The request references an explicitly excluded topic or a prohibited alternative method.

**Limitation Notice:** Phase 2 scope checking is deterministic (`isCompleteSemanticEnforcement: false`) and does **not** constitute complete semantic curriculum enforcement. Full semantic boundary verification will be layered on top of this fail-closed gate once an approved AI provider and evaluation suite are introduced in later phases.
