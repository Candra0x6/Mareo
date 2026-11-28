# SolBuzz (project dir "Mareo") - research

Written 2026-11-28. Hackathon window is 27-29 Nov 2026, so roughly one day remains. Every recommendation below optimises for a working end-to-end demo, not for a complete protocol.

## 1. What the PRD asks for

SolBuzz is a micro-bounty escrow on Solana. A founder locks SOL in a `Campaign` PDA. A creator publishes a post that mentions a keyword and links the target domain, then pastes the URL and a wallet. `/api/verify` scrapes the URL with Firecrawl, checks keyword, domain and word count, de-duplicates by URL hash and content hash in Supabase, and co-signs `claim_bounty`. That instruction creates a `ClaimReceipt` PDA and pays the creator.

- Tracks: Best App Overall on Solana, and Best Mobile App Built on Solana Mobile.
- Sponsors the PRD maps: Solana, Solana Mobile, Firecrawl, Supabase, ElevenLabs. All five appear on the hackathon page, so the mapping is accurate.
- Hackathon page lists 27-29 Nov 2026, a $10,000+ prize for Best App Overall, a Solana Mobile track with Seeker phones, and Bridge Accelerator entry from 7 Dec for top teams. The page did not load tracks detail, submission rules or judging criteria; confirm at https://hack.dev3pack.xyz/faq. Source: https://hack.dev3pack.xyz/
- Demo script (PRD section 9) is the acceptance test: live campaign, paste URL, verify, payout tx link, duplicate blocked.

## 2. Recommended stack (decisions)

| Layer | Pick | Why |
| :--- | :--- | :--- |
| Program | Anchor 1.0.x (3 instructions) | Already installed (anchor-cli 1.0.1, solana-cli 3.1.14, surfpool 1.2.0). Pinocchio saves compute units the demo does not need. Anchor 1.0 moved the TS package to `@anchor-lang/core` and rejects duplicate mutable accounts. Source: https://www.anchor-lang.com/docs/updates/release-notes/1-0-0 |
| Tests | LiteSVM or Mollusk for unit, Surfpool for integration | `solana-dev` skill default; Anchor 1.0 `anchor test` defaults to surfpool |
| Client codegen | Codama from the Anchor IDL, used with `@solana/kit` | `solana-dev` skill default. Keeps web3.js out of the app |
| Web UI | Next.js (App Router) + `@solana/client` + `@solana/react-hooks` | framework-kit is the `solana-dev` default; Wallet Standard discovery covers Phantom and Solflare |
| Mobile | Mobile-first PWA using Wallet Standard plus Mobile Wallet Adapter | See section 3 |
| Verifier | Next.js route `/api/verify` signing with a server keypair from an env var | PRD design; see risks |
| Scrape | Firecrawl `POST https://api.firecrawl.dev/v2/scrape`, `formats: ["markdown"]`, `onlyMainContent: true` | The PRD names `/v1/scrape`; the current reference documents v2. Response fields: `data.markdown`, `data.metadata`. Source: https://docs.firecrawl.dev/api-reference/endpoint/scrape |
| Database | Supabase Postgres with `UNIQUE(campaign_id, url_hash)` and `UNIQUE(campaign_id, content_hash)`; local JSON/SQLite fallback | PRD P0 asks for a graceful local fallback so judges can run it without credentials |
| Audio (P1) | ElevenLabs TTS, generate once per campaign and cache the file | Avoids per-click cost and latency |
| Blinks (P1) | `@solana/actions` with `GET`/`POST` handlers, `actions.json` at domain root, CORS `Access-Control-Allow-Origin: *` | Source: https://solana.com/docs/advanced/actions |
| Hosting | Vercel for the Next.js app, devnet for the program | Verify route must finish inside the function timeout; Firecrawl latency is the main variable |

RPC: use a devnet RPC with a key (Helius or similar) for the demo. The public devnet endpoint rate-limits and fails at the wrong moment. Surfpool for local dev.

## 3. Solana Mobile track

