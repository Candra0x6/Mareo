import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { ConnectWalletButton } from "@/components/wallet/ConnectWalletButton";

export function SiteHeader() {
  return (
    <header>
      <nav className="sb-nav" aria-label="Main">
        <Link href="/" className="sb-nav__brand" aria-label="SolBuzz home">
          <Logo variant="mark" size={30} />
        </Link>
        <ul className="sb-nav__links">
          <li>
            <Link href="/campaigns" className="sb-nav__link">
              Campaigns
            </Link>
          </li>
          <li>
            <Link href="/launch" className="sb-nav__link">
              Launch
            </Link>
          </li>
          <li>
            <Link href="/dashboard" className="sb-nav__link sb-nav__link--wide">
              Dashboard
            </Link>
          </li>
        </ul>
        <ConnectWalletButton />
      </nav>
    </header>
  );
}
