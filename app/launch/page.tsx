import type { Metadata } from "next";
import { LaunchForm } from "@/components/launch/LaunchForm";
import { Logo } from "@/components/ui/Logo";

export const metadata: Metadata = { title: "Launch a campaign" };

export default function LaunchPage() {
  return (
    <div className="sb-container sb-page">
      <header className="sb-launch-header">
        <Logo variant="mark" size={48} />
        <h1 className="sb-display sb-display--l">
          Launch a <span className="sb-serif">campaign</span>
        </h1>
      </header>
      <LaunchForm />
    </div>
  );
}
