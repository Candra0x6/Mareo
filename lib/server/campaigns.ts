import type { CampaignDto } from "../shared/types";
import type { CampaignAccount } from "../solana/program";
import type { CampaignMeta } from "./store/store";

export function toCampaignDto(pda: string, chain: CampaignAccount, meta: CampaignMeta): CampaignDto {
  return {
    pda,
    creator: chain.creator,
    verifier: chain.verifier,
    campaignId: chain.campaignId.toString(),
    title: meta.title,
    pitch: meta.pitch,
    targetDomain: chain.targetDomain,
    keyword: meta.keyword,
    minWordCount: chain.minWordCount,
    rewardLamports: chain.rewardLamports.toString(),
    remainingLamports: chain.remainingLamports.toString(),
    claimsCount: chain.claimsCount,
    isActive: chain.isActive,
    createdAt: new Date(Number(chain.createdAt) * 1000).toISOString(),
    audioUrl: meta.audioUrl,
  };
}
