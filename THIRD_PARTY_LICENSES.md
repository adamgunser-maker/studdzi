# Third-Party Licenses Audit (Phase 1)

This document lists all direct dependencies declared in `package.json` and installed in `node_modules` for Phase 1, verified directly from each package's `package.json` manifest.

## Summary

- **Total direct packages audited:** 22 (11 runtime dependencies, 11 devDependencies; upgraded to Prisma `7.10.1` + `@prisma/adapter-pg` + `pg` in Phase 3A)
- **License families present in direct dependencies:** MIT, Apache-2.0, BSD-3-Clause, ISC
- **Copyleft (GPL/LGPL/AGPL) dependencies:** None in direct dependencies
- **Paid / proprietary commercial SDK dependencies:** None

## Direct Dependency Inventory

| Package | Installed Version | License | Dependency Group | Role |
| --- | --- | --- | --- | --- |
| `@prisma/adapter-pg` | `7.10.1` | Apache-2.0 | runtime | Prisma 7 PostgreSQL driver adapter |
| `@prisma/client` | `7.10.1` | Apache-2.0 | runtime | PostgreSQL ORM runtime client |
| `bcryptjs` | `3.0.3` | BSD-3-Clause | runtime | Synthetic sandbox password hashing |
| `lucide-react` | `1.89.0` | ISC | runtime | UI icon set |
| `next` | `16.5.1` | MIT | runtime | Full-stack React framework |
| `pdf-lib` | `1.17.1` | MIT | runtime | Synthetic PDF fixture generation & inspection |
| `pg` | `8.23.1` | MIT | runtime | PostgreSQL client pool for Prisma 7 |
| `react` | `19.3.1` | MIT | runtime | UI library |
| `react-dom` | `19.3.1` | MIT | runtime | React DOM renderer |
| `unpdf` | `3.0.0` | MIT | runtime | Genuine local text extraction from text-based PDFs |
| `zod` | `4.6.7` | MIT | runtime | Runtime schema validation |
| `@tailwindcss/postcss` | `4.3.5` | MIT | dev | Tailwind CSS PostCSS plugin |
| `@types/bcryptjs` | `2.4.6` | MIT | dev | TypeScript definitions for bcryptjs |
| `@types/node` | `26.6.11` | MIT | dev | TypeScript definitions for Node.js |
| `@types/pg` | `8.23.1` | MIT | dev | TypeScript definitions for pg |
| `@types/react` | `19.3.3` | MIT | dev | TypeScript definitions for React |
| `@types/react-dom` | `19.3.0` | MIT | dev | TypeScript definitions for React DOM |
| `prisma` | `7.10.1` | Apache-2.0 | dev | Prisma CLI & migration engine |
| `tailwindcss` | `4.3.5` | MIT | dev | Utility-first CSS framework |
| `tsx` | `4.23.15` | MIT | dev | TypeScript script runner (seed & demo generator) |
| `typescript` | `7.0.2` | Apache-2.0 | dev | TypeScript compiler |
| `vitest` | `5.1.2` | MIT | dev | Automated test runner |

## Transitive Dependency Licence Audit (123 Installed Packages)

An automated scan of all direct and transitive packages in `node_modules/` identified the following licence distribution:

- **Permissive licences (120 packages):** MIT (93), Apache-2.0 (16), BSD-3-Clause (3), ISC (3), 0BSD (2), BSD-2-Clause (1), CC-BY-4.0 (1), BlueOak-1.0.0 (1).
- **Weak copyleft / reviewable transitive licences (3 packages):**
  - `lightningcss@1.33.0` and `lightningcss-linux-x64-gnu@1.33.0` — **MPL-2.0** (file-level weak copyleft; build-time CSS toolchain pulled in by Tailwind CSS 4).
  - `@img/sharp-libvips-linux-x64@1.3.5` — **LGPL-3.0-or-later** (dynamically linked native image library pulled in as an optional dependency for Next.js image optimisation; no source modification is performed).

## Security Vulnerability Audit (`npm audit`)

- **Controlled Prisma 7 Migration Result:** Upgrading from `prisma@6.19.3` to `prisma@7.10.1` + `@prisma/adapter-pg` + `pg` resolved the `deepmerge-ts <8.0.0` advisory (`GHSA-ggr8-5vv4-36mx`).
- **Remaining Upstream Advisory (`3 high` reported by `npm audit`):** `effect <=3.22.0` (`GHSA-7589-6fvf-x4pw`, ReDoS in `Schema.TemplateLiteral`) remains upstream inside `prisma@7.10.1` -> `@prisma/config` (CLI configuration loader only; not imported by `@prisma/client` or runtime Next.js routes). Running `npm audit fix --force` would downgrade to `prisma@6.12.0` (breaking change) and was intentionally not run.

## Ongoing Governance

- Transitive dependency SBOM generation and automated licence compliance scanning (e.g., `license-checker` / CycloneDX in CI) should be added in Phase 2 prior to commercial release.
- This inventory is an engineering audit and does not replace legal counsel review for commercial distribution or M&A due diligence.
