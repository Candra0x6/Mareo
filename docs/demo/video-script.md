# Mareo demo video script (target 2:20, range 2:00 to 2:30)

Live app: https://solbuzz.vercel.app. Real Firecrawl scrape, Solana devnet. Voice-over in English, about 330 words at a calm 145 wpm.

## Rules for the take

- Say only what was measured. The real run (Gist, Firecrawl, devnet payout) took 6.1 s end to end. Say "about six seconds", never "instant" or "under 2 seconds".
- Show devnet in the explorer URL. Say "devnet" once out loud.
- No `.env`, keypair, or terminal with keys on screen.
- Phone viewport 390px for the claim flow, desktop 1280px for the opening and the founder flow.

## Prep before recording (a URL pays once per campaign)

1. Fresh campaign: `pnpm exec tsx scripts/seed-campaign.ts --keypair ~/.config/solbuzz/deployer.json --verifier BFnwLUCAKdUJN3Yv8Pcq2uDTC3QGXchWZjva7TuNuiGN --api https://solbuzz.vercel.app --campaign-id <new number>`
2. Fresh claim wallet: `solana-keygen new --no-bip39-passphrase -s -o ~/.config/solbuzz/claimant2.json`, claim code is `SB-` plus the first 8 characters of its address.
3. New public Gist from the text of Post A in `docs/demo/posts.md` with that code, kept open in a tab.
4. Wallet browser extension or MWA ready with a little devnet SOL (display only). Explorer tab ready.
5. Clean tabs: `/`, `/campaigns`, the Gist, Explorer.

## Full cut

| Time | Screen | Voice-over |
|---|---|---|
| 0:00-0:15 | Home `/`, hero, slow scroll | Startups need distribution. Ads cost money up front, and affiliate platforms take fees and pay in thirty days. A five-cent bounty for a good post is impossible. Mareo makes it work on Solana. |
| 0:15-0:30 | Tap "Campaigns", the card grid | Every campaign is an escrow. The reward and the pool are read straight from the chain, and the pool is locked until a post is verified. |
| 0:30-0:45 | Open the Dev3pack card, tap Claim, paste wallet, claim code appears | A creator pastes a wallet and gets a claim code derived from it. The post must contain that code, so nobody can claim a post they did not write. |
| 0:45-1:00 | Switch to the Gist: keyword, link, code highlighted | Here is the post: it mentions Dev3pack, links the campaign site, and carries the code. Plain text, public page, any platform that renders text. |
| 1:00-1:25 | Paste the URL, Verify and Claim, progress steps to Paid | Paste the URL. Firecrawl reads the page. The server checks the keyword, the link, the word count and the code, then the verifier signs the payout. Real scrape, real transaction: about six seconds. |
| 1:25-1:45 | Explorer link (cluster=devnet), then wallet balance up by the reward | There it is on devnet: zero point zero five SOL from the escrow to the creator. No invoice, no KYC, no waiting. |
| 1:45-2:00 | Paste the same URL again, "Duplicate" | Same URL again: blocked. A receipt account derived from the URL hash already exists on-chain, so one post pays once per campaign. |
| 2:00-2:15 | `/launch` at 1280px: type title, quick-pick 0.05 and 1 SOL, live preview card updates, sign, success link | Founders launch in four steps. Pick the reward and the pool, watch the card preview, sign once, and the escrow is funded. Share the link and the campaign is live. |
| 2:15-2:25 | Black card with three lines of text, Mareo logo | Limits, honestly: devnet only, the hash catches exact copies, and the verifier is a trusted key. Mareo: pay for proof, on Solana. |

## 2:00 cut (drop if running long)

Cut the Gist close-up (0:45-1:00) to five seconds and the `/launch` section to ten seconds by showing only the preview card and the success screen. Everything else stays.

## If something goes wrong on camera

- Firecrawl or RPC slow: keep rolling, say "devnet RPC is busy", retake only that clip.
- `/launch` signing fails: show the seeded campaign instead and say so. Do not show a fixture result as live.
- Never claim a measured number you did not time in that take.

## Shot checklist

- Explorer URL ends with `cluster=devnet`.
- Wallet shows the balance before and after the claim.
- Claim code visible in both the claim sheet and the Gist.
- Logo and the three-line limits card ready as the last frame.
