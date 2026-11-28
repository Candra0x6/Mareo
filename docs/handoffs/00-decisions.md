# 00 — Decisions (SolBuzz, 28 Nov 2026)

Resolves the open questions in `docs/research/research.md` section 6. Defaults below are what every role builds against. Items marked **ASK USER** block something real.

## Resolved with a default (override only by telling the PM)

| # | Question | Default | Reason |
|---|---|---|---|
| 4 | Devnet or mainnet | **Devnet only.** Cluster is an env var, never hard-coded. | One day left, no real funds at risk, verifier is a hot key. |
| 6 | Proof of authorship | **Adopted.** Claim code = `SB-` + first 8 base58 chars of the claimant wallet. The post must contain it verbatim. | Research risk 1: without it anyone can claim someone else's post. |
| 7 | SOL or USDC | **SOL only.** USDC/Token-2022 is P2 and not built. | PRD P2. |
| 8 | ElevenLabs | **P1, server-side API call, cached per campaign.** Cut first if time is short. | PRD P1, no effect on the demo path. |
| 3 | Visual direction | **CONFIRMED USER DECISION (28 Nov): the UI is built from the existing Artify AI HTML export.** Reskin and reuse its design language, layout, components and tokens for the SolBuzz screens (landing, campaign create, campaign list/detail, claim, dashboard). It is no longer "style reference only". Screens the template lacks are composed from its existing pieces. Guardrail kept from research section 5: the file is a purchased Framer template, so rebuild the look in Next.js from its measured tokens and section patterns; do not ship its inlined images, copy or Framer runtime, and do not port its DOM. | User instruction; research section 5 gives the measured tokens and the section map. |
| 9 | Team split | **Four roles, Program and Backend run in parallel from t0, Frontend starts when Backend's scaffold step S0 is reported, Release last.** | Dependencies in `00-overview.md`. |
| 10 | Demo sources | **A public GitHub Gist/README and a personal blog page (or Telegraph/Write.as page), both rehearsed.** X, Medium and Substack are not used. | Research risk 8. |
| 11 | Submission | **Public repo, README, 2-3 min video (PRD).** Form fields are confirmed by the user at https://hack.dev3pack.xyz/faq. | FAQ did not load during research. |
| — | Firecrawl API version | **v2:** `POST https://api.firecrawl.dev/v2/scrape`, `formats:["markdown"]`, `onlyMainContent:true`. PRD's `/v1/scrape` is superseded. | Research section 2. |
| — | PDA seed | `campaign_id` is a **`u64`** (LE bytes in the seed), not a String. | Research risk 3 (32-byte seed cap). |
| — | Vault | Lamports are held **in the Campaign PDA itself** (program-owned), tracked by `remaining_lamports`. No separate vault account, no CPI for payouts. | Simplest correct design for one day. |
| — | Close | `close_campaign` is a **soft close**: sets `is_active=false`, returns `remaining_lamports` only, account stays. | Keeps receipts valid, avoids returning rent twice (risk 5). |
| — | Receipt rent payer | **Verifier** pays rent for each `ClaimReceipt`. | Research risk 4. |
| — | Hash order | validate content -> DB pre-check -> send tx -> insert DB row. On-chain receipt PDA is the source of truth. | Research risk 6. |
| — | Local fallback | If `SUPABASE_URL` is unset, the store uses a JSON file under `.data/` (gitignored). Deployed app uses Supabase. | PRD P0 asks for fallback; Vercel FS is ephemeral so the file store is dev/judge-local only. |
| — | Native Solana Mobile build | **Not built.** PWA + Wallet Standard + Mobile Wallet Adapter, demoed in Android Chrome. | Research section 3. |
| — | Anchor | Pin **latest 1.0.x patch** at build time (security patches published after 1.0.1). | Research risk 10. |
| — | Overclaims | README states that content hash only catches exact copies, and quotes a **measured** claim latency, not "<2s". | Research risks 7 and 9. |

## ASK USER (these genuinely need an answer)

1. **Product name: SolBuzz or Mareo?** Default if no answer: **SolBuzz** everywhere (PRD, program name `solbuzz_escrow`, UI, README); `Mareo` stays only as the folder name. Changing later is a rename across program, IDL and UI, so answer before dispatch.
2. **Solana Mobile track eligibility of a PWA.** Unknown. Default: ship PWA and mention MWA in the submission. If the track requires an Android/Seeker native build or dApp Store listing, the Mobile track is out of reach in the time left and we target Best App Overall only. The user should check https://hack.dev3pack.xyz/faq.
3. **Keypairs and accounts.** Needed from the user, never created by an agent into the repo:
   - Permission for the Program role to generate a **throwaway devnet deployer keypair** and a **devnet-only verifier keypair** outside the repo (`~/.config/solbuzz/`, chmod 600) and to run `solana airdrop` on devnet only. Default: allowed on "yes".
   - Accounts and keys: **Firecrawl API key**, **Supabase project** (OAuth via `/mcp`), **Vercel project/login**, a **devnet RPC URL** (Helius or similar), **ElevenLabs key** (P1 only). Agents read them from `.env.local`, which the user fills in. No agent reads, writes or echoes `.env*`.
   - If any of these do not exist, the affected P0 degrades as stated in the role file (local JSON store instead of Supabase; localhost demo instead of Vercel). Firecrawl has no fallback: without a key the verify step cannot run for real. Only a recorded fixture mode exists, labelled as such in the UI and README.
4. **Hackathon rules** (submission form fields, judging criteria): user to confirm on the FAQ page; the Release role adapts the README to them.

## Not an open question any more
Question 1/2 above replaces research Q1/Q2. Research Q3 (visual direction) is closed by the confirmed user decision in the table. Research Q5 is folded into ASK USER 3, Q11 into ASK USER 4.
