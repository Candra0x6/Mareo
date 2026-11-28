# 01 — Program engineer (Anchor escrow)

## Context — read first
- `docs/handoffs/00-decisions.md`, `00-overview.md`, `contracts.md` (section 1 and the hash rules are the spec).
- `docs/research/research.md`: section 2 (stack), section 4 risks 3, 4, 5, 10.
- `docs/research/skills.md`: role 1. `docs/research/mcp.md`: Solana Developer MCP.
- `PRD.md` sections 6 and 7 (intent only; where it conflicts with `contracts.md`, `contracts.md` wins).

## Tools — skills and MCP
Load in order: `solana-dev` (read its `references/security.md`, `testing.md`, `compatibility-matrix.md` before coding), `mattpocock-skills:tdd` (one failing test, then minimum code, seam = instruction handlers via LiteSVM), `mattpocock-skills:diagnosing-bugs` (only for resistant toolchain errors), `work:security-review` (final pass).
MCP: Solana Developer MCP `https://mcp.solana.com/mcp` if the PM has added it (use `program_autofixer` on the program). If not present, use `solana-dev` references and the Anchor docs. Prefix CLI calls with `NO_DNA=1`. Local toolchain: anchor-cli 1.0.1, solana-cli 3.1.14, surfpool 1.2.0, rustc 1.99.1. Do NOT load `dapp`, `soroban` or any Stellar skill.

## Owned paths
`programs/**`, `Anchor.toml`, root `Cargo.toml`, `Cargo.lock`, `idl/**`, `tests/program/**`. Nothing else.

## Responsibilities
Design, implement, test and deploy to devnet the `solbuzz_escrow` program exactly as in `contracts.md` section 1, and publish the IDL for the backend.

## Scope
### In scope
- Anchor program with `create_campaign`, `claim_bounty`, `close_campaign`, accounts, errors, `ClaimPaid` event.
- Tests, IDL export to `idl/solbuzz_escrow.json`, devnet deploy, report of program id and deploy signature.

### Out of scope
SPL tokens/USDC, reputation, multi-verifier logic, any TypeScript client (02 generates it with Codama), UI, scripts for seeding (04), upgrade-authority transfer, mainnet.

## Objectives
A program that cannot pay twice for the same `(campaign, url_hash)`, cannot be drained by a non-verifier, and cannot take a campaign below its rent-exempt minimum.

## Requirements
- P0: Seeds and fields exactly as in `contracts.md`; `campaign_id` is `u64` (PRD defect: String seeds are capped at 32 bytes).
- P0: `create_campaign` rejects `reward_lamports == 0`, `pool_lamports < reward_lamports`, domain over 64 bytes; moves the pool via system transfer CPI.
- P0: `claim_bounty` checks: signer is `campaign.verifier`, campaign active, enough `remaining_lamports`, PDA keeps rent-exempt minimum after payout; receipt `init` is the duplicate guard; all arithmetic checked (PRD defect: escrow arithmetic).
- P0: `claim_bounty` verifier pays receipt rent (PRD defect: receipt rent).
- P0: `close_campaign` only creator, returns exactly `remaining_lamports`, never returns rent twice, soft close, a second close returns 0 and does not error destructively (define: errors with `CampaignInactive`).
- P0: Anchor pinned to the latest 1.0.x patch (PRD defect: advisories); Anchor 1.0 rejects duplicate mutable accounts, so `promoter` must not alias `verifier` in tests unless intended and documented in the report.
- P0: Tests through LiteSVM or Mollusk (agreed seam: instruction handlers): happy path, duplicate url_hash fails, wrong verifier fails, inactive campaign fails, pool exhausted fails, over-reward fails, close by non-creator fails, close returns exact lamports.
- P0: Devnet deploy and a smoke claim on devnet (using a verifier keypair outside the repo).
- P1: Surfpool integration run of the same scenarios; `work:security-review` pass with findings fixed.
- P2: full account close variant; compute-unit measurement noted in report.

## Dependencies
- Needs from user (see `00-decisions.md` ASK USER 3): permission to create throwaway devnet keypairs outside the repo (`~/.config/solbuzz/`, chmod 600) and to airdrop devnet SOL. Never print keypair contents, never place them in the repo.
- Provides to 02: `idl/solbuzz_escrow.json`, program id. Provides to 04: devnet program id, deploy signature.

## Constraints
No comments in Rust (including `///`). Never `git commit`/`git add -A`. No mainnet RPC. No unsafe unless justified in the report. Standing rules in `00-overview.md` apply.

## Deliverables
- P0: `programs/solbuzz_escrow/**`, `Anchor.toml`, `Cargo.toml`.
- P0: `idl/solbuzz_escrow.json`, published within the first hour (before deploy is finished) so 02 is unblocked; re-publish if it changes and tell the PM.
- P0: `tests/program/**` green.
- P0: report with program id, devnet deploy signature, test command and its output summary, list of deviations from `contracts.md` (should be none).
- P1: security review notes in the report.

## Acceptance criteria
1. `anchor build` succeeds; IDL file exists and contains the 3 instructions and 2 accounts with the field names in `contracts.md`.
2. The test command exits 0 and covers every case listed under Requirements P0.
3. A devnet transaction signature for a successful `claim_bounty` exists and the PM can open it on the explorer.
4. A second `claim_bounty` with the same `url_hash` fails on devnet.
5. `grep -rn "//" programs --include=*.rs` shows no comment lines.
6. `Anchor.toml` and `Cargo.lock` pin an Anchor 1.0.x version at or above the latest patch the PM was told.
