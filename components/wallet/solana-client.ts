import { autoDiscover, createClient, type SolanaClient } from "@solana/client";
import { registerMwa } from "@solana-mobile/wallet-standard-mobile";
import { clientConfig } from "@/lib/client/config";

let cached: SolanaClient | null = null;

function registerMobileWallets(): void {
  try {
    registerMwa({
      appIdentity: {
        name: "SolBuzz",
        uri: window.location.origin,
        icon: "/icon.png",
      },
      chains: [`solana:${clientConfig.cluster}`],
    });
  } catch {
    return;
  }
}

export function getSolanaClient(): SolanaClient {
  if (cached) return cached;
  if (typeof window !== "undefined") registerMobileWallets();
  const websocketEndpoint = clientConfig.rpcUrl.replace(/^http/, "ws");
  cached = createClient({
    endpoint: clientConfig.rpcUrl,
    websocketEndpoint,
    walletConnectors: autoDiscover(),
  });
  return cached;
}
