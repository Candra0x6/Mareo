import Link from "next/link";
import { BrandMark } from "@/components/ui/Icons";

export function SiteFooter() {
  return (
    <footer className="sb-footer">
      <div className="sb-container sb-footer__grid">
        <div>
          <Link href="/" className="sb-footer__brand" aria-label="SolBuzz home">
            <BrandMark size={28} />
            <span className="sb-display sb-display--s sb-serif">SolBuzz</span>
          </Link>
          <p className="sb-body" style={{ marginTop: 16, maxWidth: 320 }}>
            Founders lock SOL in escrow. Creators publish a post and are paid on the spot, no invoices and no waiting.
          </p>
        </div>
        <nav aria-label="Product">
          <h2 className="sb-footer__heading">Product</h2>
          <ul className="sb-footer__list">
            <li>
              <Link className="sb-footer__link" href="/#campaigns">
                Live campaigns
              </Link>
            </li>
            <li>
              <Link className="sb-footer__link" href="/launch">
                Launch a campaign
              </Link>
            </li>
            <li>
              <Link className="sb-footer__link" href="/dashboard">
                Founder dashboard
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="How it works">
          <h2 className="sb-footer__heading">How it works</h2>
          <ul className="sb-footer__list">
            <li>
              <Link className="sb-footer__link" href="/#how-it-works">
                Escrow on-chain
              </Link>
            </li>
            <li>
              <Link className="sb-footer__link" href="/#features">
                Verified in seconds
              </Link>
            </li>
            <li>
              <Link className="sb-footer__link" href="/#payouts">
                Recent payouts
              </Link>
            </li>
          </ul>
        </nav>
        <div>
          <h2 className="sb-footer__heading">Network</h2>
          <p className="sb-body">Running on Solana devnet. Rewards on this site have no market value.</p>
        </div>
      </div>
      <div className="sb-container sb-footer__credit">
        <p className="sb-small">SolBuzz. Built for the Dev3pack Global Hackathon.</p>
      </div>
    </footer>
  );
}
