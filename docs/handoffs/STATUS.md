# Status
## Current step
Step 9 — all four roles have returned P0 and been PM-reviewed. Remaining work is blocked on the user (keys, rules). No P1 security pass (work:security) run yet.

## Done
- Research: docs/research/research.md, skills.md, mcp.md (2026-11-28)
- Handoffs: docs/handoffs/00-decisions.md, 00-overview.md, contracts.md, 01-04 (2026-11-28)

## Agents
- 01 program (general-purpose): returned. PM verified: 11 LiteSVM tests pass, IDL has 3 instructions/2 accounts/7 errors, program id Gw9HvRtTmDmTwgNvYFDQ3sxCX843GSYxWuoHmWfUX334, smoke claim finalized on devnet, no Rust comments. Anchor pinned =1.0.3 in Cargo (not Anchor.toml). P1 Surfpool and security-review skill not run (manual review only). Verifier pubkey BFnwLUCAKdUJN3Yv8Pcq2uDTC3QGXchWZjva7TuNuiGN, keypair at ~/.config/solbuzz/verifier.json.
- 02 backend (general-purpose, work:backend conventions): dispatched
- 02 backend (pass 1): returned. PM verified: typecheck, lint, 28 tests, build all exit 0; endpoints in route table. Deviation: no Codama, hand-written lib/solana/program.ts; no create/close encoders yet. Not verified: real paid tx, Firecrawl, Supabase, latency.
- 02 backend follow-up: returned. PM verified: create and claim txs finalized on devnet, demo wallet holds 0.05 SOL, 33 tests and typecheck pass. Campaign PDA 4qp7GXLPG5QEBgviMdjo8UZc2jtCto5PKrSLf8NRernj (in local .data store). Fixture-scrape latency 1070 ms (excludes Firecrawl). Duplicate step run by curl, script not re-run. Founder wallet has about 0.04 SOL left (devnet top-up needed for another 0.5 SOL campaign). Build exit code not confirmed by the agent; PM to re-run once frontend returns.
- 03 frontend (me:frontend): returned. PM verified: typecheck, lint, 33 tests, build exit 0; routes /, /campaigns/[pda], /launch, /dashboard, manifest present; no Artify strings, no code comments; 390px home screenshot matches the dark Artify look. Not verified by anyone: real claim in the UI, /launch wallet signing, Android MWA, Lighthouse. Requests: NEXT_PUBLIC_VERIFIER_ADDRESS env name; browser-safe lib/solana/program.ts.
- 02 backend fix: returned. PM verified: typecheck, 33 tests, build exit 0; no node:crypto in .next/static; NEXT_PUBLIC_VERIFIER_ADDRESS added to .env.example and contracts.md.
- 04 release (general-purpose): returned. PM verified: README, LICENSE, seed script, 4 demo docs, ci.yml exist; seed campaign 7GvR5TEdxEMVGsp9QKu21X92T8wzYX8YrGtpq8khnBqb holds 1.0016 SOL on devnet, create tx finalized; typecheck, lint, 33 tests, build exit 0. Not run: real Firecrawl rehearsal, Vercel deploy, public demo posts, CI workflow itself. Seed registration is only in the local gitignored .data store.
- 02 package.json cleanup (add seed script, drop dead codegen): dispatched.
- 04 release (general-purpose): waiting for 01, 02, 03 P0

## Review
Pending.

## Blocked on the user
Firecrawl key, Supabase project, Vercel login, devnet RPC URL (ElevenLabs key for P1 only); Solana Mobile PWA eligibility; hackathon rules. Fixture mode and the local JSON store cover the gaps meanwhile.
