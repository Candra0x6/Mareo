import Link from "next/link";
import { claimsAffordable, formatSol, poolRemainingPercent } from "@/lib/client/lamports";
import type { CampaignDto } from "@/lib/shared/types";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { UsersIcon } from "@/components/ui/Icons";
import { CampaignAvatar } from "./CampaignAvatar";

type Props = {
  campaign: CampaignDto;
  onClaim: (campaign: CampaignDto) => void;
  preview?: boolean;
};

export function CampaignCard({ campaign, onClaim, preview = false }: Props) {
  const percent = poolRemainingPercent(campaign.remainingLamports, campaign.rewardLamports, campaign.claimsCount);
  const affordable = claimsAffordable(campaign.remainingLamports, campaign.rewardLamports);
  const claimable = campaign.isActive && affordable > 0n;

  return (
    <article className="sb-card sb-campaign" data-claimable={claimable} data-preview={preview}>
      <div className="sb-campaign__cover">
        <CampaignAvatar seed={campaign.pda} keyword={campaign.keyword} title={campaign.title} />
        <span className="sb-chip sb-chip--glass sb-campaign__domain">{campaign.targetDomain}</span>
        <span className={`sb-chip sb-campaign__status ${claimable ? "sb-chip--success" : "sb-chip--warning"}`}>
          {claimable ? "Live" : campaign.isActive ? "Pool empty" : "Ended"}
        </span>
      </div>
      <div className="sb-campaign__body">
        <div className="sb-campaign__heading">
          <h3 className="sb-campaign__title">
            {preview ? (
              campaign.title
            ) : (
              <Link href={`/campaigns/${campaign.pda}`} className="sb-campaign__link">
                {campaign.title}
              </Link>
            )}
          </h3>
          <p className="sb-campaign__pitch">{campaign.pitch}</p>
        </div>
        <div className="sb-campaign__stats">
          <div className="sb-campaign__reward">
            <span className="sb-campaign__amount">{formatSol(campaign.rewardLamports)}</span>
            <span className="sb-campaign__unit">SOL</span>
            <span className="sb-small sb-campaign__per">per post</span>
          </div>
          <ProgressRing percent={percent} label="Pool remaining" />
        </div>
        <div className="sb-campaign__chips">
          <span className="sb-chip sb-chip--plain">
            <UsersIcon size={14} />
            {campaign.claimsCount} {campaign.claimsCount === 1 ? "claim" : "claims"}
          </span>
          <span className="sb-chip sb-chip--plain">{formatSol(campaign.remainingLamports)} SOL left</span>
        </div>
        <button
          type="button"
          className="sb-button sb-button--block sb-campaign__claim"
          disabled={!claimable || preview}
          onClick={() => onClaim(campaign)}
          aria-label={`Claim reward from ${campaign.title}`}
        >
          Claim
        </button>
      </div>
    </article>
  );
}
