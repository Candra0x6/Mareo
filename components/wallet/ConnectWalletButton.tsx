"use client";

import { useWalletConnection } from "@solana/react-hooks";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { shortAddress } from "@/lib/client/format";
import { ChevronDownIcon, CloseIcon, WalletIcon } from "@/components/ui/Icons";

type Variant = "nav" | "primary";

export function ConnectWalletButton({ variant = "nav" }: { variant?: Variant }) {
  const { connectors, connect, disconnect, connecting, connected, wallet, isReady, error } = useWalletConnection();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: PointerEvent) => {
      if (menuRef.current && event.target instanceof Node && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [menuOpen]);

  const buttonClass =
    variant === "nav" ? "sb-button sb-button--small" : "sb-button sb-button--block";

  if (!isReady) {
    return (
      <button type="button" className={buttonClass} disabled>
        Connect
      </button>
    );
  }

  if (connected && wallet) {
    const address = wallet.account.address.toString();
    return (
      <div ref={menuRef} style={{ position: "relative" }}>
        <button
          type="button"
          className={`${buttonClass} sb-button--ghost`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="sb-mono">{shortAddress(address)}</span>
          <ChevronDownIcon size={16} />
        </button>
        {menuOpen ? (
          <div className="sb-menu" role="menu">
            <button
              type="button"
              role="menuitem"
              className="sb-menu__item"
              onClick={() => {
                void navigator.clipboard.writeText(address).then(() => setCopied(true));
              }}
            >
              {copied ? "Address copied" : "Copy address"}
            </button>
            <button
              type="button"
              role="menuitem"
              className="sb-menu__item"
              onClick={() => {
                setMenuOpen(false);
                setCopied(false);
                void disconnect();
              }}
            >
              Disconnect
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button type="button" className={buttonClass} onClick={open} disabled={connecting}>
        <WalletIcon size={18} />
        {connecting ? "Connecting" : "Connect wallet"}
      </button>
      <dialog
        ref={dialogRef}
        className="sb-dialog"
        aria-labelledby="wallet-dialog-title"
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
      >
        <div className="sb-sheet__body">
          <div className="sb-sheet__header">
            <div>
              <h2 id="wallet-dialog-title" className="sb-result__title">
                Connect a wallet
              </h2>
              <p className="sb-small" style={{ marginTop: 4 }}>
                Wallets on this device appear below.
              </p>
            </div>
            <button type="button" className="sb-icon-button" onClick={close} aria-label="Close">
              <CloseIcon />
            </button>
          </div>
          {connectors.length === 0 ? (
            <p className="sb-notice">
              No wallet found. Install Phantom or Solflare, or on Android open SolBuzz in Chrome so Mobile Wallet
              Adapter can connect.
            </p>
          ) : (
            <ul className="sb-wallet-list">
              {connectors.map((connector) => (
                <li key={connector.id}>
                  <button
                    type="button"
                    className="sb-wallet-option"
                    onClick={() => {
                      void connect(connector.id).then(close, () => undefined);
                    }}
                  >
                    {connector.icon ? (
                      <Image src={connector.icon} alt="" width={32} height={32} unoptimized />
                    ) : null}
                    <span>{connector.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {error ? (
            <p className="sb-notice" data-tone="danger" role="alert">
              The wallet did not connect. Approve the request in your wallet and try again.
            </p>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
