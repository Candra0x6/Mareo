import { type Chain, getChain } from "./chain";
import { type Scraper, getScraper } from "./firecrawl";
import { type Store, getStore } from "./store/store";
import { RateLimiter } from "./rate-limit";

export type Deps = { chain: Chain; scraper: Scraper; store: Store };

let override: Deps | null = null;

export function setDepsForTest(deps: Deps | null): void {
  override = deps;
}

export async function getDeps(): Promise<Deps> {
  if (override) return override;
  return { chain: getChain(), scraper: getScraper(), store: await getStore() };
}

export const verifyIpLimiter = new RateLimiter(10, 60_000);
export const verifyWalletLimiter = new RateLimiter(10, 60_000);

export function resetLimitersForTest(): void {
  verifyIpLimiter.reset();
  verifyWalletLimiter.reset();
}
