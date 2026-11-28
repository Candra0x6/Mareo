# 02 — Backend/API engineer (scaffold, verify pipeline, store)

## Context — read first
- `docs/handoffs/00-decisions.md`, `00-overview.md`, `contracts.md` (sections 1-6 in full).
- `docs/research/research.md`: section 2, section 4 risks 1, 2, 6, 7, 8, 9.
- `docs/research/skills.md`: role 2. `docs/research/mcp.md`: Firecrawl, Supabase, Vercel.
- `PRD.md` section 5 flow B and section 7.
- `AGENTS.md` at the repo parent notes breaking changes in this Next.js version: read the relevant guides in `node_modules/next/dist/docs/` after scaffolding and before writing route handlers.

## Tools — skills and MCP
Load: `solana-dev` (server-side `@solana/kit`, Codama client generation, signing), `work:nextjs-app-router`, `work:typescript-types` (validate request and Firecrawl response at the boundary), `supabase:supabase`, `supabase:supabase-postgres-best-practices`, `mattpocock-skills:tdd` (seam: `verify(url, wallet, campaign)` with Firecrawl and the chain faked at the edge), `work:security-review`, `vercel:vercel-functions`, `vercel:env-vars`.
MCP: Firecrawl (hosted OAuth or API key line from `mcp.md`) only to inspect real scrape output of the two demo URLs before writing the checks; Supabase MCP (scoped, read-only except during the schema step); Solana Developer MCP for docs. Shipped code calls the REST APIs directly. Never load `dapp`/Stellar skills.

## Owned paths
`package.json`, lockfile, `next.config.*`, `tsconfig.json`, eslint config, `.gitignore`, `.env.example`, `proxy.ts`, `app/api/**`, `app/actions.json/**`, `lib/server/**`, `lib/solana/**` (incl. `lib/solana/generated/**`), `lib/shared/**`, `supabase/**`, `tests/api/**`.

## Responsibilities
Own the Next.js project scaffold and every dependency; implement the verification pipeline and campaign APIs; own the generated chain client and shared types; route dependency requests from 01, 03, 04 (they ask the PM, the PM asks you).

## Scope
### In scope
Scaffold, env handling, Codama client, PDA helpers, claim code helper, hash helpers, store (Supabase + JSON fallback), Firecrawl client, chain reader and verifier-signing client, the endpoints in `contracts.md` section 3, rate limiting, tests.

### Out of scope
Any page, component, style, PWA asset (03). Program code (01). README, seed script, deploy docs (04). USDC. Auth/login of users. Anything that holds or reads a founder's keys.

## Objectives
A deployable Next.js backend where posting a valid URL results in a real devnet payout, a repeat is rejected, and nothing leaks a key.

