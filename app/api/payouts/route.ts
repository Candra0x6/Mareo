import { type NextRequest } from "next/server";
import { z } from "zod";
import { isAddress } from "@solana/kit";
import { explorerTxUrl } from "@/lib/server/env";
import { getDeps } from "@/lib/server/deps";
import { handleFailure, invalidInput, json } from "@/lib/server/http";
import type { PayoutsResponse } from "@/lib/shared/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const schema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(10),
  campaign: z.string().refine((v) => isAddress(v), "must be a base58 address").optional(),
});

export async function GET(request: NextRequest): Promise<Response> {
  const params = request.nextUrl.searchParams;
  const parsed = schema.safeParse({
    limit: params.get("limit") ?? undefined,
    campaign: params.get("campaign") ?? undefined,
  });
  if (!parsed.success) return invalidInput(parsed.error);
  try {
    const { store } = await getDeps();
    const rows = await store.listClaims({ campaign: parsed.data.campaign, limit: parsed.data.limit });
    const body: PayoutsResponse = {
      payouts: rows.map((r) => ({
        campaign: r.campaignPda,
        promoter: r.promoter,
        rewardLamports: r.rewardLamports,
        signature: r.signature,
        explorerUrl: explorerTxUrl(r.signature),
        claimedAt: r.createdAt,
      })),
    };
    return json(body);
  } catch (error) {
    return handleFailure(error);
  }
}
