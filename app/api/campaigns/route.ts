import { type NextRequest } from "next/server";
import { z } from "zod";
import { isAddress } from "@solana/kit";
import { toCampaignDto } from "@/lib/server/campaigns";
import { getDeps } from "@/lib/server/deps";
import { env } from "@/lib/server/env";
import { apiError, handleFailure, invalidInput, json, readJson } from "@/lib/server/http";
import type { CampaignDto, CampaignsResponse } from "@/lib/shared/types";
import { deriveCampaignPda } from "@/lib/solana/program";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const address = z.string().refine((v) => isAddress(v), "must be a base58 address");

const registerSchema = z.object({
  pda: address,
  signature: z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{64,90}$/, "must be a base58 signature"),
  title: z.string().trim().min(1).max(80),
  pitch: z.string().trim().min(1).max(400),
  keyword: z.string().trim().min(1).max(32),
});

export async function GET(request: NextRequest): Promise<Response> {
  const creatorParam = request.nextUrl.searchParams.get("creator");
  if (creatorParam !== null && !isAddress(creatorParam)) {
    return invalidInput(new z.ZodError([{ code: "custom", path: ["creator"], message: "must be a base58 address", input: creatorParam }]));
  }
  try {
    const { chain, store } = await getDeps();
    const metas = await store.listCampaigns();
    const accounts = await chain.getCampaigns(metas.map((m) => m.pda));
    const campaigns: CampaignDto[] = [];
    for (const meta of metas) {
      const account = accounts.get(meta.pda);
      if (!account) continue;
      if (creatorParam && account.creator !== creatorParam) continue;
      campaigns.push(toCampaignDto(meta.pda, account, meta));
    }
    campaigns.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const body: CampaignsResponse = { campaigns };
    return json(body);
  } catch (error) {
    return handleFailure(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  const parsed = registerSchema.safeParse(await readJson(request));
  if (!parsed.success) return invalidInput(parsed.error);
  const input = parsed.data;
  try {
    const { chain, store } = await getDeps();
    const account = await chain.getCampaign(input.pda);
    if (!account) return apiError("not_on_chain", 422);
    const expected = await deriveCampaignPda({ creator: account.creator, campaignId: account.campaignId, programId: env.programId() });
    if (expected !== input.pda) return apiError("not_on_chain", 422);
    const meta = {
      pda: input.pda,
      title: input.title,
      pitch: input.pitch,
      keyword: input.keyword,
      audioUrl: null,
      createdAt: new Date().toISOString(),
    };
    const inserted = await store.insertCampaign(meta);
    if (!inserted) return apiError("already_registered", 409);
    return json(toCampaignDto(input.pda, account, meta), 201);
  } catch (error) {
    return handleFailure(error);
  }
}
