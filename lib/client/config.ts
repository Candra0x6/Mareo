export const clientConfig = {
  cluster: process.env.NEXT_PUBLIC_SOLANA_CLUSTER ?? "devnet",
  rpcUrl: process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com",
  programId: process.env.NEXT_PUBLIC_PROGRAM_ID ?? "Gw9HvRtTmDmTwgNvYFDQ3sxCX843GSYxWuoHmWfUX334",
  verifierAddress: process.env.NEXT_PUBLIC_VERIFIER_ADDRESS ?? null,
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "",
} as const;

export function explorerTxUrl(signature: string): string {
  const suffix = clientConfig.cluster === "mainnet-beta" ? "" : `?cluster=${clientConfig.cluster}`;
  return `https://explorer.solana.com/tx/${signature}${suffix}`;
}

export function explorerAddressUrl(address: string): string {
  const suffix = clientConfig.cluster === "mainnet-beta" ? "" : `?cluster=${clientConfig.cluster}`;
  return `https://explorer.solana.com/address/${address}${suffix}`;
}
