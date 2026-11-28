import { isAddress } from "@solana/kit";
import { z } from "zod";
import { getDeps } from "@/lib/server/deps";
import { ACTIONS_CORS } from "@/lib/server/cors";
import { env } from "@/lib/server/env";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const lamportsPerSol = 1_000_000_000n;

function solText(lamports: bigint): string {
  const whole = lamports / lamportsPerSol;
  const frac = (lamports % lamportsPerSol).toString().padStart(9, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole.toString();
}

function fail(message: string, status: number): Response {
  return Response.json({ message }, { status, headers: ACTIONS_CORS });
}

export async function GET(_request: Request, ctx: { params: Promise<{ pda: string }> }): Promise<Response> {
  const { pda } = await ctx.params;
  if (!isAddress(pda)) return fail("Unknown campaign.", 404);
  try {
    const { chain, store } = await getDeps();
    const meta = await store.getCampaign(pda);
    const account = meta ? await chain.getCampaign(pda) : null;
    if (!meta || !account) return fail("Unknown campaign.", 404);
    const app = env.appUrl();
    return Response.json(
      {
        type: "action",
        icon: `${app}/icon.png`,
        title: meta.title,
        description: `${meta.pitch} Reward: ${solText(account.rewardLamports)} SOL per verified post. Pool left: ${solText(account.remainingLamports)} SOL.`,
        label: "Open campaign",
        disabled: !account.isActive,
        links: { actions: [{ type: "external-link", label: "Claim a bounty", href: `/api/actions/bounty/${pda}` }] },
      },
      { headers: ACTIONS_CORS },
    );
  } catch {
    return fail("Campaign data is unavailable.", 502);
  }
}

const postSchema = z.object({ account: z.string().refine((v) => isAddress(v)) });

export async function POST(request: Request, ctx: { params: Promise<{ pda: string }> }): Promise<Response> {
  const { pda } = await ctx.params;
  if (!isAddress(pda)) return fail("Unknown campaign.", 404);
  const body = postSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return fail("A valid account is required.", 400);
  return Response.json(
    {
      type: "external-link",
      externalLink: `${env.appUrl()}/campaigns/${pda}`,
      message: "Open the campaign to publish a post and claim your reward.",
    },
    { headers: ACTIONS_CORS },
  );
}

export function OPTIONS(): Response {
  return new Response(null, { headers: ACTIONS_CORS });
}
