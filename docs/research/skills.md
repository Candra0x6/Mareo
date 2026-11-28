# Skills per role - SolBuzz

Written 2026-11-28. Skills are from the installed list. Each role loads only what is in its row; load order is top to bottom.

## Trap to avoid

`dapp` is the **Stellar** dApp skill (stellar-sdk, Freighter, Soroban). It does not apply to Solana. Do not load it, and do not load `soroban`, `deploy-stellar-mainnet` or `find-stellar-idea` either. Use `solana-dev` for everything Solana, including wallet connection.

## Roles (four, matching the PRD's architecture)

### 1. Program engineer (Anchor escrow)
| Skill | Why |
| :--- | :--- |
| `solana-dev` | Anchor 1.0 conventions, PDA and CPI patterns, LiteSVM/Mollusk/Surfpool testing, Codama client generation, security checklist (`references/security.md`, `references/testing.md`, `references/compatibility-matrix.md`) |
| `mattpocock-skills:tdd` | One failing test then minimum code, at one agreed seam: the instruction handlers through LiteSVM |
| `mattpocock-skills:diagnosing-bugs` | Only when a build or runtime error resists a first look (toolchain mismatches are common) |
| `work:security-review` | Final pass on the escrow: signer checks, arithmetic, close logic, seed design |

Local toolchain already present: anchor-cli 1.0.1, solana-cli 3.1.14, surfpool 1.2.0, rustc 1.99.1. No `avm`; do not install it unless the version needs to change. Prefix CLI calls with `NO_DNA=1` as `solana-dev` instructs.

### 2. Backend/API engineer (`/api/verify`, Supabase, Blinks)
| Skill | Why |
| :--- | :--- |
| `solana-dev` | Server-side `@solana/kit` client, building and signing the `claim_bounty` transaction, the generated Codama client |
| `work:nextjs-app-router` | Route handlers, caching rules (verify must never be cached), env access, Server Actions |
| `work:typescript-types` | Validate the request and Firecrawl response at the boundary; derive types from the IDL client and the Supabase schema |
| `supabase:supabase` | Schema, unique constraints, RLS, the local fallback decision |
| `supabase:supabase-postgres-best-practices` | Index and constraint choices for the hash tables |
| `mattpocock-skills:tdd` | Seam: `verify(url, wallet, campaign)` with Firecrawl and the chain faked at the edge |
| `work:security-review` | Rate limiting, verifier key handling, SSRF-style URL input, replay and double-claim races |
| `vercel:vercel-functions` | Function timeout and runtime settings for a scrape-then-sign request |
| `vercel:env-vars` | Where verifier key, Firecrawl and Supabase secrets live |
| `vercel:deploy` | Final deploy |

### 3. Frontend engineer (feed, launch form, claim modal, PWA)
| Skill | Why |
| :--- | :--- |
| `work:reuse-first` | Run before writing UI; the repo is empty so it mostly confirms what to scaffold once and reuse |
| `solana-dev` | framework-kit wallet connect (`@solana/client`, `@solana/react-hooks`), Wallet Standard, Mobile Wallet Adapter registration, transaction UX |
| `work:nextjs-app-router` | Server/client boundary; wallet code must stay client-only to avoid hydration mismatch |
| `work:react-components` | Card, modal, form primitives with composition over configuration |
| `work:typescript-types` | Props and form state as discriminated unions (idle, verifying, paid, duplicate, error) |
| `frontend-design:frontend-design` | Direction for the reskin so it does not read as the Artify template |
| `pixel-perfect` | Only if the user supplies a SolBuzz mockup; the current HTML has none of the screens |
| `imagegen-frontend` | Optional hero or campaign art if needed |
| `work:motion-react` | Optional: claim progress and payout confirmation motion (Motion 13) |
| `work:animation-qa` | Run before shipping any motion, especially on a mid-range Android phone |
| `modern-web-guidance:modern-web-guidance` | PWA manifest and install behaviour |
| `design-review:design-review` | Accessibility and responsive check at 390px before the demo |
| `vercel:react-best-practices` | Performance pass on the feed |

### 4. Release and demo engineer (README, video, submission)
| Skill | Why |
| :--- | :--- |
| `mattpocock-skills:writing-for-agents` | README that judges and agents can both follow |
| `work:security-review` | Last check that no secret or keypair is in the repo or the demo video |
| `vercel:deploy`, `vercel:status` | Ship and confirm the live URL |
| `vercel:verification` | End-to-end check against the deployed app, not localhost |
| `pixel-perfect`, `design-review:design-review` | Final visual check |

## Planner and reviewer (not implementers)
- `brainstorm-work` / `hackathon-pm` use `mattpocock-skills:grilling`, `:domain-modeling`, `:research`, `work:workflow`.
- Reviewers: `work:backend:reviewer`, `work:frontend:reviewer`, then `work:security` before submission (wallet, payment and API code is in scope for it).

## Skills not worth loading here
`work:*:rn-*`, `expo:*` (the plan is a PWA, not React Native), `awwwards-*`, `gsap-*` (motion budget is small), `zk-proofs`, `agentic-payments` (x402 style payments are not in the PRD), all Stellar skills, `supabase:*` beyond the two above.

## Missing skills worth considering (not installed)
- **Firecrawl skill/CLI:** Firecrawl publishes a plugin and Claude Code quickstart at https://docs.firecrawl.dev/quickstarts/claude-code.md and a plugin page at https://www.firecrawl.dev/plugins. Useful for the backend engineer to explore real scrape output while writing the checks. The REST call is simple enough that this is optional; the Firecrawl MCP in `mcp.md` covers the same need.
- **ElevenLabs skill:** only if P1 audio is attempted; the `claude.ai ElevenLabs` MCP connector already exists and needs authentication.
- **Solana Actions/Blinks:** no dedicated skill found; use the spec at https://solana.com/docs/advanced/actions and the `@solana/actions` package. Nothing to install.
- **Anchor 1.x security:** `solana-dev` covers the checklist; no extra skill needed.

Nothing was installed.