- Mobile web apps and PWAs can connect to wallets on the same Android device through Mobile Wallet Adapter. Supported wallets: Seed Vault, Solflare, Phantom. Browser support is Android Chrome only, including Chrome PWAs; iOS browsers and other Android browsers do not work. Source: https://docs.solanamobile.com/get-started/web/apps
- The recommended web library is `@solana-mobile/wallet-standard-mobile`. Apps still on the legacy `@solana/wallet-adapter-react` no longer show MWA on Android Chrome unless it is added explicitly. Source: https://docs.solanamobile.com/recipes/mobile-wallet-adapter/migrating-to-wallet-standard
- Seeker Connect (`@solana-mobile/seeker-connect-wallet-standard`) adds a one-tap "Connect with Seeker" option on the web. Reported only by a secondary source; verify the package before depending on it. Source: https://solanacompass.com/news/solana-mobile-launches-seeker-connect-a-one-tap-connect-with-seeker-wallet-sdk-for-expo-kotlin-and-web-dapps
- Decision: ship the PWA (manifest, installable, 390px-first layout), register MWA through Wallet Standard, and demo on an Android device in Chrome. A native Expo/dApp Store build is out of scope for one day. Whether a PWA qualifies for the track prize is unconfirmed (open question 2).
- Claim flow does not need a wallet signature from the creator at all: the creator only pastes an address and the verifier pays. Connecting a wallet is needed for the founder (`create_campaign`, `close_campaign`) and is optional convenience for the creator (autofill address).

## 4. Risks and PRD defects to fix before building

1. **No proof the claimant wrote the post.** Anyone can paste someone else's published URL with their own wallet and get paid. The PRD never ties the post to the wallet. Fix: require a per-claim code in the post (for example the first 8 characters of the claimant wallet, or a campaign-issued nonce) and have the verifier check that Firecrawl's markdown contains it. This is the single most important change for the demo's credibility.
2. **Verifier key custody.** The verifier is a hot key in a serverless env var. A leak lets the holder co-sign any claim on any campaign that trusts it. Mitigations: dedicated keypair holding only rent-payer SOL, devnet only for the demo, per-campaign `verifier` field (already in the PRD) so a founder can pick another, rate limit `/api/verify`.
3. **PDA seed length.** `campaign_id: String` as a seed is capped at 32 bytes per seed. Use a `u64` id or a 32-byte hash instead of a free string.
4. **Receipt rent.** `ClaimReceipt` is a new account on every claim. Rent for roughly 100-130 bytes is on the order of 0.001-0.002 SOL (confirm with `getMinimumBalanceForRentExemption`). Decide who pays (verifier as payer is the sensible default) and note it against the "$0.50 payout" thesis; for a 0.05 SOL reward it is fine.
5. **Escrow arithmetic.** Reject `reward_lamports > remaining_lamports`, keep the vault above rent-exempt minimum on partial closes, and use checked math. `close_campaign` must only return `remaining_lamports`, not the rent twice.
6. **Race between Supabase and chain.** The on-chain receipt PDA is the real uniqueness guarantee; Supabase hash checks are a fast pre-filter. Order the pipeline: validate content, check DB, send tx, only then insert the DB row. Handle "tx landed but DB insert failed" by treating the PDA as the source of truth.
7. **Content-hash weakness.** SHA-256 of normalised text only catches exact copies. Say so in the README rather than overclaiming sybil resistance.
8. **Scrape fragility.** Medium, Substack and X often block or paywall. Pick two reliable demo sources (GitHub README or Gist, a personal blog) and rehearse them. X posts will not scrape reliably.
9. **Unconfirmed PRD claims.** "SOL lands in under 2 seconds" is optimistic once Firecrawl plus confirmation is counted; measure it and quote the measured number. The "Request for Startups (Late 2026)" quote and attribution are unverified here.
10. **Anchor 1.x security advisories.** OtterSec has published patches (for example 1.0.2). Pin to the latest 1.x patch release.

## 5. Existing HTML: what it actually is

File: `Artify AI (11_28_2026 9：47：45 PM).html`, 4.3 MB, saved with SingleFile from https://artify.framer.wiki/ (a Framer template "Artify AI", an AI image generator landing page by Hossein, generator tag Framer 5351ffe).

**It is not a SolBuzz UI.** It is a marketing landing page with no campaign feed, form, wallet or modal. Treat it as a visual style reference only: reuse the dark premium look, rebuild the screens. Do not try to port its DOM; it is Framer-generated markup with hashed token variables and about 8 `<style>` blocks, 104 `<img>` and 91 `<svg>`, with 96 inlined AVIF and 96 SVG data URIs.

