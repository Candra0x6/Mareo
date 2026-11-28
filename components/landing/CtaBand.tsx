import { BlueLink } from "@/components/ui/BlueButton";

export function CtaBand() {
  return (
    <section className="sb-section" aria-labelledby="cta-title">
      <div className="sb-container">
        <div className="sb-panel sb-cta">
          <h2 id="cta-title" className="sb-display sb-display--m">
            Put a reward behind your next <span className="sb-serif">launch</span>
          </h2>
          <p className="sb-lead">Fund a pool in under a minute and let creators earn it one verified post at a time.</p>
          <div className="sb-hero__actions">
            <BlueLink href="/launch">Launch a campaign</BlueLink>
            <BlueLink href="/#campaigns" tone="ghost">
              See live campaigns
            </BlueLink>
          </div>
        </div>
      </div>
    </section>
  );
}
