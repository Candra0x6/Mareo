# Submission checklist

Legend: DONE in this repo, BLOCKED needs the user.

## Done

- [x] Public-repo contents: README, LICENSE (MIT), CI workflow, scripts, demo docs.
- [x] Program deployed on devnet: `Gw9HvRtTmDmTwgNvYFDQ3sxCX843GSYxWuoHmWfUX334`.
- [x] Seed script, idempotent, run on devnet (see `rehearsal.md`).
- [x] Video script and 30 second cut (`video-script.md`).
- [x] Secret scan over the repo tree (command and output in the release report).

## BLOCKED, needs the user

- [ ] Firecrawl API key, to run the real scrape and measure latency.
- [ ] Publish the two demo posts from `posts.md` (GitHub Gist and Telegraph) with the demo wallet's claim code; record the URLs in `rehearsal.md`.
- [ ] Real Firecrawl rehearsal: each post returns `paid` once, then `duplicate`.
- [ ] Vercel login/project, env vars set in Vercel, deploy; the deployed URL is not known and none is claimed.
- [ ] Supabase project and `supabase/schema.sql` applied (needed for a hosted deploy; local JSON store does not persist on Vercel).
- [ ] Devnet RPC URL (a private provider is better than the public endpoint).
- [ ] Verifier keypair set as `VERIFIER_SECRET_KEY` in the host, and `NEXT_PUBLIC_VERIFIER_ADDRESS`.
- [ ] Seed on the deployed app: `pnpm exec tsx scripts/seed-campaign.ts --keypair <founder> --verifier <pubkey> --api <deployed url>`.
- [ ] 390px check of the deployed home page; claim and duplicate walked on the deployed URL.
- [ ] Record the video (human). Decide fixture or real path and label accordingly.
- [ ] Confirm submission form fields and judging rules at https://hack.dev3pack.xyz/faq (not provided to the release role).
- [ ] Solana Mobile track: confirm whether a PWA with Mobile Wallet Adapter is eligible. If a native Android/Seeker build or dApp Store listing is required, target Best App Overall only. Test MWA on a real Android Chrome device before claiming it.
- [ ] Update README Limitations with the real measured latency once it exists.
- [ ] Final owner-side pass: make sure no `.env*` or keypair files are in the repo that gets published (`.gitignore` excludes them).
