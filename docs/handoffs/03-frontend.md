# 03 — Frontend engineer (Next.js UI built from the Artify AI HTML)

You cannot ask the user questions. Everything you need is in this file, `contracts.md`, and the HTML file.

## Context — read first
- `docs/handoffs/00-decisions.md` (decision 3 is a confirmed user decision), `00-overview.md`, `contracts.md` (sections 2, 3, 6).
- `docs/research/research.md`: section 3 (Solana Mobile), section 4 risks 1 and 8, **section 5 (design inventory, embedded below)**.
- `docs/research/skills.md`: role 3. `docs/research/mcp.md`: Solana Developer MCP.
- The source of the look: `Artify AI (11_28_2026 9：47：45 PM).html` in the repo root (4.3 MB, SingleFile export of the Framer template "Artify AI"). Do not `cat` it whole; search it with `grep -o`/`rg` for the CSS values you need, and open it in headless Chrome for screenshots.
- `AGENTS.md` at the repo parent: this Next.js version has breaking changes; read the relevant guides in `node_modules/next/dist/docs/` before writing Next code.

## Tools — skills and MCP
Load in this order: `work:reuse-first` (inventory the scaffold and the HTML's patterns first), `pixel-perfect` (the HTML is the reference; measure it, then match it, and diff screenshots), `frontend-design:frontend-design` (extend the look consistently for screens the template lacks), `solana-dev` (framework-kit `@solana/client` + `@solana/react-hooks`, Wallet Standard, Mobile Wallet Adapter, transaction UX), `work:nextjs-app-router` (wallet code client-only), `work:react-components`, `work:typescript-types` (claim state as a discriminated union), `modern-web-guidance:modern-web-guidance` (PWA manifest), `work:motion-react` (optional, claim progress), `work:animation-qa` before shipping motion, `design-review:design-review` and `vercel:react-best-practices` for the final pass. `imagegen-frontend` only for optional campaign art, no template images. Do not load `dapp`, Stellar, `expo:*`, `awwwards-*`, `gsap-*`.
MCP: Solana Developer MCP for wallet and framework-kit docs if present. Figma MCP is not used: no Figma file exists.

## Owned paths
`app/**` except `app/api/**` and `app/actions.json/**`, `components/**`, `lib/client/**`, `styles/**`, `public/**`, `tests/ui/**`. You never edit `package.json`, lockfile, `next.config.*`, `lib/shared/**`, `lib/solana/**`: ask the PM.

## Responsibilities
Build every SolBuzz screen from the Artify look and wire them to the APIs and the program through the contracts. Make the demo path work at 390px on Android Chrome.

## Scope
### In scope
Design tokens as CSS variables, shared chrome, landing, campaign feed, campaign detail, claim bottom sheet, launch form, founder dashboard, wallet connect, PWA manifest and icons, states (loading, empty, error, duplicate, paid).

### Out of scope
API routes and server logic (02). Program (01). Seed script, README, deploy (04). Copying the template's images, copy or Framer runtime. A native Solana Mobile build. Pricing page (not needed).

## Objectives
SolBuzz looks like the Artify template (dark premium, blue-violet glow, Instrument Serif accent, 25px glass cards, pill buttons) and the whole claim flow is usable one-handed on a phone.

## Design-system inventory (embedded verbatim from research section 5; measured from the HTML's CSS)

**Source:** `Artify AI (11_28_2026 9：47：45 PM).html`, SingleFile of https://artify.framer.wiki/ (Framer 5351ffe). About 8 `<style>` blocks, 104 `<img>`, 91 `<svg>`, 96 inlined AVIF and 96 SVG data URIs.

Screens/sections top to bottom: Nav (Home, Features, Gallery, Pricing, CTA) -> Hero ("Generate Stunning AI Images", subline, "Available on iOS" button, image ticker) -> Features (three cards: High-Resolution Downloads, Smart Adjustments, Style Options) -> Gallery ("Get Inspired", "discover More" link, ticker of 104 images) -> How it works (three numbered steps with a mobile mockup) -> CTA band -> Pricing (Basic Free, Pro $9.99, feature lists) -> Get the app block -> Footer (Quick Links, Contact Us, Legal, socials, credit line).

Tokens:
- Surface: page black `rgb(0,0,0)`; near-black `rgb(4,7,10)`; panel `rgb(19,23,28)`; raised `rgb(39,46,53)`; one `rgb(28,28,28)` fill.
- Text: white `#fff`; white at 0.7, 0.6, 0.5, 0.4 alpha for secondary and tertiary.
- Borders/fills: white at 0.1 (borders), 0.05 and 0.02 (card fills).
- Accent blue: `rgb(92,168,255)` primary, `rgb(163,206,255)` light, `rgb(82,162,237)`, `#41a9ff`, tint `rgba(0,140,255,0.1)`, glow `rgba(111,190,255,0.3)`.
- Gradients: radial `#42aaff -> #c572ee` (blue to violet); radial glow `#258bff`; black top/bottom fades over imagery; blurred "Color Blur" blob behind the hero.
- Type: Inter (UI; 400/500/600/700, mostly 400/500) and Instrument Serif (display, normal and italic, 400). Geist declared (500-700), barely used. Display sizes 86, 70, 62, 55, 48 px; body 28/16/13 px. Heading line-height 100%, body 150-170%. Heading letter-spacing -0.05em to -0.02em.
- Radius: 25px (cards, 69 uses), 100px (pills and buttons, 24 uses), 40px (large panels), 10px, 50%.
- Effects: `backdrop-filter: blur(24px)` on nav and cards, one blur(60px); Lenis smooth scroll class on `<html>`; hover only under `(pointer:fine)`.
- Breakpoints: <=809 mobile, 810-1199 tablet, >=1200 desktop.
- Component names worth keeping: Blue Button With/Without Icon, Social Button, Contact Link, Hero Ticker Image, Card Image, Mobile Wrap, Icon Container.

Licensing: purchased template. Recreate tokens and structure; never ship its images or text.

Step zero (P0): verify these numbers against the HTML yourself with `rg -o` on the CSS (colors, `border-radius`, `backdrop-filter`, `font-size`), write the confirmed values into `styles/tokens.css`, and record any value you corrected in your report. Then take a headless-Chrome screenshot of each template section at 390px and 1440px into a scratch directory outside the repo to diff against.

## Screen mapping (each SolBuzz screen onto existing template pieces)

| SolBuzz screen | Route | Built from | New composition needed |
|---|---|---|---|
| Landing | `/` top | Nav + Hero (headline with Instrument Serif italic accent word, subline, blue pill CTA "Browse campaigns", blurred blob) + Features (3 cards: Escrow on-chain / Verified in seconds / Paid instantly) + How it works (3 numbered steps: Lock SOL, Publish, Get paid, with Mobile Wrap showing the claim sheet) + CTA band + Footer | Replace image ticker with recent-payouts ticker (tx links) fed by `GET /api/payouts` (P1; static placeholder row is P0) |
| Campaign list | `/` below hero, anchor `#campaigns` | Gallery section layout ("Get Inspired" -> "Live campaigns"), Features card shell (25px, white 0.1 border, 0.02 fill, blur 24) | Campaign card: title, domain chip, reward and remaining pool, progress of pool, claims count, "Claim" pill; empty and loading skeleton states |
| Campaign detail | `/campaigns/[pda]` | Hero layout scaled down + Features card shell + Pricing card layout reused for reward/pool summary | Pitch, requirements checklist (keyword, domain link, min words, claim code), recent claims list, audio button (P1) |
| Claim | bottom sheet on card and detail | Mobile Wrap mockup frame + blue pill button + raised panel `rgb(39,46,53)` | Wallet field, claim code display with copy, URL field, progress stepper (scraping, checking, paying, paid), result states: paid (snippet, word count, explorer link), duplicate blocked, each `RejectReason` message |
| Campaign create | `/launch` | CTA band and Pricing card shell as the form container, blue pill primary button | Form (title, pitch, domain, keyword, reward, pool, min words) with validation, wallet connect gate, signing state, success state that links to the new campaign. Domain and keyword inputs must show the claim-code rule |
| Dashboard | `/dashboard` (P1) | Features cards for stat tiles, Pricing list layout for the campaign table | Founder's campaigns (`GET /api/campaigns?creator=`), remaining pool, claims, close-campaign action (signs `close_campaign`), payouts list |
| Wallet chip | header | Nav + Social Button shape | Connect button, address chip, disconnect menu |

Template sections not used: Pricing plans and Get the app block (remove, do not leave Artify copy anywhere). All copy is SolBuzz copy written by you in English.

## Requirements
- P0: `styles/tokens.css` with verified tokens; Inter and Instrument Serif via `next/font`; shared header, footer and buttons in `components/**` (name them after the template components above where they map).
- P0: Landing + campaign feed on `/` from `GET /api/campaigns`; the card shows `remainingLamports` converted to SOL with exact decimal handling on strings (no float math on lamports).
- P0: Claim sheet implementing the full state machine with a discriminated union (idle, entering, verifying with sub-step, paid, duplicate, rejected, error) calling `POST /api/verify`; shows `SB-` claim code from `claimCode(wallet)` imported from `lib/shared/claim-code.ts` (PRD defect 1: the user must be told to include it in the post).
- P0: Paid state shows snippet, word count, `elapsedMs`, and an explorer link opening in a new tab (`rel="noreferrer"`); Duplicate state is visually distinct and clear.
- P0: `/launch` form builds and signs `create_campaign` with the generated client in `lib/solana/generated/` through framework-kit, waits for confirmation, then calls `POST /api/campaigns`; handles wallet rejection and insufficient balance with readable errors.
- P0: Wallet connect with Wallet Standard discovery and Mobile Wallet Adapter registered through `@solana-mobile/wallet-standard-mobile`; wallet code lives in client leaves only (hydration safe). Creator claim does not require connecting (address can be pasted); connect only autofills.
- P0: Layout works at 390px first, then 810 and 1200+ per the template breakpoints; tap targets at least 44px; focus-visible rings; no horizontal scroll at 390px.
- P0: `app/manifest.ts` or `public/manifest.webmanifest`, icons 192/512 created by you (SolBuzz mark, not the template's), `display: standalone`, theme color black.
- P1: `/campaigns/[pda]` detail page, dashboard with close-campaign, payouts ticker, audio-pitch button (plays `audioUrl`, hidden when null).
- P1: motion: card entrance and claim progress with Motion 13, all behind `prefers-reduced-motion`; the template's Lenis smooth scroll only if it does not cost mobile performance.
- P1: `design-review` accessibility and responsive pass; `work:animation-qa` pass.
- P2: Blink share button copying the Actions URL; offline shell.

## Dependencies
- Needs 02's S0 scaffold before starting (do not scaffold yourself). Until 02's endpoints are live, build against the `contracts.md` types with a typed mock in `lib/client/mock/**` that is deleted once the real API works. Needs 01's IDL via 02's generated client for `/launch`.
- Provides to 04: finished routes for screenshots and the demo.

## Constraints
No comments in code. TypeScript strict, no `any`. Server Components default; `use client` only on leaves (wallet button, sheet, forms), never on a layout or page. Every animation respects `prefers-reduced-motion`. No new dependency without PM approval. Never read `.env*`. No template images or text. Standing rules in `00-overview.md` apply.

## Deliverables
- P0: `styles/tokens.css`, shared components, `/`, `/launch`, claim sheet, wallet integration, PWA manifest and icons.
- P0: a short report: corrected token values, mock removal status, screenshots path (outside repo), anything needing a dependency.
- P1: detail, dashboard, ticker, audio button, motion, a11y pass.

## Acceptance criteria
1. `typecheck`, `lint`, `build` exit 0 (run through the project's scripts).
2. At 390px and 1440px headless screenshots of `/` show: black page, Inter + Instrument Serif italic accent in the hero, 25px glass cards with a white 0.1 border, a blue pill CTA, the blurred blob; no Artify text or images anywhere (`rg -i "artify|hossein" app components public` returns nothing).
3. Computed styles match the verified tokens (spot check: card `border-radius` 25px, button 100px, card `backdrop-filter` blur(24px)).
4. Demo path steps 1-6 work against the live API on devnet in Android Chrome (or Chrome device emulation at 390px if no device): paid state with a working explorer link, then duplicate state on repeat.
5. `/launch` creates a campaign on devnet, which then appears in the feed.
6. No horizontal scroll at 390px; Lighthouse PWA installability passes (manifest, icons, https on deploy).
7. With `prefers-reduced-motion: reduce` emulated, no transform or opacity animation runs.
8. No float arithmetic on lamports (`rg "Number\(.*lamports" components app` shows only display conversion helpers in `lib/client/`).
