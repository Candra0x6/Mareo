export type CampaignDto = {
  pda: string;
  creator: string;
  verifier: string;
  campaignId: string;
  title: string;
  pitch: string;
  targetDomain: string;
  keyword: string;
  minWordCount: number;
  rewardLamports: string;
  remainingLamports: string;
  claimsCount: number;
  isActive: boolean;
  createdAt: string;
  audioUrl: string | null;
};

export type CampaignsResponse = { campaigns: CampaignDto[] };

export type RegisterCampaignRequest = {
  pda: string;
  signature: string;
  title: string;
  pitch: string;
  keyword: string;
};

export type VerifyRequest = { campaign: string; url: string; wallet: string };

export type RejectReason =
  | "campaign_inactive"
  | "pool_empty"
  | "scrape_failed"
  | "keyword_missing"
  | "domain_missing"
  | "too_short"
  | "code_missing"
  | "unsafe_url";

export type DuplicateReason = "url" | "content" | "onchain";

export type VerifyPaid = {
  status: "paid";
  signature: string;
  explorerUrl: string;
  rewardLamports: string;
  wordCount: number;
  snippet: string;
  elapsedMs: number;
};

export type VerifyDuplicate = { status: "duplicate"; reason: DuplicateReason };

export type VerifyRejected = {
  status: "rejected";
  reason: RejectReason;
  message: string;
};

export type VerifyResponse = VerifyPaid | VerifyDuplicate | VerifyRejected;

export type PayoutDto = {
  campaign: string;
  promoter: string;
  rewardLamports: string;
  signature: string;
  explorerUrl: string;
  claimedAt: string;
};

export type PayoutsResponse = { payouts: PayoutDto[] };

export type ApiErrorCode =
  | "invalid_input"
  | "not_found"
  | "campaign_not_found"
  | "already_registered"
  | "not_on_chain"
  | "rate_limited"
  | "chain_unavailable"
  | "server_misconfigured";

export type ApiError = { error: ApiErrorCode; details?: string[] };
