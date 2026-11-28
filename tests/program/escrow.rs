use anchor_lang::{
    solana_program::{instruction::Instruction, pubkey::Pubkey, rent::Rent, system_program},
    AccountDeserialize, Space, InstructionData, ToAccountMetas,
};
use litesvm::LiteSVM;
use sha2::{Digest, Sha256};
use solana_keypair::Keypair;
use solana_signer::Signer;
use solana_transaction::Transaction;
use solbuzz_escrow::{accounts, instruction, Campaign, ClaimReceipt, EscrowError};

const SOL: u64 = 1_000_000_000;
const REWARD: u64 = 50_000_000;
const POOL: u64 = 200_000_000;

fn program_id() -> Pubkey {
    solbuzz_escrow::ID
}

struct Env {
    svm: LiteSVM,
    creator: Keypair,
    verifier: Keypair,
    promoter: Pubkey,
    campaign: Pubkey,
}

fn hash(s: &str) -> [u8; 32] {
    Sha256::digest(s.as_bytes()).into()
}

fn campaign_pda(creator: &Pubkey, id: u64) -> Pubkey {
    Pubkey::find_program_address(
        &[b"campaign", creator.as_ref(), &id.to_le_bytes()],
        &program_id(),
    )
    .0
}

fn receipt_pda(campaign: &Pubkey, url_hash: &[u8; 32]) -> Pubkey {
    Pubkey::find_program_address(&[b"claim", campaign.as_ref(), url_hash], &program_id()).0
}

fn send(svm: &mut LiteSVM, payer: &Keypair, ix: Instruction) -> Result<(), String> {
    svm.expire_blockhash();
    let tx = Transaction::new_signed_with_payer(
        &[ix],
        Some(&payer.pubkey()),
        &[payer],
        svm.latest_blockhash(),
    );
    svm.send_transaction(tx)
        .map(|_| ())
        .map_err(|e| format!("{:?} {}", e.err, e.meta.logs.join("\n")))
}

fn create_ix(creator: &Pubkey, id: u64, domain: &str, reward: u64, pool: u64, verifier: &Pubkey) -> Instruction {
    Instruction {
        program_id: program_id(),
        accounts: accounts::CreateCampaign {
            creator: *creator,
            campaign: campaign_pda(creator, id),
            system_program: system_program::ID,
        }
        .to_account_metas(None),
        data: instruction::CreateCampaign {
            campaign_id: id,
            target_domain: domain.to_string(),
            reward_lamports: reward,
            pool_lamports: pool,
            min_word_count: 40,
            verifier: *verifier,
        }
        .data(),
    }
}

fn claim_ix(verifier: &Pubkey, campaign: &Pubkey, promoter: &Pubkey, url: [u8; 32], content: [u8; 32]) -> Instruction {
    Instruction {
        program_id: program_id(),
        accounts: accounts::ClaimBounty {
            verifier: *verifier,
            campaign: *campaign,
            promoter: *promoter,
            claim_receipt: receipt_pda(campaign, &url),
            system_program: system_program::ID,
        }
        .to_account_metas(None),
        data: instruction::ClaimBounty {
            url_hash: url,
            content_hash: content,
        }
        .data(),
    }
}

fn close_ix(signer: &Pubkey, campaign: &Pubkey) -> Instruction {
    Instruction {
        program_id: program_id(),
        accounts: accounts::CloseCampaign {
            creator: *signer,
            campaign: *campaign,
        }
        .to_account_metas(None),
        data: instruction::CloseCampaign {}.data(),
    }
}

fn setup_with(reward: u64, pool: u64) -> Env {
    let mut svm = LiteSVM::new();
    let so = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../target/deploy/solbuzz_escrow.so");
    svm.add_program_from_file(program_id(), so).unwrap();
    let creator = Keypair::new();
    let verifier = Keypair::new();
    svm.airdrop(&creator.pubkey(), 10 * SOL).unwrap();
    svm.airdrop(&verifier.pubkey(), 10 * SOL).unwrap();
    let ix = create_ix(&creator.pubkey(), 1, "hack.dev3pack.xyz", reward, pool, &verifier.pubkey());
    send(&mut svm, &creator, ix).unwrap();
    let campaign = campaign_pda(&creator.pubkey(), 1);
    Env {
        svm,
        creator,
        verifier,
        promoter: Keypair::new().pubkey(),
        campaign,
    }
}

fn setup() -> Env {
    setup_with(REWARD, POOL)
}

fn campaign_state(svm: &LiteSVM, key: &Pubkey) -> Campaign {
    let acc = svm.get_account(key).unwrap();
    Campaign::try_deserialize(&mut acc.data.as_slice()).unwrap()
}

fn code(name: EscrowError) -> String {
    format!("Custom({})", 6000 + name as u32)
}

