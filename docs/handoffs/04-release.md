# 04 — Release and demo engineer (seed, deploy, README, video script)

## Context — read first
- `docs/handoffs/00-decisions.md`, `00-overview.md` (demo path), `contracts.md` (sections 3, 5, 7).
- `docs/research/research.md`: section 3 (Solana Mobile wording), section 4 risks 7, 8, 9.
- `docs/research/skills.md`: role 4. `docs/research/mcp.md`: Vercel MCP, keys list.
- `PRD.md` sections 8 and 9.

## Tools — skills and MCP
Load: `mattpocock-skills:writing-for-agents` (README), `work:security-review` (no secret or keypair in repo or video), `vercel:deploy`, `vercel:status`, `vercel:verification` (check the deployed app, not localhost), `design-review:design-review` and `pixel-perfect` for the final visual check, `vercel:env-vars`. MCP: Vercel (needs the user's OAuth via `/mcp`), Supabase read-only to confirm the schema is applied. Do not load Stellar skills.

## Owned paths
`README.md`, `scripts/**`, `docs/demo/**`, `.github/**`, `LICENSE`. Nothing else.

## Responsibilities
Make the product judgeable: deployed URL, seeded campaign, rehearsed demo URLs, README, demo script, submission checklist, final end-to-end verification.

## Scope
### In scope
Seed script, rehearsal of two real demo posts, deploy to Vercel, README, 2-3 minute demo video script and shot list, submission checklist, final secret scan.

### Out of scope
Feature code, program code, UI code (fix requests go to the PM, who routes them). Recording the video itself (a human does it; you supply script and checklist). Mainnet. Changing `package.json` (ask the PM: you may need a `seed` script entry, which 02 adds).

## Objectives
A judge opens the live URL on a phone, claims against the seeded campaign with a prepared post, sees the payout and the duplicate block, and can run the repo from the README.

## Requirements
- P0: `scripts/seed-campaign.ts` creating the seed campaign in `contracts.md` section 7 on devnet via the generated client and registering it through `POST /api/campaigns`; idempotent (detects an existing PDA); reads the founder keypair path from an argument, never from the repo.
- P0 (PRD defect 8): create two public demo posts (a GitHub Gist or README and a personal blog or Telegraph page) containing the keyword `Dev3pack`, a link to `https://hack.dev3pack.xyz`, at least 40 words, and the claim code of the demo wallet; confirm with the real Firecrawl path that each returns `paid` once. Record the URLs and wallet in `docs/demo/rehearsal.md` (public data only). Because a URL can be claimed once per campaign, document how to mint fresh posts or fresh campaigns for the recorded take.
- P0: deploy to Vercel with env vars set by the user; confirm `/api/verify` completes inside the function limit on the deployed URL.
- P0: `README.md`: what it is, architecture diagram (from PRD), run locally in under 10 commands, env var table (names only), devnet notes, how the claim code works, the two demo URLs and expected results, test commands, honest limitations: content hash catches exact copies only (risk 7), verifier is a trusted hot key on devnet (risk 2), scrape-dependent sources (risk 8), PWA via Mobile Wallet Adapter on Android Chrome only (no native Seeker build), and the **measured** claim latency from 02's report (risk 9, never "<2s" unless measured).
- P0: `docs/demo/video-script.md`: shot list mapped to the 7-step demo path with timings for a 2-3 minute video, plus the PRD 30-second cut.
- P0: final secret scan: no `.env*`, keypair JSON, API key patterns or private RPC URLs in the repo tree, README or script output (`rg` for key-like strings; report the command and result).
- P1: `docs/demo/submission-checklist.md` with the form fields the user confirms from https://hack.dev3pack.xyz/faq; Solana Mobile track notes if the user confirms PWA eligibility.
- P1: `.github/workflows/ci.yml` running `typecheck`, `lint`, `test` with no secrets.
- P2: Blink demo post; screenshots in README.

## Dependencies
Starts when 01, 02, 03 report P0. Needs from user: Vercel login, env vars set in Vercel, funded devnet founder wallet and demo wallet. Needs `package.json` script entries from 02 via the PM.

## Constraints
Never run `git commit`/`git push`/`git add -A`. Never read or echo `.env*` or keypairs. Devnet only. No comments in code. No claim in the README that the PM cannot verify from a run you performed.

## Deliverables
- P0: `scripts/seed-campaign.ts`, `docs/demo/rehearsal.md`, `docs/demo/video-script.md`, `README.md`, deployed URL, scan result.
- P1: submission checklist, CI workflow.
- Report: deployed URL, seeded campaign PDA, verified end-to-end run with signatures.

## Acceptance criteria
1. Deployed URL loads on a 390px viewport and lists the seeded campaign with the on-chain remaining pool.
2. Using `docs/demo/rehearsal.md`, a claim on the deployed app returns `paid` with an explorer link that resolves, and the same URL again returns `duplicate` (PM walks it).
3. README commands, followed literally on a clean clone, produce a running app (typecheck and build pass) without any secret in the repo.
4. The secret scan command is in the report and returns no matches.
5. `video-script.md` covers all six P0 demo steps within 3 minutes and contains the measured latency.
6. README limitations section lists the four risks named above.
