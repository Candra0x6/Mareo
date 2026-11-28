import type { Chain, SendClaimInput, SendClaimResult } from "@/lib/server/chain";
import type { Scraper } from "@/lib/server/firecrawl";
import { createJsonStore } from "@/lib/server/store/json-store";
import type { Store } from "@/lib/server/store/store";
import type { CampaignAccount } from "@/lib/solana/program";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const CAMPAIGN = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const WALLET = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";
export const CREATOR = "Vote111111111111111111111111111111111111111";

export function account(overrides: Partial<CampaignAccount> = {}): CampaignAccount {
  return {
    creator: CREATOR,
    verifier: "11111111111111111111111111111111",
    campaignId: 1n,
    targetDomain: "hack.dev3pack.xyz",
    rewardLamports: 50_000_000n,
    remainingLamports: 1_000_000_000n,
    minWordCount: 40,
    claimsCount: 0,
    isActive: true,
    createdAt: 1_764_000_000n,
    bump: 255,
    ...overrides,
  };
}

export class FakeChain implements Chain {
  sends: SendClaimInput[] = [];
  receipts = new Set<string>();
  campaign: CampaignAccount | null = account();
  sendResult: SendClaimResult = { ok: true, signature: "5".repeat(88) };
  async getCampaign(): Promise<CampaignAccount | null> {
    return this.campaign;
  }
  async getCampaigns(pdas: string[]): Promise<Map<string, CampaignAccount>> {
    const map = new Map<string, CampaignAccount>();
    if (this.campaign) for (const p of pdas) map.set(p, this.campaign);
    return map;
  }
  async receiptExists(): Promise<boolean> {
    return false;
  }
  async sendClaim(input: SendClaimInput): Promise<SendClaimResult> {
    this.sends.push(input);
    return this.sendResult;
  }
  async verifierAddress(): Promise<string> {
    return "11111111111111111111111111111111";
  }
}

export class FakeScraper implements Scraper {
  calls = 0;
  constructor(public markdown: string | null) {}
  async scrape() {
    this.calls += 1;
    if (this.markdown === null) return { ok: false as const, message: "boom" };
    return { ok: true as const, markdown: this.markdown };
  }
}

export function goodPost(code: string, words = 60): string {
  const filler = Array.from({ length: words }, (_, i) => `word${i}`).join(" ");
  return `Dev3pack write-up. ${filler} https://hack.dev3pack.xyz ${code}`;
}

export async function freshStore(): Promise<Store> {
  const dir = mkdtempSync(path.join(tmpdir(), "solbuzz-"));
  const store = createJsonStore(path.join(dir, "store.json"));
  await store.insertCampaign({
    pda: CAMPAIGN,
    title: "Dev3pack Global Hackathon",
    pitch: "pitch",
    keyword: "Dev3pack",
    audioUrl: null,
    createdAt: new Date().toISOString(),
  });
  return store;
}
