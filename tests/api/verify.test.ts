import { beforeEach, describe, expect, it } from "vitest";
import { claimCode } from "@/lib/shared/claim-code";
import { verify } from "@/lib/server/verify";
import type { Store } from "@/lib/server/store/store";
import { CAMPAIGN, FakeChain, FakeScraper, WALLET, account, freshStore, goodPost } from "./helpers";

const input = { campaign: CAMPAIGN, url: "https://gist.github.com/a/b", wallet: WALLET };
const code = claimCode(WALLET);
const safe = async (url: string) => ({ ok: true as const, url: new URL(url) });

let chain: FakeChain;
let store: Store;

beforeEach(async () => {
  chain = new FakeChain();
  store = await freshStore();
});

const run = (scraper: FakeScraper, over: Partial<typeof input> = {}) =>
  verify({ ...input, ...over }, { chain, scraper, store, checkUrl: safe });

describe("verify", () => {
  it("pays a valid post and records the claim", async () => {
    const out = await run(new FakeScraper(goodPost(code)));
    expect(out.kind).toBe("response");
    if (out.kind !== "response" || out.body.status !== "paid") throw new Error("expected paid");
    expect(out.body.rewardLamports).toBe("50000000");
    expect(out.body.wordCount).toBeGreaterThanOrEqual(40);
    expect(out.body.snippet.length).toBeLessThanOrEqual(240);
    expect(chain.sends).toHaveLength(1);
    expect((await store.listClaims({ limit: 5 })).length).toBe(1);
  });

  it("rejects the same url and the same content as duplicates without sending", async () => {
    await run(new FakeScraper(goodPost(code)));
    const again = await run(new FakeScraper(goodPost(code)));
    expect(again).toEqual({ kind: "response", body: { status: "duplicate", reason: "url" } });
    const copy = await run(new FakeScraper(goodPost(code)), { url: "https://gist.github.com/other/copy" });
    expect(copy).toEqual({ kind: "response", body: { status: "duplicate", reason: "content" } });
    expect(chain.sends).toHaveLength(1);
  });

  it("treats utm params and fragments as the same url", async () => {
    await run(new FakeScraper(goodPost(code)));
    const again = await run(new FakeScraper(goodPost(code)), { url: "https://GIST.github.com/a/b/?utm_source=x#frag" });
    expect(again).toEqual({ kind: "response", body: { status: "duplicate", reason: "url" } });
  });

  it("rejects a post without the claim code", async () => {
    const out = await run(new FakeScraper(goodPost("SB-someoneelse")));
    expect(out).toMatchObject({ body: { status: "rejected", reason: "code_missing" } });
    expect(chain.sends).toHaveLength(0);
  });

  it("rejects short, keyword-less and domain-less posts", async () => {
    expect(await run(new FakeScraper(goodPost(code, 5)))).toMatchObject({ body: { reason: "too_short" } });
    expect(await run(new FakeScraper(goodPost(code).replace(/dev3pack/gi, "x")))).toMatchObject({
      body: { reason: "keyword_missing" },
    });
    expect(await run(new FakeScraper(goodPost(code).replace("hack.dev3pack.xyz", "example.com")))).toMatchObject({
      body: { reason: "domain_missing" },
    });
  });

  it("maps scrape failure, inactive and empty pool", async () => {
    expect(await run(new FakeScraper(null))).toMatchObject({ body: { reason: "scrape_failed" } });
    chain.campaign = account({ isActive: false });
    expect(await run(new FakeScraper(goodPost(code)))).toMatchObject({ body: { reason: "campaign_inactive" } });
    chain.campaign = account({ remainingLamports: 1n });
    expect(await run(new FakeScraper(goodPost(code)))).toMatchObject({ body: { reason: "pool_empty" } });
  });

  it("returns duplicate/onchain when the receipt exists", async () => {
    chain.sendResult = { ok: false, reason: "receipt_exists", message: "exists" };
    const out = await run(new FakeScraper(goodPost(code)));
    expect(out).toEqual({ kind: "response", body: { status: "duplicate", reason: "onchain" } });
  });

  it("still returns paid if the store insert fails after the transaction", async () => {
    store.insertClaim = async () => {
      throw new Error("db down");
    };
    const out = await run(new FakeScraper(goodPost(code)));
    expect(out).toMatchObject({ body: { status: "paid" } });
  });

  it("returns campaign_not_found for an unknown campaign", async () => {
    chain.campaign = null;
    expect(await run(new FakeScraper(goodPost(code)))).toEqual({ kind: "campaign_not_found" });
  });

  it("rejects unsafe urls with no scrape and no chain call", async () => {
    for (const url of ["http://127.0.0.1/x", "http://169.254.169.254/latest", "file:///etc/passwd", "https://user:pw@example.com/", "http://localhost/"]) {
      const scraper = new FakeScraper(goodPost(code));
      const out = await verify({ ...input, url }, { chain, scraper, store });
      expect(out).toMatchObject({ body: { status: "rejected", reason: "unsafe_url" } });
      expect(scraper.calls).toBe(0);
    }
    expect(chain.sends).toHaveLength(0);
  });
});
