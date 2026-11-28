import Link from "next/link";
import { claimsAffordable, formatSol, poolRemainingPercent } from "@/lib/client/lamports";
import type { CampaignDto } from "@/lib/shared/types";

type Props = {
  campaign: CampaignDto;
  onClaim: (campaign: CampaignDto) => void;
};

export function CampaignCard({ campaign, onClaim }: Props) {
  const percent = poolRemainingPercent(campaign.remainingLamports, campaign.rewardLamports, campaign.claimsCount);
  const affordable = claimsAffordable(campaign.remainingLamports, campaign.rewardLamports);
  const claimable = campaign.isActive && affordable > 0n;

  return (
    <article className="sb-card sb-campaign" data-claimable={claimable}>
      <div className="sb-campaign__chips">
        <span className="sb-chip">{campaign.targetDomain}</span>
        {claimable ? null : <span className="sb-chip sb-chip--warning">{campaign.isActive ? "Pool empty" : "Closed"}</span>}
      </div>
      <h3 className="sb-campaign__title">
        <Link href={`/campaigns/${campaign.pda}`} className="sb-campaign__link">
          {campaign.title}
        </Link>
      </h3>
      <p className="sb-body sb-campaign__pitch">{campaign.pitch}</p>
      <div className="sb-campaign__reward">
        <span className="sb-campaign__amount">{formatSol(campaign.rewardLamports)} SOL</span>
        <span className="sb-small">per verified post</span>
      </div>
      <div className="sb-campaign__pool">
        <div
          className="sb-progress"
          role="progressbar"
          aria-label="Pool remaining"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
        <p className="sb-small">
          {formatSol(campaign.remainingLamports)} SOL left, {campaign.claimsCount}{" "}
          {campaign.claimsCount === 1 ? "claim" : "claims"} paid
        </p>
      </div>
      <button
        type="button"
        className="sb-button sb-button--block sb-campaign__claim"
        disabled={!claimable}
        onClick={() => onClaim(campaign)}
        aria-label={`Claim reward from ${campaign.title}`}
      >
        Claim
      </button>
    </article>
  );
}
