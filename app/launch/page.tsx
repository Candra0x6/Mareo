import type { Metadata } from "next";
import { LaunchForm } from "@/components/launch/LaunchForm";
import { SectionChip } from "@/components/ui/SectionChip";

export const metadata: Metadata = { title: "Launch a campaign" };

export default function LaunchPage() {
  return (
    <div className="sb-container sb-page">
      <header className="sb-page__header">
        <SectionChip>For founders</SectionChip>
        <h1 className="sb-display sb-display--l">
          Launch a <span className="sb-serif">campaign</span>
        </h1>
        <p className="sb-lead">Lock a reward pool in escrow and let creators earn it with posts that follow your rules.</p>
      </header>
      <div className="sb-panel sb-page__panel">
        <LaunchForm />
      </div>
    </div>
  );
}
