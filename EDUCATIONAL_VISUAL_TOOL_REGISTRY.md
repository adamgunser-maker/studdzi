# Studdzi Educational Visual Tool Registry (Phase 6B)

- **Implementation:** `src/modules/visual-tools/tool-registry.ts`.
- **Strict Governance Enforced (`validateVisualToolRequest`):**
  - Allowlist of **14 Mathematics** and **8 English** structured component types only; arbitrary client-side code or unknown component types are hard-rejected.
  - Executable/XSS payload rejection (`<script`, `javascript:`, `eval(`, `onclick=`, `dangerouslySetInnerHTML`).
  - Independent mathematical correctness checks (fraction bar bounds, number-line `[min, max]` end-value bounds, long division `divisor × quotient + remainder === dividend` and `remainder < divisor`, triangle/rectangle interior angle sums `180°`/`360°`, linear equation solution balance `a·x + b === rhs`, coordinate grid bounds).
  - Completely decoupled from Studdzi's decorative brand still-life assets so educational diagrams remain accurate and portable regardless of future brand refinements.
