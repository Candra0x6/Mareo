import { env } from "../env";

export type CampaignMeta = {
  pda: string;
  title: string;
  pitch: string;
  keyword: string;
  audioUrl: string | null;
  createdAt: string;
};

export type ClaimRow = {
  id: string;
  campaignPda: string;
  promoter: string;
  urlHash: string;
  contentHash: string;
  signature: string;
  rewardLamports: string;
  createdAt: string;
};

export type DuplicateKind = "url" | "content";

export type InsertResult = { ok: true } | { ok: false; duplicate: DuplicateKind | "unknown" };

export interface Store {
  readonly kind: "json" | "supabase";
  getCampaign(pda: string): Promise<CampaignMeta | null>;
  listCampaigns(): Promise<CampaignMeta[]>;
  insertCampaign(meta: CampaignMeta): Promise<boolean>;
  setAudioUrl(pda: string, audioUrl: string): Promise<void>;
  findDuplicate(campaignPda: string, urlHash: string, contentHash: string): Promise<DuplicateKind | null>;
  insertClaim(row: ClaimRow): Promise<InsertResult>;
  listClaims(opts: { campaign?: string; limit: number }): Promise<ClaimRow[]>;
}

let shared: Store | null = null;

export async function getStore(): Promise<Store> {
  if (shared) return shared;
  const supabase = env.supabase();
  if (supabase) {
    const { createSupabaseStore } = await import("./supabase-store");
    shared = createSupabaseStore(supabase.url, supabase.key);
  } else {
    const { createJsonStore } = await import("./json-store");
    shared = createJsonStore();
  }
  return shared;
}

export function setStoreForTest(store: Store | null): void {
  shared = store;
}
