import type { Metadata } from "next";
import { CampaignDetail } from "@/components/campaigns/CampaignDetail";

export const metadata: Metadata = { title: "Campaign" };

export default async function CampaignPage({ params }: { params: Promise<{ pda: string }> }) {
  const { pda } = await params;
  return <CampaignDetail pda={pda} />;
}