### Screens and sections (top to bottom)
Nav (Home, Features, Gallery, Pricing, and a CTA) -> Hero ("Generate Stunning AI Images", subline, "Available on iOS" button, image ticker) -> Features ("AI-Powered Image Creation", three cards: High-Resolution Downloads, Smart Adjustments, Style Options) -> Gallery ("Get Inspired", "discover More" link, ticker of 104 images) -> How it works (three numbered steps: Enter Your Idea, AI Generates Your Image, Save & Share, with a mobile mockup) -> CTA band ("Boost Your Business with Custom Imagery") -> Pricing ("Plans That Suit You": Basic Free, Pro $9.99, feature lists) -> Get the app block -> Footer (Quick Links, Contact Us, Legal, socials, credit line "Template by Hossein").

### Tokens (measured from the CSS)
- **Surface:** page black `rgb(0,0,0)`; near-black `rgb(4,7,10)`; panel `rgb(19,23,28)`; raised `rgb(39,46,53)`; one `rgb(28,28,28)` fill.
- **Text:** white `#fff`; white at 0.7, 0.6, 0.5, 0.4 alpha for secondary/tertiary.
- **Borders/fills:** white at 0.1 (borders), 0.05 and 0.02 (card fills).
- **Accent blue:** `rgb(92,168,255)` (primary), `rgb(163,206,255)` (light), `rgb(82,162,237)`, `#41a9ff`, tint `rgba(0,140,255,0.1)`, glow `rgba(111,190,255,0.3)`.
- **Gradients:** radial `#42aaff -> #c572ee` (blue to violet), radial glow `#258bff`, black top/bottom fades over imagery. A blurred "Color Blur" blob sits behind the hero.
- **Type:** Inter (UI, weights 400/500/600/700, most 400/500) and Instrument Serif (display, normal and italic, 400). Geist is declared (500-700) but barely used. Display sizes 86, 70, 62, 55, 48 px; body 28/16/13 px. Headings line-height 100%, body 150-170%. Letter-spacing -0.05em to -0.02em on headings.
- **Radius:** 25px (cards, 69 uses), 100px (pills and buttons, 24), 40px (large panels, 11), 10px, 50%.
- **Effects:** `backdrop-filter: blur(24px)` on nav/cards, one blur(60px); Lenis smooth scroll class on `<html>`.
- **Breakpoints:** Framer set: <=809 mobile, 810-1199 tablet, >=1200 desktop. Hover handled under `(pointer:fine)`.
- **Layer names worth keeping as component names:** Blue Button With/Without Icon, Social Button, Contact Link, Hero Ticker Image, Card Image, Mobile Wrap, Icon Container.

### Mapping to SolBuzz
| Existing | Becomes |
| :--- | :--- |
| Dark panels with 0.1 white borders, 25px radius | Campaign card on `/` |
| Blue pill button | "Verify & Claim", "Create campaign" primary action |
| Image ticker | Optional: ticker of recent payouts (tx links) |
| Mobile mockup block | Claim modal as bottom sheet at 390px |
| Pricing cards | Not needed; reuse the card shell for pool/reward summary |
| Serif display italic accent | Hero headline accent word only |

Missing and must be designed: campaign feed card, launch form with validation, claim modal with progress states (scraping, checking, paying, paid), payout receipt with Solscan link, duplicate-blocked state, wallet connect button and address chip, empty and error states, audio-pitch button.

Licensing: the file is a purchased Framer template ("Buy this Template" in the footer). Do not ship its images or text; recreate tokens only.

## 6. Open questions

1. Product name: PRD says SolBuzz, the folder is Mareo. Which name goes in the repo, README and UI?
2. Does a PWA satisfy "Built on Solana Mobile", or does the track require an Android/Seeker native build or dApp Store listing? Hackathon FAQ did not load.
3. Is the visual direction "reskin the Artify dark look", or a new design? The HTML has no SolBuzz screens.
4. Devnet only, or a mainnet demo with real SOL? Recommendation: devnet.
5. Who holds the verifier keypair and the Firecrawl, Supabase and ElevenLabs keys? Do accounts and keys already exist?
6. Adopt the proof-of-authorship code from risk 1? Recommendation: yes.
7. SOL only for the hackathon (PRD P2 defers USDC). Confirm.
8. ElevenLabs: use the API with a project key (recommended) or skip the P1 audio button if time runs out?
9. Team size and split between program, API and UI, which decides how many parallel agents are useful.
10. Demo target sites: which two URLs are guaranteed to scrape cleanly for the video?
11. Submission needs: repo visibility, demo video length (PRD says 2-3 minutes) and any form fields not visible on the hackathon page.
