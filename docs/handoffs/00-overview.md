# 00 — Overview (SolBuzz)

Deadline: submission 29 Nov 2026. Today: 28 Nov. Everything is cut to the demo path. Read `00-decisions.md` and `contracts.md` before any role file.

## Roles

| # | Role | Agent type | File | Starts |
|---|---|---|---|---|
| 01 | Program engineer (Anchor escrow) | general-purpose | `01-program.md` | t0 |
| 02 | Backend/API engineer (scaffold, `/api/verify`, store, Blinks, audio) | `work:backend` | `02-backend.md` | t0 |
| 03 | Frontend engineer (feed, launch, claim modal, PWA) | `me:frontend` | `03-frontend.md` | when 02 reports S0 |
| 04 | Release and demo engineer (seed, deploy, README, video script) | general-purpose | `04-release.md` | when 01, 02, 03 report P0 |

Dependency graph: `01 ──► 02 (IDL, program id)`; `02(S0 scaffold) ──► 03`; `01+02+03 ──► 04`. 02 can write everything except the on-chain call against a stub of the IDL in `contracts.md` until 01 publishes `idl/solbuzz_escrow.json`.

## Demo path (defines P0)

1. Seeded campaign "Dev3pack Global Hackathon" is visible on `/` in a 390px mobile viewport: reward 0.05 SOL, remaining pool from chain.
2. Tap the card, the claim bottom sheet opens. Creator pastes the wallet address; the sheet shows the claim code `SB-xxxxxxxx`.
3. Creator pastes a published URL (Gist or blog) that contains the keyword, the target domain link and the code, then taps **Verify & Claim**.
4. Progress states run: scraping, checking, paying, paid. Result shows snippet, word count and a Solana Explorer (devnet) link.
5. Open the explorer link: the transfer is visible; the wallet balance is up by the reward.
6. Paste the same URL again: UI shows **Duplicate blocked**.
7. Founder path (shown briefly): connect wallet on `/launch`, create a campaign, sign, it appears on `/`.

Steps 1-6 are P0. Step 7 is P0 for the code path but the video may use the seeded campaign if devnet is flaky.

## Priority legend
P0 = on the demo path, works end to end. P1 = makes it credible. P2 = only if time remains. No role starts P1 while a P0 on the demo path is red.

## Repository layout and ownership (every path has exactly one owner)

| Path | Owner |
|---|---|
| `programs/**`, `Anchor.toml`, root `Cargo.toml`, `Cargo.lock`, `idl/**`, `tests/program/**` | 01 |
| `package.json`, lockfile, `next.config.*`, `tsconfig.json`, `eslint*`, `.gitignore`, `.env.example`, `middleware`/`proxy.ts`, `app/api/**`, `app/actions.json/**`, `lib/server/**`, `lib/solana/**` (including `lib/solana/generated/**`), `lib/shared/**`, `supabase/**`, `tests/api/**` | 02 |
| `app/**` except `app/api/**` and `app/actions.json/**`, `components/**`, `lib/client/**`, `styles/**`, `public/**`, `tests/ui/**` | 03 |
| `README.md`, `scripts/**`, `docs/demo/**`, `.github/**`, `LICENSE` | 04 |
| `docs/research/**`, `docs/handoffs/**` | PM |

Shared-file rule: a role that needs a dependency, config change or a file outside its paths asks the PM in its final report or mid-task message; the PM routes it to the owner. 03 and 04 never edit `package.json`; 02 never edits `components/**`.

## Shared standing rules (repeated in every role file)
English only. No comments in code. TypeScript strict: no `any`, `@ts-ignore` or non-null assertion to hide nullability. No new dependency without asking the PM (02 owns installs). Server Components by default, `use client` only on leaves. Every animation respects `prefers-reduced-motion`. Never read, write or echo `.env*` or any keypair. Never run `git commit`/`git push`/`git add -A`. Rust: no comments either (doc comments included).
Machine notes: builds run through shims capped at 4 cores; in `next.config.ts` set `experimental: { cpus: 4, workerThreads: false }` and `productionBrowserSourceMaps: false`. The repo `AGENTS.md` says this Next.js version has breaking changes: read the relevant guide in `node_modules/next/dist/docs/` before writing Next code.

## Research index (which role reads which)
| File | 01 | 02 | 03 | 04 |
|---|---|---|---|---|
| `research/research.md` section 2 stack | yes | yes | yes | yes |
| section 3 Solana Mobile | | | yes | yes |
| section 4 risks | yes (3,4,5,10) | yes (1,2,6,7,8) | yes (1,8) | yes (7,8,9) |
| section 5 design tokens (UI is built from the Artify HTML, confirmed user decision) | | | yes | yes (final visual check) |
| `research/skills.md` | own role | own role | own role | own role |
| `research/mcp.md` | Solana MCP | Firecrawl, Supabase | Solana MCP | Vercel |

## Review plan (PM, after each role reports)
PM reads files, runs the project's `typecheck`, `lint`, `build`, `test`, then walks the demo path before any P1. Reviewers: `work:backend:reviewer`, `work:frontend:reviewer`, then `work:security` once before submission.
