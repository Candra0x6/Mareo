import { describe, expect, it } from "vitest";
import { normalizeText, normalizeUrl, toHex, urlHash } from "@/lib/server/hash";
import { checkUrlSyntax } from "@/lib/server/url-safety";
import { RateLimiter } from "@/lib/server/rate-limit";
import { countWords } from "@/lib/server/verify";
import { createJsonStore } from "@/lib/server/store/json-store";
import { CAMPAIGN_DISCRIMINATOR, decodeCampaign } from "@/lib/solana/program";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

describe("hash rules", () => {
  it("normalizes urls", () => {
    expect(normalizeUrl(" HTTPS://Example.com:443/a/b/?z=1&utm_x=2&a=3&ref=q#h ")).toBe("https://example.com/a/b?a=3&z=1");
    expect(normalizeUrl("https://example.com/")).toBe("https://example.com/");
    expect(toHex(urlHash("https://example.com/a/"))).toBe(toHex(urlHash("https://example.com/a")));
  });
  it("normalizes text", () => {
    expect(normalizeText("  Ｈello \n\t WORLD ")).toBe("hello world");
  });
});

describe("url safety", () => {
  it("blocks unsafe forms", () => {
    for (const u of ["ftp://a.com", "http://10.0.0.1", "http://192.168.1.1", "http://[::1]/", "http://2130706433/", "http://a:b@c.com", "http://x.internal"]) {
      expect(checkUrlSyntax(u).ok, u).toBe(false);
    }
    expect(checkUrlSyntax("https://gist.github.com/x").ok).toBe(true);
  });
});

describe("rate limiter", () => {
  it("slides the window", () => {
    let t = 0;
    const rl = new RateLimiter(2, 1000, () => t);
    expect(rl.check("a").allowed).toBe(true);
    expect(rl.check("a").allowed).toBe(true);
    expect(rl.check("a").allowed).toBe(false);
    t = 1001;
    expect(rl.check("a").allowed).toBe(true);
  });
});

describe("countWords", () => {
  it("ignores markdown syntax", () => {
    expect(countWords("# Title\n\n- one two\n\n[link text](http://x.y) three")).toBe(6);
  });
});

describe("json store", () => {
  it("enforces both unique constraints and persists", async () => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), "sb-")), "s.json");
    const store = createJsonStore(file);
    const row = { id: "1", campaignPda: "c", promoter: "p", urlHash: "u", contentHash: "h", signature: "s", rewardLamports: "1", createdAt: "2026-01-01T00:00:00Z" };
    expect(await store.insertClaim(row)).toEqual({ ok: true });
    expect(await store.insertClaim({ ...row, id: "2", contentHash: "other" })).toEqual({ ok: false, duplicate: "url" });
    expect(await store.insertClaim({ ...row, id: "3", urlHash: "other" })).toEqual({ ok: false, duplicate: "content" });
    expect(await createJsonStore(file).findDuplicate("c", "u", "x")).toBe("url");
  });
});

describe("campaign decoder", () => {
  it("round-trips the contract layout", () => {
    const domain = new TextEncoder().encode("hack.dev3pack.xyz");
    const buf = new Uint8Array(8 + 32 + 32 + 8 + 4 + domain.length + 8 + 8 + 2 + 4 + 1 + 8 + 1);
    const view = new DataView(buf.buffer);
    buf.set(CAMPAIGN_DISCRIMINATOR, 0);
    buf[8] = 1;
    let o = 72;
    view.setBigUint64(o, 7n, true);
    o += 8;
    view.setUint32(o, domain.length, true);
    o += 4;
    buf.set(domain, o);
    o += domain.length;
    view.setBigUint64(o, 50_000_000n, true);
    o += 8;
    view.setBigUint64(o, 900n, true);
    o += 8;
    view.setUint16(o, 40, true);
    o += 2;
    view.setUint32(o, 3, true);
    o += 4;
    buf[o] = 1;
    o += 1;
    view.setBigInt64(o, 1_764_000_000n, true);
    o += 8;
    buf[o] = 254;
    expect(decodeCampaign(buf)).toMatchObject({
      campaignId: 7n,
      targetDomain: "hack.dev3pack.xyz",
      rewardLamports: 50_000_000n,
      remainingLamports: 900n,
      minWordCount: 40,
      claimsCount: 3,
      isActive: true,
      bump: 254,
    });
    expect(decodeCampaign(new Uint8Array(100))).toBeNull();
  });
});

import idl from "@/idl/solbuzz_escrow.json";
import { CLAIM_BOUNTY_DISCRIMINATOR } from "@/lib/solana/program";

describe("idl parity", () => {
  it("matches the published discriminators", () => {
    const campaign = idl.accounts.find((a: { name: string }) => a.name === "Campaign");
    const claim = idl.instructions.find((i: { name: string }) => i.name === "claim_bounty");
    expect(Array.from(CAMPAIGN_DISCRIMINATOR)).toEqual(campaign?.discriminator);
    expect(Array.from(CLAIM_BOUNTY_DISCRIMINATOR)).toEqual(claim?.discriminator);
  });
});
