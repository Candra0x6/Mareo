use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};

declare_id!("Gw9HvRtTmDmTwgNvYFDQ3sxCX843GSYxWuoHmWfUX334");

pub const MAX_DOMAIN_LEN: usize = 64;

#[program]
pub mod solbuzz_escrow {
    use super::*;

    pub fn create_campaign(
        ctx: Context<CreateCampaign>,
        campaign_id: u64,
        target_domain: String,
        reward_lamports: u64,
        pool_lamports: u64,
        min_word_count: u16,
        verifier: Pubkey,
    ) -> Result<()> {
        require!(reward_lamports > 0, EscrowError::InvalidReward);
        require!(pool_lamports >= reward_lamports, EscrowError::InsufficientPool);
        require!(
            target_domain.len() <= MAX_DOMAIN_LEN,
            EscrowError::DomainTooLong
        );

        let campaign = &mut ctx.accounts.campaign;
        campaign.creator = ctx.accounts.creator.key();
        campaign.verifier = verifier;
        campaign.campaign_id = campaign_id;
        campaign.target_domain = target_domain;
        campaign.reward_lamports = reward_lamports;
        campaign.remaining_lamports = pool_lamports;
        campaign.min_word_count = min_word_count;
        campaign.claims_count = 0;
        campaign.is_active = true;
        campaign.created_at = Clock::get()?.unix_timestamp;
        campaign.bump = ctx.bumps.campaign;

        transfer(
            CpiContext::new(
                ctx.accounts.system_program.key(),
                Transfer {
                    from: ctx.accounts.creator.to_account_info(),
                    to: ctx.accounts.campaign.to_account_info(),
                },
            ),
            pool_lamports,
        )?;
        Ok(())
    }

    pub fn claim_bounty(
        ctx: Context<ClaimBounty>,
        url_hash: [u8; 32],
        content_hash: [u8; 32],
    ) -> Result<()> {
        let reward = ctx.accounts.campaign.reward_lamports;
        require!(
            ctx.accounts.campaign.remaining_lamports >= reward,
            EscrowError::InsufficientPool
        );

        let campaign_info = ctx.accounts.campaign.to_account_info();
        let minimum = Rent::get()?.minimum_balance(campaign_info.data_len());
        let after = campaign_info
            .lamports()
            .checked_sub(reward)
            .ok_or(EscrowError::MathOverflow)?;
        require!(after >= minimum, EscrowError::InsufficientPool);

        let promoter_info = ctx.accounts.promoter.to_account_info();
        let promoter_after = promoter_info
            .lamports()
            .checked_add(reward)
            .ok_or(EscrowError::MathOverflow)?;

        let now = Clock::get()?.unix_timestamp;
        let campaign = &mut ctx.accounts.campaign;
        campaign.remaining_lamports = campaign
            .remaining_lamports
            .checked_sub(reward)
            .ok_or(EscrowError::MathOverflow)?;
        campaign.claims_count = campaign
            .claims_count
            .checked_add(1)
            .ok_or(EscrowError::MathOverflow)?;
        let campaign_key = campaign.key();

        **campaign_info.try_borrow_mut_lamports()? = after;
        **promoter_info.try_borrow_mut_lamports()? = promoter_after;

        let receipt = &mut ctx.accounts.claim_receipt;
        receipt.campaign = campaign_key;
        receipt.promoter = ctx.accounts.promoter.key();
        receipt.url_hash = url_hash;
        receipt.content_hash = content_hash;
        receipt.reward_lamports = reward;
        receipt.claimed_at = now;
        receipt.bump = ctx.bumps.claim_receipt;

        emit!(ClaimPaid {
            campaign: campaign_key,
            promoter: receipt.promoter,
            url_hash,
            reward_lamports: reward,
        });
        Ok(())
    }

    pub fn close_campaign(ctx: Context<CloseCampaign>) -> Result<()> {
        let refund = ctx.accounts.campaign.remaining_lamports;
        let campaign_info = ctx.accounts.campaign.to_account_info();
        let minimum = Rent::get()?.minimum_balance(campaign_info.data_len());
        let campaign_after = campaign_info
            .lamports()
            .checked_sub(refund)
            .ok_or(EscrowError::MathOverflow)?;
        require!(campaign_after >= minimum, EscrowError::MathOverflow);

        let creator_info = ctx.accounts.creator.to_account_info();
        let creator_after = creator_info
            .lamports()
            .checked_add(refund)
            .ok_or(EscrowError::MathOverflow)?;

        let campaign = &mut ctx.accounts.campaign;
        campaign.is_active = false;
        campaign.remaining_lamports = 0;

        **campaign_info.try_borrow_mut_lamports()? = campaign_after;
        **creator_info.try_borrow_mut_lamports()? = creator_after;
        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(campaign_id: u64)]
pub struct CreateCampaign<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(
        init,
        payer = creator,
        space = 8 + Campaign::INIT_SPACE,
        seeds = [b"campaign", creator.key().as_ref(), &campaign_id.to_le_bytes()],
        bump
    )]
    pub campaign: Account<'info, Campaign>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(url_hash: [u8; 32])]
pub struct ClaimBounty<'info> {
    #[account(mut)]
    pub verifier: Signer<'info>,
    #[account(
        mut,
        constraint = campaign.verifier == verifier.key() @ EscrowError::InvalidVerifier,
        constraint = campaign.is_active @ EscrowError::CampaignInactive
    )]
    pub campaign: Account<'info, Campaign>,
    #[account(mut)]
    pub promoter: SystemAccount<'info>,
    #[account(
        init,
        payer = verifier,
        space = 8 + ClaimReceipt::INIT_SPACE,
        seeds = [b"claim", campaign.key().as_ref(), url_hash.as_ref()],
        bump
    )]
    pub claim_receipt: Account<'info, ClaimReceipt>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CloseCampaign<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(
        mut,
        has_one = creator @ EscrowError::InvalidCreator,
        constraint = campaign.is_active @ EscrowError::CampaignInactive
    )]
    pub campaign: Account<'info, Campaign>,
}

#[account]
#[derive(InitSpace)]
pub struct Campaign {
    pub creator: Pubkey,
    pub verifier: Pubkey,
    pub campaign_id: u64,
    #[max_len(64)]
    pub target_domain: String,
    pub reward_lamports: u64,
    pub remaining_lamports: u64,
    pub min_word_count: u16,
    pub claims_count: u32,
    pub is_active: bool,
    pub created_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct ClaimReceipt {
    pub campaign: Pubkey,
    pub promoter: Pubkey,
    pub url_hash: [u8; 32],
    pub content_hash: [u8; 32],
    pub reward_lamports: u64,
    pub claimed_at: i64,
    pub bump: u8,
}

#[event]
pub struct ClaimPaid {
    pub campaign: Pubkey,
    pub promoter: Pubkey,
    pub url_hash: [u8; 32],
    pub reward_lamports: u64,
}

#[error_code]
pub enum EscrowError {
    #[msg("Campaign is not active")]
    CampaignInactive,
    #[msg("Pool cannot cover the reward")]
    InsufficientPool,
    #[msg("Signer is not the campaign verifier")]
    InvalidVerifier,
    #[msg("Signer is not the campaign creator")]
    InvalidCreator,
    #[msg("Reward must be greater than zero")]
    InvalidReward,
    #[msg("Target domain exceeds 64 bytes")]
    DomainTooLong,
    #[msg("Arithmetic overflow")]
    MathOverflow,
}