fn assert_err(result: Result<(), String>, expected: &str) {
    let err = result.expect_err("expected failure");
    assert!(err.contains(expected), "expected {expected} in {err}");
}

#[test]
fn create_campaign_stores_fields_and_funds_pda() {
    let env = setup();
    let state = campaign_state(&env.svm, &env.campaign);
    assert_eq!(state.creator, env.creator.pubkey());
    assert_eq!(state.verifier, env.verifier.pubkey());
    assert_eq!(state.campaign_id, 1);
    assert_eq!(state.target_domain, "hack.dev3pack.xyz");
    assert_eq!(state.reward_lamports, REWARD);
    assert_eq!(state.remaining_lamports, POOL);
    assert_eq!(state.min_word_count, 40);
    assert_eq!(state.claims_count, 0);
    assert!(state.is_active);
    let acc = env.svm.get_account(&env.campaign).unwrap();
    let rent = Rent::default().minimum_balance(acc.data.len());
    assert_eq!(acc.lamports, rent + POOL);
}

#[test]
fn create_campaign_rejects_invalid_params() {
    let mut env = setup();
    let c = Keypair::new();
    env.svm.airdrop(&c.pubkey(), 10 * SOL).unwrap();
    let v = env.verifier.pubkey();
    let zero = create_ix(&c.pubkey(), 7, "a.io", 0, POOL, &v);
    assert_err(send(&mut env.svm, &c, zero), &code(EscrowError::InvalidReward));
    let low = create_ix(&c.pubkey(), 8, "a.io", REWARD, REWARD - 1, &v);
    assert_err(send(&mut env.svm, &c, low), &code(EscrowError::InsufficientPool));
    let long = "x".repeat(65);
    let dom = create_ix(&c.pubkey(), 9, &long, REWARD, POOL, &v);
    assert_err(send(&mut env.svm, &c, dom), &code(EscrowError::DomainTooLong));
    let max = "x".repeat(64);
    let ok = create_ix(&c.pubkey(), 10, &max, REWARD, POOL, &v);
    send(&mut env.svm, &c, ok).unwrap();
}

#[test]
fn claim_pays_promoter_and_writes_receipt() {
    let mut env = setup();
    let url = hash("example.com/post");
    let content = hash("hello world");
    let before = env.svm.get_account(&env.campaign).unwrap().lamports;
    let ix = claim_ix(&env.verifier.pubkey(), &env.campaign, &env.promoter, url, content);
    send(&mut env.svm, &env.verifier, ix).unwrap();
    let state = campaign_state(&env.svm, &env.campaign);
    assert_eq!(state.remaining_lamports, POOL - REWARD);
    assert_eq!(state.claims_count, 1);
    let after = env.svm.get_account(&env.campaign).unwrap().lamports;
    assert_eq!(before - after, REWARD);
    assert_eq!(env.svm.get_account(&env.promoter).unwrap().lamports, REWARD);
    let racc = env.svm.get_account(&receipt_pda(&env.campaign, &url)).unwrap();
    let receipt = ClaimReceipt::try_deserialize(&mut racc.data.as_slice()).unwrap();
    assert_eq!(receipt.campaign, env.campaign);
    assert_eq!(receipt.promoter, env.promoter);
    assert_eq!(receipt.url_hash, url);
    assert_eq!(receipt.content_hash, content);
    assert_eq!(receipt.reward_lamports, REWARD);
}

#[test]
fn duplicate_url_hash_fails() {
    let mut env = setup();
    let url = hash("example.com/post");
    let ix = claim_ix(&env.verifier.pubkey(), &env.campaign, &env.promoter, url, hash("a"));
    send(&mut env.svm, &env.verifier, ix).unwrap();
    let other = Keypair::new().pubkey();
    let again = claim_ix(&env.verifier.pubkey(), &env.campaign, &other, url, hash("b"));
    assert!(send(&mut env.svm, &env.verifier, again).is_err());
    assert_eq!(campaign_state(&env.svm, &env.campaign).claims_count, 1);
    assert!(env.svm.get_account(&other).is_none());
}

#[test]
fn wrong_verifier_fails() {
    let mut env = setup();
    let rogue = Keypair::new();
    env.svm.airdrop(&rogue.pubkey(), SOL).unwrap();
    let ix = claim_ix(&rogue.pubkey(), &env.campaign, &env.promoter, hash("u"), hash("c"));
    assert_err(send(&mut env.svm, &rogue, ix), &code(EscrowError::InvalidVerifier));
    let creator_ix = claim_ix(&env.creator.pubkey(), &env.campaign, &env.promoter, hash("u"), hash("c"));
    assert_err(send(&mut env.svm, &env.creator, creator_ix), &code(EscrowError::InvalidVerifier));
}

