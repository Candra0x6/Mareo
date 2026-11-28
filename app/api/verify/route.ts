import { z } from "zod";
import { isAddress } from "@solana/kit";
import { getDeps, verifyIpLimiter, verifyWalletLimiter } from "@/lib/server/deps";
import { apiError, handleFailure, invalidInput, json, readJson } from "@/lib/server/http";
import { clientIp } from "@/lib/server/rate-limit";
import { verify } from "@/lib/server/verify";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const schema = z.object({
  campaign: z.string().refine((v) => isAddress(v), "must be a base58 address"),
  url: z.string().min(1).max(2048),
  wallet: z.string().refine((v) => isAddress(v), "must be a base58 address"),
});

export async function POST(request: Request): Promise<Response> {
  const ip = verifyIpLimiter.check(clientIp(request.headers));
  if (!ip.allowed) return apiError("rate_limited", 429, undefined, { "Retry-After": String(ip.retryAfterSeconds) });

  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return invalidInput(parsed.error);

  const wallet = verifyWalletLimiter.check(parsed.data.wallet);
  if (!wallet.allowed) return apiError("rate_limited", 429, undefined, { "Retry-After": String(wallet.retryAfterSeconds) });

  try {
    const outcome = await verify(parsed.data, await getDeps());
    if (outcome.kind === "campaign_not_found") return apiError("campaign_not_found", 404);
    if (outcome.kind === "chain_unavailable") return apiError("chain_unavailable", 502);
    return json(outcome.body);
  } catch (error) {
    return handleFailure(error);
  }
}
