# Video script (2 to 3 minutes) and 30 second cut

Recording is done by a human. Decide before recording which path is shown and say so on screen or in the voice-over:

- Fixture mode (works now): put "Fixture mode, recorded page content" on screen during step 3 and 4.
- Real scrape (BLOCKED until a Firecrawl key and published posts exist): no label needed.

Latency: quote only a number you measured. Today only the fixture path was measured (about 1070 ms, excludes Firecrawl). Do not say "under 2 seconds".

Prep: seeded campaign visible on `/`, demo wallet funded with a little devnet SOL for display only, a page with the claim code ready, browser at 390px width, no key files or `.env` visible on screen.

## Full cut (target 2:30)

| Time | Step | Screen | Voice-over |
|---|---|---|---|
| 0:00-0:15 | Problem | Title card, then home `/` at 390px | Creators get paid late or not at all for promoting a product. SolBuzz pays a verified post in SOL, from escrow, on Solana. |
| 0:15-0:30 | 1. Seeded campaign | Home: Dev3pack Global Hackathon card, 0.05 SOL reward, remaining pool from chain | Here is a live campaign. The pool is held on-chain by the escrow program, the remaining amount is read from the chain. |
| 0:30-0:50 | 2. Claim code | Tap card, claim sheet opens, paste wallet, code `SB-xxxxxxxx` appears | Paste your wallet address and you get a claim code derived from it. The post has to contain it, so nobody can claim a post they did not write. |
| 0:50-1:10 | 3. Paste the URL | Show the published page with keyword, link and code, paste URL, tap Verify & Claim | The post mentions Dev3pack, links the campaign site and carries the code. Paste the URL and verify. |
| 1:10-1:35 | 4. Progress and result | Scraping, checking, paying, paid; snippet, word count, explorer link | The server reads the page, checks keyword, domain, word count and code, then the verifier signs the payout. (Say the measured time only if measured.) |
| 1:35-1:55 | 5. On-chain proof | Open the explorer link (devnet), then wallet balance | The transfer is on devnet. The wallet balance went up by the reward. |
| 1:55-2:10 | 6. Duplicate | Paste the same URL again, Duplicate blocked | The same URL again is blocked. A receipt account derived from the URL hash already exists on-chain. |
| 2:10-2:30 | 7. Founder path | `/launch`, connect wallet, create campaign, sign, it appears on `/` | Founders create a campaign, fund the escrow with one signature, and it shows up in the feed. If devnet is flaky show the seeded campaign instead and say so. |
| 2:30-2:40 | Honest close | Text on screen: devnet only, exact-copy hash, trusted verifier key | Limits: devnet, the hash catches exact copies only, the verifier is a trusted key. |

Steps 1 to 6 are the P0 path, all inside 2:10.

## 30 second cut

| Time | Screen | Voice-over |
|---|---|---|
| 0:00-0:08 | Campaign on `/`: Dev3pack Global Hackathon, 0.05 SOL per verified post, pool remaining | A live campaign: 0.05 SOL per verified post, escrowed on Solana. |
| 0:08-0:18 | Paste a post URL with Dev3pack, hack.dev3pack.xyz and the claim code, tap Verify & Claim | Paste a published post that mentions Dev3pack, links the site and has your claim code. Verify and claim. |
| 0:18-0:25 | Progress to paid, explorer link | The page is read, checked and the payout is sent. (Fixture mode label if fixtures are used.) |
| 0:25-0:30 | Explorer, balance up, then same URL: Duplicate blocked | The transfer is on-chain. The same URL again is blocked. |

## Shot checklist

- Phone viewport 390px, no browser extensions visible, no wallet seed or keypair on screen.
- Explorer cluster is devnet in the URL.
- Fixture label visible if fixtures are used.
- Re-seed a campaign (`--campaign-id`) before each take; a URL pays once per campaign.
