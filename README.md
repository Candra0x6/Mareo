# SolBuzz

Proof-of-distribution micro-bounties on Solana. A founder escrows SOL in a campaign. A creator publishes a post, pastes the URL, and a verifier scrapes it, checks it, and pays the reward on-chain. A second claim of the same URL is blocked by an on-chain receipt.

Built for the Dev3pack Global Hackathon. Devnet only. The repository folder is called `Mareo`, the product is SolBuzz.

## Status of this build (read first)

| Area | State |
|---|---|
| Anchor program `solbuzz_escrow` | Deployed to devnet, id `Gw9HvRtTmDmTwgNvYFDQ3sxCX843GSYxWuoHmWfUX334`. 11 LiteSVM tests. |
| Backend, UI | `typecheck`, `lint`, 33 tests and `build` pass. |
| Real Firecrawl scraping | **Not exercised yet.** No Firecrawl key was available when this was written. |
| Hosted deploy (Vercel) | **Not done.** No deployed URL exists. |
| Public demo posts | **Not published.** Ready-to-publish texts are in `docs/demo/posts.md`. |
| Verified devnet end-to-end | Yes, in **FIXTURE scrape mode** (see below). |

### Fixture mode (offline judge path, not a live scrape)

With `FIRECRAWL_FIXTURE_MODE=1` the server does not call Firecrawl. It serves recorded markdown for two fixed URLs and substitutes the claim code of the submitting wallet. Everything after the scrape is real: URL and content hashing, the claim-code check, the on-chain `claim_bounty` transaction, the receipt PDA and the duplicate block. The server logs `[FIXTURE MODE]` on every such scrape. Results from this mode say nothing about how real pages behave.

Fixture URLs (they are not real pages):

- `https://gist.github.com/solbuzz-demo/dev3pack-launch`
- `https://telegra.ph/Dev3pack-Hackathon-Notes-11-28`

Each URL can be claimed once per campaign. To repeat a take, create a fresh campaign (see Seed).

