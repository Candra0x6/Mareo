import type { CampaignMeta, ClaimRow, Store } from "./store";

type CampaignRecord = {
  pda: string;
  title: string;
  pitch: string;
  keyword: string;
  audio_url: string | null;
  created_at: string;
};

type ClaimRecord = {
  id: string;
  campaign_pda: string;
  promoter: string;
  url_hash: string;
  content_hash: string;
  signature: string;
  reward_lamports: number | string;
  created_at: string;
};

const toMeta = (r: CampaignRecord): CampaignMeta => ({
  pda: r.pda,
  title: r.title,
  pitch: r.pitch,
  keyword: r.keyword,
  audioUrl: r.audio_url,
  createdAt: r.created_at,
});

const toClaim = (r: ClaimRecord): ClaimRow => ({
  id: r.id,
  campaignPda: r.campaign_pda,
  promoter: r.promoter,
  urlHash: r.url_hash,
  contentHash: r.content_hash,
  signature: r.signature,
  rewardLamports: String(r.reward_lamports),
  createdAt: r.created_at,
});

export function createSupabaseStore(baseUrl: string, serviceKey: string): Store {
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };
  const rest = (p: string): string => `${baseUrl}/rest/v1/${p}`;
  const q = encodeURIComponent;

  const getJson = async <T>(p: string): Promise<T[]> => {
    const res = await fetch(rest(p), { headers, cache: "no-store" });
    if (!res.ok) throw new Error(`supabase read failed: ${res.status}`);
    return (await res.json()) as T[];
  };

  return {
    kind: "supabase",
    async getCampaign(pda) {
      const rows = await getJson<CampaignRecord>(`campaigns?pda=eq.${q(pda)}&limit=1`);
      return rows[0] ? toMeta(rows[0]) : null;
    },
    async listCampaigns() {
      return (await getJson<CampaignRecord>("campaigns?order=created_at.desc")).map(toMeta);
    },
    async insertCampaign(meta) {
      const res = await fetch(rest("campaigns"), {
        method: "POST",
        headers: { ...headers, Prefer: "return=minimal" },
        body: JSON.stringify({
          pda: meta.pda,
          title: meta.title,
          pitch: meta.pitch,
          keyword: meta.keyword,
          audio_url: meta.audioUrl,
          created_at: meta.createdAt,
        }),
      });
      if (res.status === 409) return false;
      if (!res.ok) throw new Error(`supabase insert failed: ${res.status}`);
      return true;
    },
    async setAudioUrl(pda, audioUrl) {
      const res = await fetch(rest(`campaigns?pda=eq.${q(pda)}`), {
        method: "PATCH",
        headers: { ...headers, Prefer: "return=minimal" },
        body: JSON.stringify({ audio_url: audioUrl }),
      });
      if (!res.ok) throw new Error(`supabase update failed: ${res.status}`);
    },
    async findDuplicate(campaignPda, urlHash, contentHash) {
      const byUrl = await getJson<ClaimRecord>(
        `claims?campaign_pda=eq.${q(campaignPda)}&url_hash=eq.${q(urlHash)}&select=id&limit=1`,
      );
      if (byUrl.length > 0) return "url";
      const byContent = await getJson<ClaimRecord>(
        `claims?campaign_pda=eq.${q(campaignPda)}&content_hash=eq.${q(contentHash)}&select=id&limit=1`,
      );
      return byContent.length > 0 ? "content" : null;
    },
    async insertClaim(row) {
      const res = await fetch(rest("claims"), {
        method: "POST",
        headers: { ...headers, Prefer: "return=minimal" },
        body: JSON.stringify({
          id: row.id,
          campaign_pda: row.campaignPda,
          promoter: row.promoter,
          url_hash: row.urlHash,
          content_hash: row.contentHash,
          signature: row.signature,
          reward_lamports: row.rewardLamports,
          created_at: row.createdAt,
        }),
      });
      if (res.status === 409) {
        const text = await res.text();
        if (text.includes("url_hash")) return { ok: false, duplicate: "url" };
        if (text.includes("content_hash")) return { ok: false, duplicate: "content" };
        return { ok: false, duplicate: "unknown" };
      }
      if (!res.ok) throw new Error(`supabase insert failed: ${res.status}`);
      return { ok: true };
    },
    async listClaims({ campaign, limit }) {
      const filter = campaign ? `campaign_pda=eq.${q(campaign)}&` : "";
      return (await getJson<ClaimRecord>(`claims?${filter}order=created_at.desc&limit=${limit}`)).map(toClaim);
    },
  };
}
