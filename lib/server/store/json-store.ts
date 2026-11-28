import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { CampaignMeta, ClaimRow, Store } from "./store";

type Data = { campaigns: CampaignMeta[]; claims: ClaimRow[] };

export function createJsonStore(file: string = path.join(process.cwd(), ".data", "store.json")): Store {
  let queue: Promise<unknown> = Promise.resolve();

  const load = async (): Promise<Data> => {
    try {
      const parsed: unknown = JSON.parse(await readFile(/*turbopackIgnore: true*/ file, "utf8"));
      if (parsed && typeof parsed === "object" && "campaigns" in parsed && "claims" in parsed) {
        return parsed as Data;
      }
    } catch {
      return { campaigns: [], claims: [] };
    }
    return { campaigns: [], claims: [] };
  };

  const save = async (data: Data): Promise<void> => {
    await mkdir(/*turbopackIgnore: true*/ path.dirname(file), { recursive: true });
    const tmp = `${file}.${randomUUID()}.tmp`;
    await writeFile(/*turbopackIgnore: true*/ tmp, JSON.stringify(data, null, 2), "utf8");
    await rename(/*turbopackIgnore: true*/ tmp, file);
  };

  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = queue.then(fn, fn);
    queue = next.catch(() => undefined);
    return next;
  };

  return {
    kind: "json",
    getCampaign: (pda) => serial(async () => (await load()).campaigns.find((c) => c.pda === pda) ?? null),
    listCampaigns: () => serial(async () => (await load()).campaigns),
    insertCampaign: (meta) =>
      serial(async () => {
        const data = await load();
        if (data.campaigns.some((c) => c.pda === meta.pda)) return false;
        data.campaigns.push(meta);
        await save(data);
        return true;
      }),
    setAudioUrl: (pda, audioUrl) =>
      serial(async () => {
        const data = await load();
        const found = data.campaigns.find((c) => c.pda === pda);
        if (found) {
          found.audioUrl = audioUrl;
          await save(data);
        }
      }),
    findDuplicate: (campaignPda, urlHash, contentHash) =>
      serial(async () => {
        const claims = (await load()).claims.filter((c) => c.campaignPda === campaignPda);
        if (claims.some((c) => c.urlHash === urlHash)) return "url";
        if (claims.some((c) => c.contentHash === contentHash)) return "content";
        return null;
      }),
    insertClaim: (row) =>
      serial(async () => {
        const data = await load();
        const same = data.claims.filter((c) => c.campaignPda === row.campaignPda);
        if (same.some((c) => c.urlHash === row.urlHash)) return { ok: false, duplicate: "url" };
        if (same.some((c) => c.contentHash === row.contentHash)) return { ok: false, duplicate: "content" };
        data.claims.push(row);
        await save(data);
        return { ok: true };
      }),
    listClaims: ({ campaign, limit }) =>
      serial(async () => {
        const all = (await load()).claims.filter((c) => !campaign || c.campaignPda === campaign);
        return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
      }),
  };
}
