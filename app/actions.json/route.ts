import { ACTIONS_CORS } from "@/lib/server/cors";

export const dynamic = "force-dynamic";

export function GET(): Response {
  return Response.json(
    { rules: [{ pathPattern: "/bounty/*", apiPath: "/api/actions/bounty/*" }] },
    { headers: ACTIONS_CORS },
  );
}

export function OPTIONS(): Response {
  return new Response(null, { headers: ACTIONS_CORS });
}
