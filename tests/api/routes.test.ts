import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as verifyPost } from "@/app/api/verify/route";
import { GET as payoutsGet } from "@/app/api/payouts/route";
import { GET as campaignsGet } from "@/app/api/campaigns/route";
import { GET as campaignGet } from "@/app/api/campaigns/[pda]/route";
import { resetLimitersForTest, setDepsForTest } from "@/lib/server/deps";
import { claimCode } from "@/lib/shared/claim-code";
import { NextRequest } from "next/server";
import { CAMPAIGN, FakeChain, FakeScraper, WALLET, freshStore, goodPost } from "./helpers";

const post = (body: unknown, ip = "1.1.1.1") =>
  new Request("http://localhost/api/verify", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });

let chain: FakeChain;
let fetchSpy: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  chain = new FakeChain();
  setDepsForTest({ chain, scraper: new FakeScraper(goodPost(claimCode(WALLET))), store: await freshStore() });
  resetLimitersForTest();
  fetchSpy = vi.spyOn(globalThis, "fetch");
});

afterEach(() => {
  setDepsForTest(null);
  fetchSpy.mockRestore();
});

describe("POST /api/verify", () => {
  it("returns 400 invalid_input", async () => {
    const res = await verifyPost(post({ campaign: "nope" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("invalid_input");
  });

  it("returns unsafe_url with no outbound request", async () => {
    for (const url of ["http://127.0.0.1", "http://169.254.169.254/latest/meta-data"]) {
      const res = await verifyPost(post({ campaign: CAMPAIGN, wallet: WALLET, url }));
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ status: "rejected", reason: "unsafe_url" });
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("returns paid and then duplicate", async () => {
    const body = { campaign: CAMPAIGN, wallet: WALLET, url: "https://gist.github.com/a/b" };
    expect((await (await verifyPost(post(body))).json()).status).toBe("paid");
    expect(await (await verifyPost(post(body))).json()).toEqual({ status: "duplicate", reason: "url" });
  });

  it("returns 404 for an unknown campaign", async () => {
    chain.campaign = null;
    const res = await verifyPost(post({ campaign: CAMPAIGN, wallet: WALLET, url: "https://gist.github.com/a/b" }));
    expect(res.status).toBe(404);
  });

  it("rate limits the 11th request per minute per ip with Retry-After", async () => {
    const body = { campaign: CAMPAIGN, wallet: WALLET, url: "http://127.0.0.1" };
    for (let i = 0; i < 10; i++) expect((await verifyPost(post(body, "9.9.9.9"))).status).toBe(200);
    const res = await verifyPost(post(body, "9.9.9.9"));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await res.json()).error).toBe("rate_limited");
  });

  it("rate limits per wallet across ips", async () => {
    const body = { campaign: CAMPAIGN, wallet: WALLET, url: "http://127.0.0.1" };
    for (let i = 0; i < 10; i++) await verifyPost(post(body, `2.2.2.${i}`));
    expect((await verifyPost(post(body, "3.3.3.3"))).status).toBe(429);
  });
});

describe("read endpoints", () => {
  it("lists campaigns with chain state and filters by creator", async () => {
    const all = await (await campaignsGet(new NextRequest("http://localhost/api/campaigns"))).json();
    expect(all.campaigns).toHaveLength(1);
    expect(all.campaigns[0]).toMatchObject({ pda: CAMPAIGN, rewardLamports: "50000000", keyword: "Dev3pack" });
    const none = await (await campaignsGet(new NextRequest(`http://localhost/api/campaigns?creator=${WALLET}`))).json();
    expect(none.campaigns).toHaveLength(0);
    const bad = await campaignsGet(new NextRequest("http://localhost/api/campaigns?creator=zz"));
    expect(bad.status).toBe(400);
  });

  it("gets one campaign or 404", async () => {
    const ok = await campaignGet(new Request("http://x"), { params: Promise.resolve({ pda: CAMPAIGN }) });
    expect(ok.status).toBe(200);
    const missing = await campaignGet(new Request("http://x"), { params: Promise.resolve({ pda: "bad" }) });
    expect(missing.status).toBe(404);
  });

  it("lists payouts and validates query", async () => {
    await verifyPost(post({ campaign: CAMPAIGN, wallet: WALLET, url: "https://gist.github.com/a/b" }));
    const res = await payoutsGet(new NextRequest(`http://localhost/api/payouts?limit=5&campaign=${CAMPAIGN}`));
    const data = await res.json();
    expect(data.payouts).toHaveLength(1);
    expect(data.payouts[0].explorerUrl).toContain("cluster=devnet");
    expect((await payoutsGet(new NextRequest("http://localhost/api/payouts?limit=0"))).status).toBe(400);
  });
});
