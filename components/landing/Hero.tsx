import { BlueLink } from "@/components/ui/BlueButton";
import { SectionChip } from "@/components/ui/SectionChip";

export function Hero() {
  return (
    <section className="sb-hero" aria-labelledby="hero-title">
      <div className="sb-hero__blob sb-hero__blob--core" aria-hidden="true" />
      <div className="sb-hero__blob sb-hero__blob--violet" aria-hidden="true" />
      <div className="sb-container sb-hero__inner">
        <SectionChip>Escrow-backed bounties on Solana</SectionChip>
        <h1 id="hero-title" className="sb-display sb-display--xl">
          Get paid the moment you <span className="sb-serif">publish</span>
        </h1>
        <p className="sb-lead sb-hero__lead">
          Founders lock SOL in escrow. Creators post, paste the link, and the reward lands in their wallet right after
          a quick check.
        </p>
        <div className="sb-hero__actions">
          <BlueLink href="/#campaigns">Browse campaigns</BlueLink>
          <BlueLink href="/launch" tone="ghost">
            Launch a campaign
          </BlueLink>
        </div>
      </div>
    </section>
  );
}
