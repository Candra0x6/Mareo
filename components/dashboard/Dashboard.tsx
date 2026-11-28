"use client";

import { createWalletTransactionSigner } from "@solana/client";
import { useSendTransaction, useWalletConnection } from "@solana/react-hooks";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fetchCampaigns, fetchPayouts } from "@/lib/client/api";
import { describeSendError } from "@/lib/client/launch-form";
import { formatSol, parseLamports } from "@/lib/client/lamports";
import { shortAddress, timeAgo } from "@/lib/client/format";
import { clientConfig } from "@/lib/client/config";
import type { CampaignDto, PayoutDto } from "@/lib/shared/types";
import { closeCampaignInstruction } from "@/lib/solana/program";
import { BlueButton, BlueLink } from "@/components/ui/BlueButton";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { ConnectWalletButton } from "@/components/wallet/ConnectWalletButton";

type DashboardState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; campaigns: CampaignDto[]; payouts: PayoutDto[] };

async function loadDashboard(creator: string): Promise<DashboardState> {
  const [campaigns, payouts] = await Promise.all([fetchCampaigns(creator), fetchPayouts({ limit: 50 })]);
  if (!campaigns.ok) return { status: "error" };
  const owned = new Set(campaigns.data.map((campaign) => campaign.pda));
  const mine = payouts.ok ? payouts.data.filter((payout) => owned.has(payout.campaign)) : [];
  return { status: "ready", campaigns: campaigns.data, payouts: mine };
}

export function Dashboard() {
  const { connected, wallet, isReady } = useWalletConnection();
  const { send } = useSendTransaction();
  const creator = connected && wallet ? wallet.account.address.toString() : null;
  const [state, setState] = useState<DashboardState>({ status: "loading" });
  const [closing, setClosing] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "danger" | "success"; message: string } | null>(null);

  const refresh = useCallback(async (address: string) => {
    setState(await loadDashboard(address));
  }, []);

  useEffect(() => {
    if (!creator) return;
    let active = true;
    void loadDashboard(creator).then((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
    };
  }, [creator]);

  const closeCampaign = async (campaign: CampaignDto) => {
    if (!wallet || !creator || closing) return;
    setClosing(campaign.pda);
    setNotice(null);
    try {
      const { signer } = createWalletTransactionSigner(wallet);
      const instruction = closeCampaignInstruction({
        creator: signer,
        campaignPda: campaign.pda,
        programId: clientConfig.programId,
      });
      await send({ instructions: [instruction], feePayer: signer });
      setNotice({ tone: "success", message: `Closed. ${formatSol(campaign.remainingLamports)} SOL went back to your wallet.` });
      await refresh(creator);
    } catch (error) {
      setNotice({ tone: "danger", message: describeSendError(error) });
    } finally {
      setClosing(null);
    }
  };

  if (!isReady || !creator) {
    return (
      <div className="sb-card sb-card--pad sb-empty">
        <h2 className="sb-result__title">Connect your wallet</h2>
        <p className="sb-body">Connect the wallet that created your campaigns to see its pools, claims and payouts.</p>
        <ConnectWalletButton variant="primary" />
      </div>
    );
  }

  if (state.status === "loading") {
    return (
      <div className="sb-dashboard" aria-busy="true">
        <div className="sb-skeleton" style={{ height: 120 }} />
        <div className="sb-skeleton" style={{ height: 240 }} />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="sb-card sb-card--pad sb-empty">
        <h2 className="sb-result__title">Your campaigns did not load</h2>
        <p className="sb-body">Check your connection and try again.</p>
        <BlueButton onClick={() => void refresh(creator)}>Try again</BlueButton>
      </div>
    );
  }

  const { campaigns, payouts } = state;
  const locked = campaigns.reduce((sum, campaign) => sum + parseLamports(campaign.remainingLamports), 0n);
  const claims = campaigns.reduce((sum, campaign) => sum + campaign.claimsCount, 0);
  const live = campaigns.filter((campaign) => campaign.isActive).length;

  return (
    <div className="sb-dashboard">
      <dl className="sb-stats">
        <div className="sb-card sb-card--pad">
          <dt className="sb-small">Locked in escrow</dt>
          <dd className="sb-display sb-display--s">{formatSol(locked)} SOL</dd>
        </div>
        <div className="sb-card sb-card--pad">
          <dt className="sb-small">Claims paid</dt>
          <dd className="sb-display sb-display--s">{claims}</dd>
        </div>
        <div className="sb-card sb-card--pad">
          <dt className="sb-small">Live campaigns</dt>
          <dd className="sb-display sb-display--s">{live}</dd>
        </div>
      </dl>

      {notice ? (
        <p className="sb-notice" data-tone={notice.tone} role={notice.tone === "danger" ? "alert" : "status"}>
          {notice.message}
        </p>
      ) : null}

      {campaigns.length === 0 ? (
        <div className="sb-card sb-card--pad sb-empty">
          <h2 className="sb-result__title">No campaigns from this wallet</h2>
          <p className="sb-body">Fund a pool to see it here.</p>
          <BlueLink href="/launch">Launch a campaign</BlueLink>
        </div>
      ) : (
        <ul className="sb-campaign-table">
          {campaigns.map((campaign) => (
            <li key={campaign.pda} className="sb-card sb-campaign-row">
              <div className="sb-campaign-row__main">
                <Link href={`/campaigns/${campaign.pda}`} className="sb-campaign-row__title">
                  {campaign.title}
                </Link>
                <p className="sb-small">
                  {campaign.targetDomain}, {formatSol(campaign.rewardLamports)} SOL per post
                </p>
              </div>
              <div className="sb-campaign-row__numbers">
                <span>{formatSol(campaign.remainingLamports)} SOL left</span>
                <span className="sb-small">{campaign.claimsCount} claims</span>
              </div>
              {campaign.isActive ? (
                <BlueButton
                  tone="ghost"
                  small
                  disabled={closing !== null}
                  onClick={() => void closeCampaign(campaign)}
                  aria-label={`Close ${campaign.title} and take back the remaining pool`}
                >
                  {closing === campaign.pda ? "Waiting for wallet" : "Close campaign"}
                </BlueButton>
              ) : (
                <span className="sb-chip sb-chip--warning">Closed</span>
              )}
            </li>
          ))}
        </ul>
      )}

      <section className="sb-card sb-card--pad" aria-labelledby="dash-payouts">
        <h2 id="dash-payouts" className="sb-footer__heading">
          Payouts
        </h2>
        {payouts.length === 0 ? (
          <p className="sb-body">No payouts yet.</p>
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
  );
}
