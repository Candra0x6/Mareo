"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchCampaigns } from "@/lib/client/api";
import type { CampaignDto } from "@/lib/shared/types";
import { BlueButton, BlueLink } from "@/components/ui/BlueButton";
import { CampaignCard } from "./CampaignCard";
import { ClaimSheet } from "./ClaimSheet";

type FeedState =
  | { status: "loading" }
  | { status: "ready"; campaigns: CampaignDto[] }
  | { status: "error" };

function byAvailability(a: CampaignDto, b: CampaignDto): number {
  if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
}

export function CampaignFeed() {
  const [state, setState] = useState<FeedState>({ status: "loading" });
  const [selected, setSelected] = useState<CampaignDto | null>(null);

  const load = useCallback(async () => {
    const result = await fetchCampaigns();
    setState(result.ok ? { status: "ready", campaigns: [...result.data].sort(byAvailability) } : { status: "error" });
  }, []);

  useEffect(() => {
    let active = true;
    void fetchCampaigns().then((result) => {
      if (!active) return;
      setState(result.ok ? { status: "ready", campaigns: [...result.data].sort(byAvailability) } : { status: "error" });
    });
    return () => {
      active = false;
    };
  }, []);

  const retry = () => {
    setState({ status: "loading" });
    void load();
  };

  return (
    <>
      <div aria-live="polite">
        {state.status === "loading" ? (
          <div className="sb-feed" aria-busy="true">
            {[0, 1, 2].map((key) => (
              <div key={key} className="sb-skeleton sb-campaign-skeleton" />
            ))}
          </div>
        ) : null}
        {state.status === "error" ? (
          <div className="sb-card sb-card--pad sb-empty">
            <h3 className="sb-result__title">Campaigns did not load</h3>
            <p className="sb-body">Check your connection and try again.</p>
            <BlueButton onClick={retry}>Try again</BlueButton>
          </div>
        ) : null}
        {state.status === "ready" && state.campaigns.length === 0 ? (
          <div className="sb-card sb-card--pad sb-empty">
            <h3 className="sb-result__title">No campaigns yet</h3>
            <p className="sb-body">Be the first founder to fund a pool and invite creators to earn from it.</p>
            <BlueLink href="/launch">Launch a campaign</BlueLink>
          </div>
        ) : null}
        {state.status === "ready" && state.campaigns.length > 0 ? (
          <div className="sb-feed">
            {state.campaigns.map((campaign) => (
              <CampaignCard key={campaign.pda} campaign={campaign} onClaim={setSelected} />
            ))}
          </div>
        ) : null}
      </div>
      <ClaimSheet campaign={selected} onClose={() => setSelected(null)} onPaid={() => void load()} />
    </>
  );
}
