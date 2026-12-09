# Third-Party Licenses Audit (Phase 1)

This document lists all direct dependencies declared in `package.json` and installed in `node_modules` for Phase 1, verified directly from each package's `package.json` manifest.

## Summary

- **Total direct packages audited:** 17
- **License families present:** MIT, Apache-2.0, BSD-3-Clause, ISC
- **Copyleft (GPL/LGPL/AGPL) dependencies:** None detected in direct dependencies
- **Paid / proprietary commercial SDK dependencies:** None

## Direct Dependency Inventory

| Package | Installed Version | License | Role |
| --- | --- | --- | --- |
| `@prisma/client` | `6.19.3` | Apache-2.0 | PostgreSQL ORM runtime client |
| `@tailwindcss/postcss` | `4.3.5` | MIT | Tailwind CSS PostCSS plugin |
| `@types/bcryptjs` | `2.4.6` | MIT | TypeScript definitions for bcryptjs |
| `@types/node` | `26.6.11` | MIT | TypeScript definitions for Node.js |
| `@types/react` | `19.3.3` | MIT | TypeScript definitions for React |
| `@types/react-dom` | `19.3.0` | MIT | TypeScript definitions for React DOM |
| `bcryptjs` | `3.0.3` | BSD-3-Clause | Synthetic sandbox password hashing |
| `lucide-react` | `1.89.0` | ISC | UI icon set |
| `next` | `16.5.1` | MIT | Full-stack React framework |
| `prisma` | `6.19.3` | Apache-2.0 | Prisma CLI & migration engine |
| `react` | `19.3.1` | MIT | UI library |
| `react-dom` | `19.3.1` | MIT | React DOM renderer |
| `tailwindcss` | `4.3.5` | MIT | Utility-first CSS framework |
| `tsx` | `4.23.15` | MIT | TypeScript script runner (seed) |
| `typescript` | `7.0.2` | Apache-2.0 | TypeScript compiler |
| `vitest` | `5.1.2` | MIT | Automated test runner |
| `zod` | `4.6.7` | MIT | Runtime schema validation |

## Ongoing Governance

- Transitive dependency SBOM generation and automated licence compliance scanning (e.g., `license-checker` / CycloneDX in CI) should be added in Phase 2 prior to commercial release.
- This inventory is an engineering audit and does not replace legal counsel review for commercial distribution or M&A due diligence.
