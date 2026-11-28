import { isAddress } from "@solana/kit";
import { toCampaignDto } from "@/lib/server/campaigns";
import { getDeps } from "@/lib/server/deps";
import { apiError, handleFailure, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, ctx: { params: Promise<{ pda: string }> }): Promise<Response> {
  const { pda } = await ctx.params;
  if (!isAddress(pda)) return apiError("not_found", 404);
  try {
    const { chain, store } = await getDeps();
    const meta = await store.getCampaign(pda);
    if (!meta) return apiError("not_found", 404);
    const account = await chain.getCampaign(pda);
    if (!account) return apiError("not_found", 404);
    return json(toCampaignDto(pda, account, meta));
  } catch (error) {
    return handleFailure(error);
  }
}
