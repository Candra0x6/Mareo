import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { SectionChip } from "@/components/ui/SectionChip";

export const metadata: Metadata = { title: "Founder dashboard" };

export default function DashboardPage() {
  return (
    <div className="sb-container sb-page">
      <header className="sb-page__header">
        <SectionChip>For founders</SectionChip>
        <h1 className="sb-display sb-display--l">
          Your <span className="sb-serif">campaigns</span>
        </h1>
      </header>
      <Dashboard />
    </div>
  );
}
