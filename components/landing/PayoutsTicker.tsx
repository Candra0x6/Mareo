"use client";

import { useEffect, useState } from "react";
import { fetchPayouts } from "@/lib/client/api";
import { formatSol } from "@/lib/client/lamports";
import { shortAddress, timeAgo } from "@/lib/client/format";
import type { PayoutDto } from "@/lib/shared/types";
import { ArrowUpRightIcon } from "@/components/ui/Icons";

const MARQUEE_MIN_ITEMS = 4;

type TickerState = { status: "loading" } | { status: "ready"; payouts: PayoutDto[] };

function PayoutItem({ payout, decorative = false }: { payout: PayoutDto; decorative?: boolean }) {
  return (
    <a
      className="sb-ticker__item"
      href={payout.explorerUrl}
      target="_blank"
      rel="noreferrer"
      tabIndex={decorative ? -1 : undefined}
    >
      <span className="sb-ticker__amount">{formatSol(payout.rewardLamports)} SOL</span>
      <span className="sb-mono sb-ticker__who">{shortAddress(payout.promoter)}</span>
      <span className="sb-small">{timeAgo(payout.claimedAt)}</span>
      <ArrowUpRightIcon size={14} />
    </a>
  );
}

export function PayoutsTicker() {
  const [state, setState] = useState<TickerState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    void fetchPayouts({ limit: 10 }).then((result) => {
      if (active) setState({ status: "ready", payouts: result.ok ? result.data : [] });
    });
    return () => {
      active = false;
    };
  }, []);

  const payouts = state.status === "ready" ? state.payouts : [];
  const marquee = payouts.length >= MARQUEE_MIN_ITEMS;

  return (
    <section id="payouts" className="sb-ticker" aria-label="Recent payouts">
      <p className="sb-small sb-ticker__label">Recent payouts</p>
      {state.status === "loading" ? (
        <div className="sb-ticker__row">
          <div className="sb-skeleton sb-ticker__placeholder" />
        </div>
      ) : payouts.length === 0 ? (
        <div className="sb-ticker__row">
          <p className="sb-ticker__item sb-ticker__item--empty">The first verified payout will show up here.</p>
        </div>
      ) : (
        <div className="sb-ticker__row" data-marquee={marquee}>
          <div className="sb-ticker__track">
            {payouts.map((payout) => (
              <PayoutItem key={payout.signature} payout={payout} />
            ))}
            {marquee
              ? payouts.map((payout) => (
                  <span key={`copy-${payout.signature}`} aria-hidden="true" className="sb-ticker__clone">
                    <PayoutItem payout={payout} decorative />
                  </span>
                ))
              : null}
          </div>
        </div>
      )}
    </section>
  );
}
