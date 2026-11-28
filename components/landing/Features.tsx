import type { ReactNode } from "react";
import { SectionHeading } from "@/components/ui/SectionHeading";

type Feature = { title: string; body: string; icon: ReactNode };

const iconProps = {
  width: 28,
  height: 28,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
};

const FEATURES: readonly Feature[] = [
  {
    title: "Escrow on-chain",
    body: "The whole reward pool sits in a Solana program account from the first minute. Nobody can pull it out except back to the founder.",
    icon: (
      <svg {...iconProps}>
        <rect x="4" y="10" width="16" height="10" rx="3" />
        <path d="M8 10V7a4 4 0 018 0v3" />
      </svg>
    ),
  },
  {
    title: "Verified in seconds",
    body: "We read the published post, check the keyword, the campaign link and your claim code, then approve the payout.",
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="12" r="8" />
        <path d="M8.5 12.5l2.5 2.5 4.5-5" />
      </svg>
    ),
  },
  {
    title: "Paid instantly",
    body: "The reward moves straight from escrow to your wallet. Every payout has a transaction anyone can open and check.",
    icon: (
      <svg {...iconProps}>
        <path d="M13 3L5 13.5h6L10 21l9-11h-6z" />
      </svg>
    ),
  },
];

export function Features() {
  return (
    <section id="features" className="sb-section" aria-labelledby="features-title">
      <div className="sb-container">
        <div className="sb-panel sb-features">
          <SectionHeading
            id="features-title"
            chip="Features"
            title="Rewards that pay out on proof"
            lead="No invoices, no waiting on a founder to approve. The rules live in the escrow."
          />
          <div className="sb-features__grid">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="sb-card sb-card--pad sb-feature">
                <span className="sb-icon-container">{feature.icon}</span>
                <h3 className="sb-feature__title">{feature.title}</h3>
                <p className="sb-body">{feature.body}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
