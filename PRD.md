# Product Requirements Document (PRD): **SolBuzz**
**Tagline:** *Proof-of-Distribution & Attention Micro-Bounties on Solana*  
**Target Event:** [Dev3pack Global Hackathon](https://hack.dev3pack.xyz/) (27–29 November 2026)  
**Tracks:** Best App Overall on Solana · Best Mobile App Built on Solana Mobile  
**Ecosystem Thesis:** Solana Foundation *Request for Startups (Late 2026)* — *"Attention Tokens for Startup Distribution"* (Farhaj Mayan, Forma)

---

## 1. Problem Statement
Early-stage startups, indie builders, and hackathon teams ship great products on Solana—but **distribution is their #1 bottleneck**:
- Paid ads (Meta/Google/X) require high upfront budgets, credit cards, and burn cash on bots/impressions with zero guaranteed organic content.
- Traditional affiliate or influencer platforms charge 10–20% fees, require KYC/Stripe onboarding, and lock payouts behind Net-30 invoices—making **$0.50–$5.00 micro-bounties** for student/community creators economically impossible.
- Meanwhile, community members, technical writers, and students who genuinely review or share new Solana products have no permissionless way to get paid **instantly** for verified distribution.

---

## 2. Solution Overview
**SolBuzz** is a permissionless micro-bounty protocol on Solana where startups lock a small SOL/USDC pool into an on-chain escrow, and anyone who publishes a genuine review, tutorial, or thread linking to the product gets **verified in seconds by Firecrawl** and **paid automatically on Solana**.

### Why Solana? (Blockchain Removal Test)
If you replace Solana with a normal database + Stripe:
- **$0.50 micro-payouts globally** become impossible due to Stripe's `$0.30 + 2.9%` fixed fee and cross-border/KYC friction.
- **Publicly auditable escrow** disappears—creators have to trust a startup won't rug or delay payouts.
- **On-chain `ClaimReceipt` PDAs** mathematically guarantee a URL can never be claimed twice against the same campaign, while **Solana Actions (Blinks)** let promoters claim or founders fund campaigns directly inside X/Discord feeds.

---

## 3. Target Users & Personas

| Persona | Goal | Pain Today | SolBuzz Value |
| :--- | :--- | :--- | :--- |
| **Startup / Hackathon Founder** | Get the first 20–100 authentic reviews, blog posts, and backlinks | Ads are expensive; cold DMing influencers doesn't scale | Lock `0.5–2 SOL` once; pay **only** when Firecrawl verifies real content & links |
| **Student / Community Creator** | Monetize writing threads, Medium/Substack posts, or GitHub guides | No way to earn $1–$5 per post without sponsorship deals | Paste published URL → instant verification → SOL lands in wallet in <2s |

---

## 4. Sponsor & Ecosystem Integration

| Sponsor | Role in SolBuzz | Integration Type |
| :--- | :--- | :--- |
| **Solana** | Anchor Escrow PDA (`Campaign`, `ClaimReceipt`), instant SOL/USDC payout, Solana Actions/Blinks | **Critical** |
| **Solana Mobile** | Mobile-first responsive PWA / Seeker MWA flow for one-tap claim & payout notifications | **Critical** |
| **Firecrawl** | `/v1/scrape` extracts clean Markdown from submitted URLs, checks target link/keyword & word count | **Critical** |
| **Supabase** | Stores campaign metadata, promoter claim history, and enforces `url_hash` + `content_hash` uniqueness | **Enabling** |
| **ElevenLabs** | Generates a 15-second **Audio Pitch Briefing** per campaign so creators can listen before promoting | **Enhancing** |

---

## 5. Core User Flows

### Flow A: Founder Launches a Campaign (`/launch`)
1. Founder connects Solana wallet (Phantom / Solflare / Seeker MWA).
2. Fills campaign form:
   - **Project Title & Pitch** (e.g., *"Dev3pack Global Hackathon"*)
   - **Target Domain / URL** (e.g., `hack.dev3pack.xyz`) & **Required Keyword** (`Dev3pack`)
   - **Reward per Verified Post** (e.g., `0.05 SOL`) & **Total Pool** (e.g., `1.0 SOL`)
   - **Minimum Word Count** (e.g., `40` words to block empty link spam)
3. Signs `create_campaign` transaction → SOL is locked in the `Campaign` PDA vault; campaign appears live on `/` with a shareable **Solana Blink URL**.

### Flow B: Creator Discovers, Promotes & Claims (`/`)
1. Creator browses active campaigns on desktop or mobile.
2. *(Optional)* Clicks **"Listen to Audio Pitch"** (ElevenLabs) to understand the product in 15 seconds.
3. Publishes a genuine post/review on any public URL (Medium, Substack, Mirror, personal blog, X mirror, GitHub README) mentioning the keyword and linking to the target domain.
4. Pastes their **Published URL** + **Solana Wallet Address** and clicks **"Verify & Claim"**.
5. **Automated Verification Pipeline (`/api/verify`):**
   - **Step 1:** Firecrawl scrapes the URL into clean Markdown.
   - **Step 2:** Checks that `target_domain` or `target_keyword` is present and `word_count >= min_words`.
   - **Step 3:** Computes `SHA-256(normalized_url)` and `SHA-256(normalized_content)` and checks Supabase to block duplicate URLs or copy-pasted text.
   - **Step 4:** Verifier co-signs `claim_bounty` on Solana → creates `ClaimReceipt` PDA and transfers `reward_lamports` directly to the creator's wallet.
6. UI displays verified snippet, word count, and clickable **Solana Explorer / Solscan transaction link**.

---

## 6. Technical Architecture

```mermaid
flowchart LR
    C[Creator / Promoter] -->|1. Submit Proof URL + Wallet| API[/api/verify Next.js/]
    API -->|2. Scrape & Extract Markdown| FC[Firecrawl API]
    FC -->|Markdown + Metadata| API
    API -->|3. Check url_hash & content_hash| SB[(Supabase Postgres)]
    API -->|4. Co-sign claim_bounty| SOL[Solana Anchor Escrow PDA]
    SOL -->|5. Instant SOL Payout| C
    F[Startup Founder] -->|create_campaign / close_campaign| SOL
    F -->|Audio Pitch| EL[ElevenLabs TTS]
```

### On-Chain Program (`solbuzz_escrow` — Anchor)
- **`Campaign` PDA** (`seeds = ["campaign", creator, campaign_id]`):
  - `creator: Pubkey`, `verifier: Pubkey`, `campaign_id: String`, `target_domain: String`, `reward_lamports: u64`, `remaining_lamports: u64`, `min_word_count: u16`, `claims_count: u32`, `is_active: bool`.
- **`ClaimReceipt` PDA** (`seeds = ["claim", campaign, url_hash]`):
  - `campaign: Pubkey`, `promoter: Pubkey`, `url_hash: [u8; 32]`, `content_hash: [u8; 32]`, `reward_lamports: u64`, `claimed_at: i64`.
- **Instructions:** `create_campaign`, `claim_bounty`, `close_campaign`.

### Off-Chain Database (`supabase/schema.sql`)
- `campaigns`: mirrors active campaign metadata for fast querying and filtering.
- `claims`: enforces `UNIQUE(campaign_id, url_hash)` and `UNIQUE(campaign_id, content_hash)` so copy-pasted articles on different domains are also rejected.

---

## 7. Anti-Abuse & Security Controls

| Threat Vector | Mitigation |
| :--- | :--- |
| **Same URL claimed twice** | On-chain `ClaimReceipt` PDA seeded by `url_hash` + Supabase unique constraint |
| **Copy-pasted article on multiple blogs** | `SHA-256` of normalized main text (`content_hash`) checked in Supabase |
| **Empty spam page with just a link** | Minimum word count enforcement (`min_words`) on Firecrawl `onlyMainContent` Markdown |
| **Fake payout request bypassing verification** | `claim_bounty` requires `verifier` co-signature on-chain |
| **Founder abandons campaign** | `close_campaign` lets founder reclaim `remaining_lamports` anytime |

---

## 8. MVP Scope (24-Hour Hackathon Build) vs. Future Roadmap

### P0 — Must-Have for Submission (29 Nov 2026)
- [ ] Anchor escrow program (`create_campaign`, `claim_bounty`, `close_campaign`) tested on Surfpool / Devnet
- [ ] Next.js mobile-first UI: Campaign Feed (`/`), Launch Campaign (`/launch`), Verify & Claim modal
- [ ] `/api/verify` pipeline: Firecrawl scrape + keyword/domain/word-count check + hash deduplication + Solana payout
- [ ] Supabase schema + graceful local fallback for instant judging/testing
- [ ] Open-source GitHub repo with clear `README.md` & 2–3 minute demo video

### P1 — High-Impact Polish (If Time Permits)
- [ ] **Solana Actions / Blinks** endpoint (`/api/actions/bounty/[id]`)
- [ ] **ElevenLabs** 15-second Audio Pitch button on campaign cards

### P2 — Post-Hackathon (Bridge Accelerator Roadmap)
- [ ] SPL Token (USDC / Attention Token) support via Token-2022
- [ ] Reputation & engagement multiplier (higher reward for verified high-reach creators)
- [ ] LLM quality-scoring via Firecrawl + automated sybil resistance

---

## 9. 30-Second Judge Demo Script
1. **0:00–0:08:** Show a live campaign on SolBuzz (*"Dev3pack Global Hackathon — 0.05 SOL per verified post, 0.90 SOL remaining in escrow"*).
2. **0:08–0:18:** Paste a real published blog/post URL mentioning `Dev3pack` + `hack.dev3pack.xyz` and click **Verify & Claim**.
3. **0:18–0:25:** Show **Firecrawl** extracting the Markdown, passing the word-count & hash check, and triggering the **Solana** payout.
4. **0:25–0:30:** Click the returned Solana transaction signature → balance increases immediately; try submitting the same URL again → **blocked** as duplicate!
