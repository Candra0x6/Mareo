"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchCampaigns } from "@/lib/client/api";
import { claimsAffordable, parseLamports } from "@/lib/client/lamports";
import type { CampaignDto } from "@/lib/shared/types";
import { BlueButton, BlueLink } from "@/components/ui/BlueButton";
import { EmptyIllustration } from "@/components/ui/EmptyIllustration";
import { CampaignCard } from "./CampaignCard";
import { ClaimSheet } from "./ClaimSheet";

type FeedState =
  | { status: "loading" }
  | { status: "ready"; campaigns: CampaignDto[] }
  | { status: "error" };

type Filter = "active" | "ended";
type Sort = "newest" | "reward";

function isLive(campaign: CampaignDto): boolean {
  return campaign.isActive && claimsAffordable(campaign.remainingLamports, campaign.rewardLamports) > 0n;
}

function byNewest(a: CampaignDto, b: CampaignDto): number {
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
}

function byReward(a: CampaignDto, b: CampaignDto): number {
  const difference = parseLamports(b.rewardLamports) - parseLamports(a.rewardLamports);
  if (difference === 0n) return byNewest(a, b);
  return difference > 0n ? 1 : -1;
}

const NO_CAMPAIGNS: CampaignDto[] = [];

const FILTERS: { value: Filter; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "ended", label: "Ended" },
];

const SORTS: { value: Sort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "reward", label: "Top reward" },
];

export function CampaignBrowser() {
  const [state, setState] = useState<FeedState>({ status: "loading" });
  const [selected, setSelected] = useState<CampaignDto | null>(null);
  const [filter, setFilter] = useState<Filter>("active");
  const [sort, setSort] = useState<Sort>("newest");

  const load = useCallback(async () => {
    const result = await fetchCampaigns();
    setState(result.ok ? { status: "ready", campaigns: result.data } : { status: "error" });
  }, []);

  useEffect(() => {
    let active = true;
    void fetchCampaigns().then((result) => {
      if (!active) return;
      setState(result.ok ? { status: "ready", campaigns: result.data } : { status: "error" });
    });
    return () => {
      active = false;
    };
  }, []);

  const retry = () => {
    setState({ status: "loading" });
    void load();
  };

  const campaigns = state.status === "ready" ? state.campaigns : NO_CAMPAIGNS;
  const counts = useMemo(() => {
    const active = campaigns.filter(isLive).length;
    return { active, ended: campaigns.length - active };
  }, [campaigns]);

  const visible = useMemo(() => {
    const matching = campaigns.filter((campaign) => isLive(campaign) === (filter === "active"));
    return matching.sort(sort === "reward" ? byReward : byNewest);
  }, [campaigns, filter, sort]);

  const otherFilter: Filter = filter === "active" ? "ended" : "active";

  return (
    <>
      {state.status === "ready" && campaigns.length > 0 ? (
        <div className="sb-controls">
          <div className="sb-segmented" role="group" aria-label="Filter campaigns">
            {FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="sb-segmented__option"
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
              >
                {option.label}
                <span className="sb-segmented__count">{counts[option.value]}</span>
              </button>
            ))}
          </div>
          <div className="sb-segmented sb-segmented--quiet" role="group" aria-label="Sort campaigns">
            {SORTS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="sb-segmented__option"
                aria-pressed={sort === option.value}
                onClick={() => setSort(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div aria-live="polite">
        {state.status === "loading" ? (
          <div className="sb-feed" aria-busy="true">
            {[0, 1, 2].map((key) => (
              <div key={key} className="sb-card sb-campaign-skeleton">
                <div className="sb-skeleton sb-campaign-skeleton__cover" />
                <div className="sb-campaign-skeleton__body">
                  <div className="sb-skeleton sb-campaign-skeleton__line" />
                  <div className="sb-skeleton sb-campaign-skeleton__line sb-campaign-skeleton__line--short" />
                  <div className="sb-skeleton sb-campaign-skeleton__number" />
                  <div className="sb-skeleton sb-campaign-skeleton__button" />
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {state.status === "error" ? (
          <div className="sb-card sb-card--pad sb-empty sb-empty--art">
            <EmptyIllustration />
            <h2 className="sb-result__title">Could not load</h2>
            <BlueButton onClick={retry}>Try again</BlueButton>
          </div>
        ) : null}
        {state.status === "ready" && campaigns.length === 0 ? (
          <div className="sb-card sb-card--pad sb-empty sb-empty--art">
            <EmptyIllustration />
            <h2 className="sb-result__title">No campaigns yet</h2>
            <BlueLink href="/launch">Launch the first</BlueLink>
          </div>
        ) : null}
        {state.status === "ready" && campaigns.length > 0 && visible.length === 0 ? (
          <div className="sb-card sb-card--pad sb-empty sb-empty--art">
            <EmptyIllustration />
            <h2 className="sb-result__title">{filter === "active" ? "Nothing live right now" : "Nothing ended yet"}</h2>
            {counts[otherFilter] > 0 ? (
              <BlueButton tone="ghost" onClick={() => setFilter(otherFilter)}>
                {filter === "active" ? "See ended" : "See active"}
              </BlueButton>
            ) : null}
            <BlueLink href="/launch">Launch a campaign</BlueLink>
          </div>
        ) : null}
        {state.status === "ready" && visible.length > 0 ? (
          <div className="sb-feed">
            {visible.map((campaign) => (
              <CampaignCard key={campaign.pda} campaign={campaign} onClaim={setSelected} />
            ))}
          </div>
        ) : null}
      </div>
      <ClaimSheet campaign={selected} onClose={() => setSelected(null)} onPaid={() => void load()} />
    </>
  );
}
