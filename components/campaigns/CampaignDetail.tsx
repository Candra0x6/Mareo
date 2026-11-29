"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchCampaign, fetchPayouts } from "@/lib/client/api";
import { claimsAffordable, formatSol, poolRemainingPercent } from "@/lib/client/lamports";
import { shortAddress, timeAgo } from "@/lib/client/format";
import { explorerAddressUrl } from "@/lib/client/config";
import type { CampaignDto, PayoutDto } from "@/lib/shared/types";
import { BlueButton, BlueLink } from "@/components/ui/BlueButton";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { CampaignAvatar } from "./CampaignAvatar";
import { AudioPitch } from "./AudioPitch";
import { ClaimSheet } from "./ClaimSheet";

type DetailState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error" }
  | { status: "ready"; campaign: CampaignDto; payouts: PayoutDto[] };

async function loadDetail(pda: string): Promise<DetailState> {
  const [campaign, payouts] = await Promise.all([fetchCampaign(pda), fetchPayouts({ campaign: pda, limit: 10 })]);
  if (!campaign.ok) return campaign.status === 404 ? { status: "missing" } : { status: "error" };
  return { status: "ready", campaign: campaign.data, payouts: payouts.ok ? payouts.data : [] };
}

export function CampaignDetail({ pda }: { pda: string }) {
  const [state, setState] = useState<DetailState>({ status: "loading" });
  const [sheetOpen, setSheetOpen] = useState(false);

  const refresh = useCallback(async () => {
    setState(await loadDetail(pda));
  }, [pda]);

  useEffect(() => {
    let active = true;
    void loadDetail(pda).then((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
    };
  }, [pda]);

  if (state.status === "loading") {
    return (
      <div className="sb-container sb-detail" aria-busy="true">
        <div className="sb-skeleton" style={{ height: 56, width: "60%" }} />
        <div className="sb-skeleton" style={{ height: 240 }} />
      </div>
    );
  }

  if (state.status === "missing" || state.status === "error") {
    return (
      <div className="sb-container sb-detail">
        <div className="sb-card sb-card--pad sb-empty">
          <h1 className="sb-result__title">
            {state.status === "missing" ? "Campaign not found" : "Campaign did not load"}
          </h1>
          <p className="sb-body">
            {state.status === "missing"
              ? "This link does not match a registered campaign."
              : "Check your connection and try again."}
          </p>
          {state.status === "error" ? (
            <BlueButton onClick={() => void refresh()}>Try again</BlueButton>
          ) : (
            <BlueLink href="/campaigns">Browse campaigns</BlueLink>
          )}
        </div>
      </div>
    );
  }

  const { campaign, payouts } = state;
  const percent = poolRemainingPercent(campaign.remainingLamports, campaign.rewardLamports, campaign.claimsCount);
  const claimable = campaign.isActive && claimsAffordable(campaign.remainingLamports, campaign.rewardLamports) > 0n;

  return (
    <div className="sb-container sb-detail">
      <header className="sb-detail__header">
        <div className="sb-detail__identity">
          <span className="sb-detail__avatar">
            <CampaignAvatar seed={campaign.pda} keyword={campaign.keyword} title={campaign.title} size={72} />
          </span>
          <div className="sb-campaign__chips">
            <span className="sb-chip">{campaign.targetDomain}</span>
            {claimable ? (
              <span className="sb-chip sb-chip--success">Live</span>
            ) : (
              <span className="sb-chip sb-chip--warning">{campaign.isActive ? "Pool empty" : "Closed"}</span>
            )}
          </div>
        </div>
        <h1 className="sb-display sb-display--l">{campaign.title}</h1>
        <p className="sb-lead">{campaign.pitch}</p>
        <div className="sb-hero__actions sb-hero__actions--start">
          <BlueButton onClick={() => setSheetOpen(true)} disabled={!claimable}>
            Claim reward
          </BlueButton>
          <AudioPitch src={campaign.audioUrl} />
        </div>
      </header>

      <div className="sb-detail__grid">
        <section className="sb-card sb-card--pad sb-detail__summary" aria-labelledby="summary-title">
          <h2 id="summary-title" className="sb-footer__heading">
            Reward pool
          </h2>
          <div className="sb-detail__reward">
            <div>
              <p className="sb-display sb-display--m">{formatSol(campaign.rewardLamports)} SOL</p>
              <p className="sb-small">per verified post</p>
            </div>
            <ProgressRing percent={percent} size={88} label="Pool remaining" />
          </div>
          <dl className="sb-facts">
            <div>
              <dt className="sb-small">Left in escrow</dt>
              <dd>{formatSol(campaign.remainingLamports)} SOL</dd>
            </div>
            <div>
              <dt className="sb-small">Claims paid</dt>
              <dd>{campaign.claimsCount}</dd>
            </div>
            <div>
              <dt className="sb-small">Founder</dt>
              <dd>
                <a className="sb-mono sb-link" href={explorerAddressUrl(campaign.creator)} target="_blank" rel="noreferrer">
                  {shortAddress(campaign.creator)}
                </a>
              </dd>
            </div>
          </dl>
        </section>

        <section className="sb-card sb-card--pad" aria-labelledby="requirements-title">
          <h2 id="requirements-title" className="sb-footer__heading">
            What your post needs
          </h2>
          <ul className="sb-requirements sb-requirements--large">
            <li>
              Mention <strong>{campaign.keyword}</strong> in the text
            </li>
            <li>
              Link to <strong>{campaign.targetDomain}</strong>
            </li>
            <li>At least {campaign.minWordCount} words</li>
            <li>
              Include your personal claim code, shown in the claim sheet. It is <span className="sb-mono">SB-</span>{" "}
              plus the first 8 characters of your wallet address.
            </li>
          </ul>
        </section>

        <section className="sb-card sb-card--pad sb-detail__payouts" aria-labelledby="payouts-title">
          <h2 id="payouts-title" className="sb-footer__heading">
            Recent claims
          </h2>
          {payouts.length === 0 ? (
            <p className="sb-body">No claims yet. The first verified post gets here first.</p>
          ) : (
            <ul className="sb-payout-list">
              {payouts.map((payout) => (
                <li key={payout.signature}>
                  <a className="sb-payout" href={payout.explorerUrl} target="_blank" rel="noreferrer">
                    <span className="sb-mono">{shortAddress(payout.promoter)}</span>
                    <span>{formatSol(payout.rewardLamports)} SOL</span>
                    <span className="sb-small">{timeAgo(payout.claimedAt)}</span>
                    <ArrowUpRightIcon size={14} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ClaimSheet
        campaign={sheetOpen ? campaign : null}
        onClose={() => setSheetOpen(false)}
        onPaid={() => void refresh()}
      />
    </div>
  );
}