A devnet run in this mode was verified before this README was written: campaign `4qp7GXLPG5QEBgviMdjo8UZc2jtCto5PKrSLf8NRernj`, claim transaction `38ibiy2NeJyxgpnNhzMQmqzxfprefqsZ8oVPmUyM45vGLbEMyTXHn97VdoEcejUDRyc5nWNVGyw5aZjcDjy6WyX2` ([explorer](https://explorer.solana.com/tx/38ibiy2NeJyxgpnNhzMQmqzxfprefqsZ8oVPmUyM45vGLbEMyTXHn97VdoEcejUDRyc5nWNVGyw5aZjcDjy6WyX2?cluster=devnet)).

## Architecture

```
Creator phone/browser
        |  wallet address + post URL
        v
Next.js app (UI + route handlers)
  POST /api/verify
        |  1. validate input, URL safety, campaign state (read from chain)
        |  2. scrape the URL (Firecrawl v2, or recorded fixtures)
        |  3. check keyword, target domain, word count, claim code
        |  4. hash pre-check in store (Supabase, or .data/store.json locally)
        |  5. send claim_bounty signed by the verifier key
        v
Solana devnet: solbuzz_escrow
  Campaign PDA   holds escrowed lamports, remaining_lamports
  ClaimReceipt   PDA(campaign, sha256(normalized url)): existence = duplicate guard
```

Contracts for the program, HTTP API and env names are in `docs/handoffs/contracts.md`.

## Claim code

To stop someone claiming a post they did not write, the post must contain the claim code `SB-` followed by the first 8 characters of the claimant wallet address. The verifier requires it verbatim in the scraped markdown.

## Run locally

Requirements: Node 22 and pnpm.

```bash
pnpm install
cp .env.example .env.local
```

Fill `.env.local` (names in the table below). Then:

```bash
pnpm dev
```

Open http://localhost:3000. Use a 390px wide viewport for the intended layout. For the offline fixture path set `FIRECRAWL_FIXTURE_MODE=1` and leave `SUPABASE_URL` empty; the app then stores data in `.data/store.json` (gitignored).

Seed the demo campaign on devnet (pool 1.0 SOL, reward 0.05 SOL), with your own funded devnet founder keypair file and the verifier public key:

```bash
pnpm exec tsx scripts/seed-campaign.ts --keypair ~/path/to/founder.json --verifier <VERIFIER_PUBKEY> --api http://localhost:3000
```

The script is idempotent. It derives the campaign PDA from the founder and a fixed campaign id (`20261128`), creates it only if the account does not exist, and registers it with `POST /api/campaigns` only if it is not registered yet. `--pool-sol 0.5` uses a smaller pool, `--campaign-id <n>` creates a separate campaign, `--dry-run` sends nothing. Key files are passed by path and their contents are never printed.

## Environment variables (names only)

| Name | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SOLANA_CLUSTER` | public | `devnet` |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | public | RPC for the browser |
| `NEXT_PUBLIC_PROGRAM_ID` | public | Program id |
| `NEXT_PUBLIC_APP_URL` | public | Base URL of the app |
| `NEXT_PUBLIC_VERIFIER_ADDRESS` | public | Verifier public key |
| `SOLANA_RPC_URL` | server | RPC for the server |
| `VERIFIER_SECRET_KEY` | server | Verifier keypair as a JSON byte array (hot key, devnet only) |
| `FIRECRAWL_API_KEY` | server | Real scraping |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | server | Store; unset means local JSON file |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` | server | Optional audio pitch |
| `FIRECRAWL_FIXTURE_MODE` | server | `1` serves recorded fixtures instead of scraping |

Never commit `.env*` files or keypairs. `.gitignore` already excludes them.

## Tests and checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

`pnpm test` runs 33 tests for the API and shared helpers. Program tests (LiteSVM) live in `tests/program/escrow.rs`; `tests/program/devnet-smoke.mjs` is a devnet smoke script that needs local keypair files.

CI (`.github/workflows/ci.yml`) runs typecheck, lint and test with no secrets.

## Demo

Step by step script and shot list: `docs/demo/video-script.md`. Rehearsal steps: `docs/demo/rehearsal.md`. Post texts: `docs/demo/posts.md`. What still needs the project owner: `docs/demo/submission-checklist.md`.

## Limitations

- **Content hash catches exact copies only.** `content_hash` is SHA-256 of normalized text. A paraphrase or a one-word edit is a different post. This is not sybil resistance.
- **The verifier is a trusted hot key.** The server holds the verifier secret in an env var and co-signs payouts. Anyone with that key can pay out of any campaign that names it as verifier. Devnet only. The key should hold only rent-payer SOL.
- **Scraping-dependent sources.** Verification depends on Firecrawl reading the page. Medium, Substack and X often block or paywall scrapers. Planned demo sources are a GitHub Gist and a Telegraph-style blog page. Real scraping has not been exercised in this build.
- **Mobile is a PWA, not a native build.** Wallet connection uses Wallet Standard and Mobile Wallet Adapter, which works in Android Chrome only (including installed Chrome PWAs). Not tested on a device. Whether a PWA is eligible for the Solana Mobile track is unconfirmed.
- **Latency is measured on the fixture path only.** The fixture path took about 1070 ms (`elapsedMs`) in one devnet run. That figure excludes the real Firecrawl request and has no real-scrape counterpart yet. No "under 2 seconds" claim is made.
- **Fixture mode is a label, not a feature.** Results produced with `FIRECRAWL_FIXTURE_MODE=1` come from recorded markdown.
- The local JSON store is for local and judge use. A serverless host has an ephemeral file system, so a hosted deploy needs Supabase.
- SOL only. No SPL tokens. `close_campaign` is a soft close that returns the remaining pool and keeps the account.

## License

MIT, see `LICENSE`.
