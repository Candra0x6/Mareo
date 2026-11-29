import type { Metadata } from "next";
import { CampaignBrowser } from "@/components/campaigns/CampaignBrowser";
import { BlueLink } from "@/components/ui/BlueButton";

export const metadata: Metadata = { title: "Campaigns" };

export default function CampaignsPage() {
  return (
    <div className="sb-container sb-page">
      <header className="sb-browse-header">
        <h1 className="sb-display sb-display--l">
          Pick a <span className="sb-serif">campaign</span>
        </h1>
        <BlueLink href="/launch" tone="ghost" small>
          Launch yours
        </BlueLink>
      </header>
      <CampaignBrowser />
    </div>
  );
}