#[test]
fn inactive_campaign_fails() {
    let mut env = setup();
    let close = close_ix(&env.creator.pubkey(), &env.campaign);
    send(&mut env.svm, &env.creator, close).unwrap();
    let ix = claim_ix(&env.verifier.pubkey(), &env.campaign, &env.promoter, hash("u"), hash("c"));
    assert_err(send(&mut env.svm, &env.verifier, ix), &code(EscrowError::CampaignInactive));
}

#[test]
fn pool_exhausted_fails() {
    let mut env = setup_with(REWARD, REWARD * 2);
    for i in 0..2 {
        let ix = claim_ix(&env.verifier.pubkey(), &env.campaign, &env.promoter, hash(&format!("u{i}")), hash("c"));
        send(&mut env.svm, &env.verifier, ix).unwrap();
    }
    let ix = claim_ix(&env.verifier.pubkey(), &env.campaign, &env.promoter, hash("u9"), hash("c"));
    assert_err(send(&mut env.svm, &env.verifier, ix), &code(EscrowError::InsufficientPool));
    let acc = env.svm.get_account(&env.campaign).unwrap();
    assert_eq!(acc.lamports, Rent::default().minimum_balance(acc.data.len()));
}

#[test]
fn over_reward_fails() {
    let mut env = setup_with(REWARD, REWARD + 1);
    let ix = claim_ix(&env.verifier.pubkey(), &env.campaign, &env.promoter, hash("u1"), hash("c"));
    send(&mut env.svm, &env.verifier, ix).unwrap();
    let ix = claim_ix(&env.verifier.pubkey(), &env.campaign, &env.promoter, hash("u2"), hash("c"));
    assert_err(send(&mut env.svm, &env.verifier, ix), &code(EscrowError::InsufficientPool));
    assert_eq!(campaign_state(&env.svm, &env.campaign).remaining_lamports, 1);
}

#[test]
fn close_by_non_creator_fails() {
    let mut env = setup();
    let rogue = Keypair::new();
    env.svm.airdrop(&rogue.pubkey(), SOL).unwrap();
    let ix = close_ix(&rogue.pubkey(), &env.campaign);
    assert_err(send(&mut env.svm, &rogue, ix), &code(EscrowError::InvalidCreator));
    let ix = close_ix(&env.verifier.pubkey(), &env.campaign);
    assert_err(send(&mut env.svm, &env.verifier, ix), &code(EscrowError::InvalidCreator));
    assert!(campaign_state(&env.svm, &env.campaign).is_active);
}

#[test]
fn close_returns_exact_remaining_and_second_close_fails() {
    let mut env = setup();
    let ix = claim_ix(&env.verifier.pubkey(), &env.campaign, &env.promoter, hash("u"), hash("c"));
    send(&mut env.svm, &env.verifier, ix).unwrap();
    let creator_before = env.svm.get_account(&env.creator.pubkey()).unwrap().lamports;
    let pda_before = env.svm.get_account(&env.campaign).unwrap().lamports;
    let ix = close_ix(&env.creator.pubkey(), &env.campaign);
    send(&mut env.svm, &env.creator, ix).unwrap();
    let remaining = POOL - REWARD;
    let creator_after = env.svm.get_account(&env.creator.pubkey()).unwrap().lamports;
    let pda_after = env.svm.get_account(&env.campaign).unwrap().lamports;
    assert_eq!(pda_before - pda_after, remaining);
    assert_eq!(creator_after - creator_before, remaining - 5_000);
    let acc = env.svm.get_account(&env.campaign).unwrap();
    assert_eq!(pda_after, Rent::default().minimum_balance(acc.data.len()));
    let state = campaign_state(&env.svm, &env.campaign);
    assert!(!state.is_active);
    assert_eq!(state.remaining_lamports, 0);
    let again = close_ix(&env.creator.pubkey(), &env.campaign);
    assert_err(send(&mut env.svm, &env.creator, again), &code(EscrowError::CampaignInactive));
    assert_eq!(env.svm.get_account(&env.campaign).unwrap().lamports, pda_after);
}

#[test]
fn promoter_aliasing_verifier_still_pays_exact_reward() {
    let mut env = setup();
    let v = env.verifier.pubkey();
    let url = hash("u");
    let before = env.svm.get_account(&v).unwrap().lamports;
    let rent = Rent::default().minimum_balance(8 + ClaimReceipt::INIT_SPACE);
    let ix = claim_ix(&v, &env.campaign, &v, url, hash("c"));
    send(&mut env.svm, &env.verifier, ix).unwrap();
    let after = env.svm.get_account(&v).unwrap().lamports;
    assert_eq!(after, before + REWARD - rent - 5_000);
    assert_eq!(campaign_state(&env.svm, &env.campaign).remaining_lamports, POOL - REWARD);
}
