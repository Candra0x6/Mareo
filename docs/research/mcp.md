# MCP servers - SolBuzz

Written 2026-11-28. Checked against `claude mcp list` on this machine and against vendor docs. **Nothing was installed.** Commands below are for the user or a gated step to run. Scope default: `--scope project` writes `.mcp.json` in the repo root; keep secrets out of it (use env var expansion or `--scope user`).

## Already available

| Server | State today | Use in this project |
| :--- | :--- | :--- |
| `supabase` (plugin `supabase:supabase`, `https://mcp.supabase.com/mcp`) | Needs authentication | Create the project, apply `supabase/schema.sql`, inspect the `claims` constraints, read logs. Authenticate with `/mcp` then pick supabase. |
| `vercel` (plugin `vercel:vercel`, `https://mcp.vercel.com`) | Needs authentication | Deploy status, env vars, runtime logs for `/api/verify` timeouts |
| `figma` (`https://mcp.figma.com/mcp`) | Needs authentication | Only if a SolBuzz design file exists; the supplied HTML is a Framer export, not Figma |
| `claude.ai ElevenLabs` (`https://api.elevenlabs.io/v1/mcp-claude-marketplace`) | Needs authentication | P1 audio pitch: generate and test voice lines. The shipped feature should call the ElevenLabs API from the server instead. |
| `claude.ai Framer` (`https://mcp.framer.com/mcp`) | Needs authentication | Could read the source Framer template if that is ever needed; low value |
| `railway` | Connected | Not needed (Vercel hosts the app). Skip unless the verifier is moved to a long-running worker. |
| `obsidian` (monkies-brain vault) | Connected | Team-only vault. Do not use for this personal competition project. |
| `claude.ai Unsplash`, `Mobbin`, `Canva`, `Higgsfield` | Needs authentication | Optional reference imagery; none needed for P0 |
| `blender` | Failed to connect | Irrelevant here |

Priority to authenticate first: `supabase`, then `vercel`. Both are one OAuth click each.

## Add these

### 1. Solana Developer MCP (official, recommended, no credentials)
Source: https://mcp.solana.com/ and https://solana.com/docs/intro/coding-with-agents

```bash
claude mcp add --transport http solana-mcp https://mcp.solana.com/mcp
```
Verify with `/mcp`. Use `--transport http`, not `sse` (a third-party note reports 405 errors with sse).

Tools listed on the official page: `list_sections`, `get_documentation`, `Solana_Documentation_Search`, `Solana_Expert__Ask_For_Help`, `program_autofixer`. The page summary also mentions an Anchor-specific expert tool (`Ask_Solana_Anchor_Framework_Expert`); confirm the exact tool list after connecting. Documentation sources: solana.com, anchor-lang.com, Solana program examples and Solana Stack Exchange.

Use: program engineer asks Anchor questions and runs `program_autofixer` on the escrow; frontend engineer checks wallet and framework-kit docs. The `solana-dev` skill is written to use this server.

### 2. Firecrawl MCP (sponsor; recommended for the backend engineer)
Source: https://docs.firecrawl.dev/mcp-server/local.md and https://docs.firecrawl.dev/mcp-server.md

Hosted, OAuth (no key to paste):
```bash
claude mcp add --transport http firecrawl https://mcp.firecrawl.dev/v2/mcp-oauth
```
Hosted, API key:
```bash
claude mcp add --transport http firecrawl https://mcp.firecrawl.dev/v2/mcp --header "Authorization: Bearer $FIRECRAWL_API_KEY"
```
Local stdio (the docs show a pinned version, currently `3.40.0`; check npm for the latest):
```bash
claude mcp add firecrawl -e FIRECRAWL_API_KEY=fc-YOUR-KEY -- npx -y firecrawl-mcp@3.40.0
```
The two hosted `claude mcp add` lines are inferred from the documented URLs (the page gives URLs, not the Claude Code syntax). Prefer the OAuth line; if it fails, use the API-key line.

Use: try the candidate demo URLs and see exactly what markdown and word count come back before coding the checks. This is exploration only; the shipped app calls `POST https://api.firecrawl.dev/v2/scrape` directly with `FIRECRAWL_API_KEY`.

### 3. Supabase MCP, scoped (hardening of the existing entry)
Source: https://supabase.com/docs/guides/ai-tools/mcp

Once the project exists, scope the server so an agent cannot touch other projects, and keep it read-only except during the one schema step:
```bash
claude mcp add --transport http supabase "https://mcp.supabase.com/mcp?project_ref=YOUR_PROJECT_REF&read_only=true" --scope project
```
Quote the URL; the `?` and `&` break unquoted in zsh. Drop `read_only=true` only for the migration, then restore it. If the plugin entry stays, authenticate it via `/mcp`; the scoped line above is for the stricter setup.

## Considered and rejected
- **SendAI Solana Agent Kit MCP** (`solana-mcp`): runs locally and needs a Solana private key and RPC URL in env. It is for agents that move funds; this project only needs documentation help. Putting a keypair in an agent's environment is unnecessary risk.
- **Community hosted "sol-mcp"** that requires a GitHub-issued API key: unofficial, adds a third party between the agent and the code. The official server covers the need.
- **Solana wallet/transaction MCPs in general:** the `solana-dev` skill forbids signing or sending without explicit user approval and asks agents never to hold private keys. Keep it that way; devnet funding goes through `solana airdrop` or Surfpool, run by a person or an approved command.

## Keys the project needs (collect once, put in `.env.local`, never in `.mcp.json`)
`FIRECRAWL_API_KEY`, `SUPABASE_URL` and keys, `ELEVENLABS_API_KEY` (P1 only), a devnet RPC URL, and the verifier keypair (devnet-only, generated for this project). The repo needs `.env.example` and a `.gitignore` entry for `.env*` and keypair JSON before the first commit.

## Suggested order
1. `claude mcp add --transport http solana-mcp https://mcp.solana.com/mcp`
2. Authenticate `supabase` and `vercel` through `/mcp`.
3. Add Firecrawl (OAuth line) once an account exists.
4. Authenticate ElevenLabs only if P1 audio starts.
