import { randomUUID } from "node:crypto";
import type { VerifyResponse } from "../shared/types";
import { claimCode } from "../shared/claim-code";
import { type Chain, ChainUnavailableError } from "./chain";
import { explorerTxUrl } from "./env";
import type { Scraper } from "./firecrawl";
import { contentHash, normalizeUrl, sha256Bytes, toHex } from "./hash";
import type { Store } from "./store/store";
import { checkUrlSafety } from "./url-safety";

export type VerifyDeps = {
  chain: Chain;
  scraper: Scraper;
  store: Store;
  now?: () => number;
  checkUrl?: typeof checkUrlSafety;
};

export type VerifyOutcome =
  | { kind: "response"; body: VerifyResponse }
  | { kind: "campaign_not_found" }
  | { kind: "chain_unavailable" };

export function countWords(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`|~-]+/g, " ");
  const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  return words.length;
}

const reject = (reason: Extract<VerifyResponse, { status: "rejected" }>["reason"], message: string): VerifyOutcome => ({
  kind: "response",
  body: { status: "rejected", reason, message },
});

export async function verify(
  input: { campaign: string; url: string; wallet: string },
  deps: VerifyDeps,
): Promise<VerifyOutcome> {
  const now = deps.now ?? Date.now;
  const started = now();
  const check = deps.checkUrl ?? checkUrlSafety;

  const safety = await check(input.url);
  if (!safety.ok) return reject("unsafe_url", safety.message);

  let campaign;
  try {
    campaign = await deps.chain.getCampaign(input.campaign);
  } catch (error) {
    if (error instanceof ChainUnavailableError) return { kind: "chain_unavailable" };
    throw error;
  }
  if (!campaign) return { kind: "campaign_not_found" };
  if (!campaign.isActive) return reject("campaign_inactive", "This campaign is closed.");
  if (campaign.remainingLamports < campaign.rewardLamports) return reject("pool_empty", "The campaign pool is empty.");

  const meta = await deps.store.getCampaign(input.campaign);
  if (!meta) return { kind: "campaign_not_found" };

  const scraped = await deps.scraper.scrape(input.url, input.wallet);
  if (!scraped.ok) return reject("scrape_failed", scraped.message);
  const markdown = scraped.markdown;
  const lower = markdown.toLowerCase();

  if (!lower.includes(meta.keyword.toLowerCase())) return reject("keyword_missing", `The post must mention "${meta.keyword}".`);
  if (!lower.includes(campaign.targetDomain.toLowerCase())) {
    return reject("domain_missing", `The post must link to ${campaign.targetDomain}.`);
  }
  const wordCount = countWords(markdown);
  if (wordCount < campaign.minWordCount) {
    return reject("too_short", `The post has ${wordCount} words, ${campaign.minWordCount} are required.`);
  }
  const code = claimCode(input.wallet);
  if (!markdown.includes(code)) return reject("code_missing", `The post must contain your claim code ${code}.`);

  const urlHashBytes = sha256Bytes(normalizeUrl(input.url));
  const contentHashBytes = contentHash(markdown);
  const urlHashHex = toHex(urlHashBytes);
  const contentHashHex = toHex(contentHashBytes);

  const duplicate = await deps.store.findDuplicate(input.campaign, urlHashHex, contentHashHex);
  if (duplicate) return { kind: "response", body: { status: "duplicate", reason: duplicate } };

  let sent;
  try {
    sent = await deps.chain.sendClaim({
      campaign: input.campaign,
      promoter: input.wallet,
      urlHash: urlHashBytes,
      contentHash: contentHashBytes,
    });
  } catch (error) {
    if (error instanceof ChainUnavailableError) return { kind: "chain_unavailable" };
    throw error;
  }
  if (!sent.ok) {
    if (sent.reason === "receipt_exists") return { kind: "response", body: { status: "duplicate", reason: "onchain" } };
    console.error(`[verify] claim transaction failed: ${sent.message}`);
    return { kind: "chain_unavailable" };
  }
  const elapsedMs = now() - started;

  try {
    const inserted = await deps.store.insertClaim({
      id: randomUUID(),
      campaignPda: input.campaign,
      promoter: input.wallet,
      urlHash: urlHashHex,
      contentHash: contentHashHex,
      signature: sent.signature,
      rewardLamports: campaign.rewardLamports.toString(),
      createdAt: new Date(now()).toISOString(),
    });
    if (!inserted.ok) console.error(`[verify] paid ${sent.signature} but store reports duplicate ${inserted.duplicate}`);
  } catch (error) {
    console.error(`[verify] paid ${sent.signature} but store insert failed: ${error instanceof Error ? error.message : "error"}`);
  }

  return {
    kind: "response",
    body: {
      status: "paid",
      signature: sent.signature,
      explorerUrl: explorerTxUrl(sent.signature),
      rewardLamports: campaign.rewardLamports.toString(),
      wordCount,
      snippet: markdown.trim().slice(0, 240),
      elapsedMs,
    },
  };
}