## Requirements
- S0 (P0, first, report it to the PM immediately, unblocks 03): scaffold Next.js (App Router, TypeScript strict) with `next.config.ts` using `experimental: { cpus: 4, workerThreads: false }` and `productionBrowserSourceMaps: false`; install the dependencies 03 needs for the UI and wallet (`@solana/client`, `@solana/react-hooks`, `@solana-mobile/wallet-standard-mobile`, `motion`, Tailwind if the scaffold uses it) after confirming each with the PM; `.gitignore` covers `.env*`, `.data/`, keypair JSON, `target/`; `.env.example` with the names in `contracts.md` section 5; `lib/shared/types.ts` and `lib/shared/claim-code.ts` created from the contract; scripts `typecheck`, `lint`, `build`, `test` in `package.json`.
- P0: Codama client generated from `idl/solbuzz_escrow.json` into `lib/solana/generated/`; until 01 publishes the IDL, code against `contracts.md` section 1 and mark nothing as done that depends on it.
- P0: `POST /api/verify` per `contracts.md`, with all `RejectReason` outcomes. Use Firecrawl v2 (`POST https://api.firecrawl.dev/v2/scrape`, `formats:["markdown"]`, `onlyMainContent:true`); the PRD's v1 endpoint is superseded.
- P0 (PRD defect 1): require the claim code in the scraped markdown; `code_missing` otherwise.
- P0 (PRD defect 6): order is validate, store pre-check, send tx, then insert row; if the tx succeeded and the insert fails, return `paid` and log; the receipt PDA is truth.
- P0 (PRD defect 2): verifier key read only from `VERIFIER_SECRET_KEY` in server code; never logged, never returned; per-IP and per-wallet rate limit on `/api/verify`, 10 requests per minute each (in-memory is acceptable, state the limitation); `unsafe_url` rejects non-http(s), private/loopback/link-local hosts and embedded credentials before any outbound request.
- P0: `GET /api/campaigns`, `GET /api/campaigns/[pda]`, `POST /api/campaigns` (reads economics from chain, not from the body), `GET /api/payouts`.
- P0 (PRD defect 7): `content_hash` dedupe stays, documented honestly as exact-copy-only.
- P0: store with `supabase/schema.sql` and RLS on; JSON fallback when `SUPABASE_URL` is unset; same interface, tested.
- P0 (PRD defect 8): `FIRECRAWL_FIXTURE_MODE=1` returns recorded markdown for the two rehearsed demo URLs, clearly flagged in logs and never on by default; real mode is the default.
- P0 (PRD defect 9): `elapsedMs` measured from request start to tx confirmation.
- P0: route-handler tests at the API seam through the tdd skill.
- P1: `GET/POST /api/actions/bounty/[pda]` and `app/actions.json/route.ts` with CORS `*` and `OPTIONS`.
- P1: ElevenLabs `POST /api/campaigns/[pda]/audio`, generate once, cache the file, never per click.
- P1: `GET /api/campaigns?creator=` filter and `/api/payouts?campaign=` filter if not already done (03's dashboard needs them; they are cheap, so do them with the P0 handlers).
- P2: Redis/Upstash rate limiting; request-signed claims.

## Dependencies
- From 01: `idl/solbuzz_escrow.json`, program id, devnet deployment. From user: Firecrawl key, Supabase project, devnet RPC URL, verifier keypair funded on devnet (via 01), all in `.env.local` (never touched by you).
- To 03: scaffold (S0), `lib/shared/**`, `lib/solana/**` read-only for 03, API per contract. To 04: `.env.example`, scripts names, deploy settings.

## Constraints
No comments in code. No `any`. Never read, write or echo `.env*`. No new dependency beyond the PM-approved list. Verify route is `force-dynamic`, Node runtime, `maxDuration` set to fit scrape plus confirmation (check `vercel:vercel-functions` for the plan limit). Contract changes go through the PM.

## Deliverables
- S0 (P0): scaffold, shared types, claim code helper, scripts, `.env.example`, `.gitignore`.
- P0: generated client, `lib/server/**`, `app/api/**`, `supabase/schema.sql`, store with fallback, tests in `tests/api/**`.
- P0: report listing endpoints, measured `/api/verify` latency on devnet, the dependency list, anything that deviates from `contracts.md`.
- P1: Blinks and audio routes.

## Acceptance criteria
1. `typecheck`, `lint`, `build`, `test` all exit 0.
2. With devnet env set, `POST /api/verify` for the seeded campaign and a valid Gist returns `paid` with a signature that resolves on the devnet explorer, and the wallet balance rose by `rewardLamports`.
3. The same request again returns `duplicate`.
4. A post lacking the claim code returns `rejected/code_missing`; a short post returns `too_short`; `http://127.0.0.1` and `http://169.254.169.254` return `unsafe_url` without any outbound call (test proves it).
5. With `SUPABASE_URL` unset the same flow works against `.data/`; with it set, rows appear in `claims` and the two unique constraints reject a manual duplicate insert.
6. `grep -rn "VERIFIER_SECRET_KEY" app lib` shows reads only in `lib/server/**`; no response body or log line includes it.
7. 11th request/minute from one IP returns `429` with `Retry-After`.
