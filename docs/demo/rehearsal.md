# Rehearsal

Status legend: DONE (run and observed), BLOCKED (needs the user, not run).

## 1. Devnet seed campaign: DONE

Run on 2026-11-28 against a local `next start` server (port 3100) with the JSON store and `FIRECRAWL_FIXTURE_MODE=1`.

| Item | Value |
|---|---|
| Program | `Gw9HvRtTmDmTwgNvYFDQ3sxCX843GSYxWuoHmWfUX334` |
| Founder | `GEYLEAyadF5QCNYLow1BewHi4YxQK4m5gjGvnaekf8sH` |
| Verifier | `BFnwLUCAKdUJN3Yv8Pcq2uDTC3QGXchWZjva7TuNuiGN` |
| Seed campaign id | `20261128` |
| Seed campaign PDA | `7GvR5TEdxEMVGsp9QKu21X92T8wzYX8YrGtpq8khnBqb` |
| Pool / reward | 1.0 SOL / 0.05 SOL |
| create_campaign signature | `5rg47Sy8i9xZedx4gMkxaHsdu7cx2uXfjmovyvxrjrCY92bSmzNwFUAV6BWqjpTPkXSECDPSpP5js7eHhFpBLgAD` |

Second run of the same command created nothing and registered nothing ("already registered"), so the script is idempotent. The registration lives in the local `.data/store.json`; a hosted deploy needs its own seed run against that deployment's `--api`.

Command:

```bash
pnpm exec tsx scripts/seed-campaign.ts --keypair <founder keypair path> --verifier BFnwLUCAKdUJN3Yv8Pcq2uDTC3QGXchWZjva7TuNuiGN --api <app url>
```

## 2. Fixture-mode claim path: DONE earlier by the PM, not re-run in this pass

Campaign `4qp7GXLPG5QEBgviMdjo8UZc2jtCto5PKrSLf8NRernj`, claim signature `38ibiy2NeJyxgpnNhzMQmqzxfprefqsZ8oVPmUyM45vGLbEMyTXHn97VdoEcejUDRyc5nWNVGyw5aZjcDjy6WyX2`, `elapsedMs` about 1070. This excludes real scrape latency. The duplicate step in that run was exercised with curl.

How to run it yourself against the seed campaign (fixture URLs, claim consumed once per campaign):

```bash
FIRECRAWL_FIXTURE_MODE=1 pnpm dev
curl -s -X POST http://localhost:3000/api/verify \
  -H 'content-type: application/json' \
  -d '{"campaign":"7GvR5TEdxEMVGsp9QKu21X92T8wzYX8YrGtpq8khnBqb","url":"https://gist.github.com/solbuzz-demo/dev3pack-launch","wallet":"<demo wallet>"}'
```

Expect `status: paid`. Repeat the same request: expect `status: duplicate`. Every fixture scrape logs `[FIXTURE MODE]`. Label any recording of this path as fixture mode.

## 3. Real Firecrawl rehearsal of two public posts: BLOCKED, needs user

Needs: `FIRECRAWL_API_KEY`, a public GitHub account (Gist), a Telegraph page (no account needed), a funded demo wallet.

Steps once unblocked:

1. Choose the demo wallet (devnet). Compute its claim code `SB-` + first 8 characters.
2. Publish Post A and Post B from `posts.md` with that code substituted.
3. Run the app with `FIRECRAWL_API_KEY` set and `FIRECRAWL_FIXTURE_MODE` unset.
4. For each URL call `/api/verify` as above. Expect `paid` once, then `duplicate` on the second call. If `scrape_failed`, `keyword_missing`, `domain_missing`, `too_short` or `code_missing` comes back, fix the post, not the verifier.
5. Note `elapsedMs` of each real run. This is the first real latency measurement; update README Limitations with it.
6. Because each URL is one-use per campaign, seed a fresh campaign for the recorded take: `--campaign-id <new number>`, then re-use or republish posts as needed.

Record here (public data only), replacing the empty cells:

| Item | Value |
|---|---|
| Demo wallet | (blank, not yet chosen) |
| Post A URL | (blank, not yet published) |
| Post B URL | (blank, not yet published) |
| Post A result and signature | (blank, not run) |
| Post B result and signature | (blank, not run) |
| Real `elapsedMs` | (blank, not measured) |

## 4. Deployed verification: BLOCKED, needs user

No deployment exists. After `vercel` deploy and env vars set, repeat sections 1 and 3 against the deployed URL, confirm `/api/verify` finishes inside the function limit (`maxDuration = 60` is set in the route), load the home page at 390px, and confirm the campaign card shows the on-chain remaining pool.
