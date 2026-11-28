import { isAddress } from "@solana/kit";
import { generateAudio, readCachedAudio } from "@/lib/server/audio";
import { getDeps } from "@/lib/server/deps";
import { apiError, handleFailure, json } from "@/lib/server/http";
import { RateLimiter, clientIp } from "@/lib/server/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const limiter = new RateLimiter(5, 60_000);

export async function GET(_request: Request, ctx: { params: Promise<{ pda: string }> }): Promise<Response> {
  const { pda } = await ctx.params;
  if (!isAddress(pda)) return apiError("not_found", 404);
  const audio = await readCachedAudio(pda);
  if (!audio) return apiError("not_found", 404);
  return new Response(new Uint8Array(audio), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=86400" } });
}

export async function POST(request: Request, ctx: { params: Promise<{ pda: string }> }): Promise<Response> {
  const { pda } = await ctx.params;
  if (!isAddress(pda)) return apiError("not_found", 404);
  const rate = limiter.check(clientIp(request.headers));
  if (!rate.allowed) return apiError("rate_limited", 429, undefined, { "Retry-After": String(rate.retryAfterSeconds) });
  try {
    const { store } = await getDeps();
    const meta = await store.getCampaign(pda);
    if (!meta) return apiError("not_found", 404);
    const audioUrl = `/api/campaigns/${pda}/audio`;
    if (meta.audioUrl && (await readCachedAudio(pda))) return json({ audioUrl });
    const generated = await generateAudio(pda, `${meta.title}. ${meta.pitch}`);
    if (!generated) return apiError("chain_unavailable", 502);
    await store.setAudioUrl(pda, audioUrl);
    return json({ audioUrl }, 201);
  } catch (error) {
    return handleFailure(error);
  }
}
