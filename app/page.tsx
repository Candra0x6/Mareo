import { CampaignFeed } from "@/components/campaigns/CampaignFeed";
import { CtaBand } from "@/components/landing/CtaBand";
import { Features } from "@/components/landing/Features";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { PayoutsTicker } from "@/components/landing/PayoutsTicker";
import { SectionHeading } from "@/components/ui/SectionHeading";

export default function Home() {
  return (
    <>
      <Hero />
      <PayoutsTicker />
      <Features />
      <section id="campaigns" className="sb-section" aria-labelledby="campaigns-title">
        <div className="sb-container">
          <SectionHeading
            id="campaigns-title"
            chip="Campaigns"
            title="Live campaigns"
            lead="Pick a campaign, publish a post that fits the rules, and claim the reward."
          />
          <CampaignFeed />
        </div>
      </section>
      <HowItWorks />
      <CtaBand />
    </>
  );
}
