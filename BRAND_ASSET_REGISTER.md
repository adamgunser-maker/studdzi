# Studdzi Phase 6B.2 — Complete Creative Asset Inventory & Register

Source package: `Studdzi-Production-Handover.zip` (41 files inspected, 0 corrupted, 0 missing).

## Authoritative Design Tokens (Section 3 Discrepancy Note)
- **Authoritative tokens applied:** Electric Blue `#079CF5`, Lemon Yellow `#FBE34D`, Bubblegum Pink `#F5B9D3`, Tomato Red `#FF382C`, Turquoise `#40C9C6`, Warm Off-white `#F8F5ED`, Black `#111111`.
- **Minor discrepancy flagged (not silently ignored):** `brand/tokens.json` inside the zip lists `"turquoise": "#43C8C6"` and `"paper": "#F5F1E8"`, whereas Section 3 of the Phase 6B.2 prompt specifies Turquoise `#40C9C6` and Warm Off-white `#F8F5ED` as authoritative. Section 3 values are applied across the app; `brand/tokens.json` values are recorded here for founder sign-off.
- **Typography:** `Instrument Serif` (editorial headlines), `Bricolage Grotesque` (bold graphic statements), `Inter` (body, navigation, controls, schoolwork) loaded via `next/font/google` (SIL Open Font License 1.1, self-hosted at build time). Final production font selection/licensing remains pending founder approval per `brand/TYPOGRAPHY.md`.

## 1. Production Artwork (Installed in `public/brand-assets/`)

| # | Package File | Installed Runtime Path | Type / Role | Format & Dimensions | Status |
|---|---|---|---|---|---|
| 1 | `brand/wordmark-02A.svg` | `public/brand-assets/wordmark-02A.svg` + inline exact path in `StuddziWordmark.tsx` | Approved 02A custom SVG wordmark (distinctive angled Z) | SVG `viewBox(0 0 628 132)`, 5,063 B | Installed verbatim (working master; optical refinement pending) |
| 2 | `photography/hero-object.png` | `public/brand-assets/hero-object.webp` | Curiosity — knotted yellow pencil (Marketing Hero & Student Home) | WebP (from 1536×1024 PNG), 65 KB | Installed & WebP-optimised |
| 3 | `photography/maths-object.png` | `public/brand-assets/maths-object.webp` | Mathematics — segmented orange (Marketing & Student Home Maths) | WebP (from 1536×1024 PNG), 133 KB | Installed & WebP-optimised |
| 4 | `photography/english-object.png` | `public/brand-assets/english-object.webp` | English — book taking flight (Marketing & Student Home English) | WebP (from 1536×1024 PNG), 112 KB | Installed & WebP-optimised |
| 5 | `photography/understanding.png` | `public/brand-assets/understanding.webp` | Understanding — tangled red cord (Conceptual editorial support) | WebP (from 1536×1024 PNG), 127 KB | Installed & WebP-optimised |
| 6 | `photography/discovery.png` | `public/brand-assets/discovery.webp` | Discovery — pencil-shaving question mark (Marketing Philosophy Poster) | WebP (from 1536×1024 PNG), 60 KB | Installed & WebP-optimised |
| 7 | `photography/progress.png` | `public/brand-assets/progress.webp` | Progress — staircase emerging from a book (Progress editorial support) | WebP (from 1536×1024 PNG), 112 KB | Installed & WebP-optimised |
| 8 | `character/master.png` | `public/brand-assets/character/master.webp` | Tutor character master artwork | WebP (from 1535×1025 PNG), 98 KB | Installed & WebP-optimised |
| 9–24 | `character/animations/*.webp` (8 animated + 8 static) | `public/brand-assets/character/*.webp` | 8 tutor states (`listening`, `thinking`, `understanding`, `explaining`, `encouraging`, `celebrating`, `reassuring`, `waiting`) + static reduced-motion fallbacks | 640×320 animated & static WebP | Installed (prototype state assets; wired with event playback + reduced motion) |
| 25 | `character/animations/manifest.json` | `public/brand-assets/character/manifest.json` | Frame timing & playback rules manifest | JSON, 3,267 B | Installed & applied in `TutorCharacter.tsx` |

## 2. Static Interface References & Specifications (Reference Only — Never Embedded as Flattened UI)

| # | Package File | Format & Dimensions | Intended Use | Status |
|---|---|---|---|---|
| 26 | `screens/01-marketing-desktop.png` | PNG 1440×2390 | Desktop Marketing Homepage visual reference | Inspected & mapped to `src/app/page.tsx` |
| 27 | `screens/02-marketing-mobile.png` | PNG 430×2350 | Mobile Marketing Homepage visual reference | Inspected & mapped to `src/app/page.tsx` |
| 28 | `screens/03-student-desktop.png` | PNG 1440×1160 | Desktop Student Homepage visual reference | Inspected & mapped to `src/app/dashboard/page.tsx` |
| 29 | `screens/04-student-mobile.png` | PNG 440×1580 | Mobile Student Homepage visual reference | Inspected & mapped to `src/app/dashboard/page.tsx` |
| 30 | `screens/05-tutor-practice.png` | PNG 1672×941 | Tutor Practice ("Have a go.") visual reference | Inspected & mapped to `src/app/study/page.tsx` |
| 31 | `screens/06-maths.png` | PNG 1672×941 | Maths ("Understand.") visual reference | Inspected & mapped to `InteractiveMathsWorkspace.tsx` |
| 32 | `screens/07-english.png` | PNG 1672×941 | English ("Read & explore.") visual reference | Inspected & mapped to `InteractiveEnglishWorkspace.tsx` |
| 33 | `screens/08-upload.png` | PNG 1672×941 | Turquoise Schoolwork Upload visual reference | Inspected & mapped to `src/app/resources/page.tsx` |
| 34 | `screens/09-progress.png` | PNG 1671×941 | Tomato Red Student Progress visual reference | Inspected & mapped to `src/app/progress/page.tsx` (square panels, no lavender) |
| 35 | `character/expressions-reference.png` | PNG 1672×941 | 8-state expression reference board (not cropped into sprites) | Inspected; reference only |
| 36 | `brand/wordmark-preview.png` | PNG 900×189 | Wordmark visual preview | Inspected; reference only |
| 37–41 | `README.md`, `REPLIT-PROMPT.md`, `brand/tokens.json`, `brand/TYPOGRAPHY.md`, `character/animations/README.md` | Markdown / JSON | Specifications & governance rules | Inspected & followed |
