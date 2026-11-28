"use client";

import { SolanaProvider } from "@solana/react-hooks";
import type { ReactNode } from "react";
import { getSolanaClient } from "./solana-client";

export function WalletProvider({ children }: { children: ReactNode }) {
  return <SolanaProvider client={getSolanaClient()}>{children}</SolanaProvider>;
}
