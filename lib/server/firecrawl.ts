import { z } from "zod";
import { env } from "./env";
import { claimCode } from "../shared/claim-code";
import { normalizeUrl } from "./hash";
import { FIRECRAWL_FIXTURES } from "./fixtures/firecrawl-fixtures";

export type ScrapeResult = { ok: true; markdown: string } | { ok: false; message: string };

export interface Scraper {
  scrape(url: string, wallet: string): Promise<ScrapeResult>;
}

const responseSchema = z.object({
  success: z.boolean().optional(),
  data: z.object({ markdown: z.string().optional() }).optional(),
});

export function createFirecrawlScraper(): Scraper {
  return {
    async scrape(url) {
      const key = env.firecrawlKey();
      let res: Response;
      try {
        res = await fetch("https://api.firecrawl.dev/v2/scrape", {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({ url, formats: ["markdown"], onlyMainContent: true }),
          signal: AbortSignal.timeout(25_000),
          redirect: "error",
        });
      } catch {
        return { ok: false, message: "The page could not be fetched." };
      }
      if (!res.ok) return { ok: false, message: `The scraper returned ${res.status}.` };
      const parsed = responseSchema.safeParse(await res.json().catch(() => null));
      const markdown = parsed.success ? parsed.data.data?.markdown : undefined;
      if (!markdown || markdown.trim().length === 0) return { ok: false, message: "The page had no readable content." };
      return { ok: true, markdown };
    },
  };
}

export function createFixtureScraper(): Scraper {
  return {
    async scrape(url, wallet) {
      const normalized = normalizeUrl(url);
      const entry = FIRECRAWL_FIXTURES.find((f) => normalizeUrl(f.url) === normalized);
      console.warn(`[FIXTURE MODE] FIRECRAWL_FIXTURE_MODE=1: serving recorded markdown, no real scrape for ${normalized}`);
      if (!entry) return { ok: false, message: "No recorded fixture for this URL." };
      return { ok: true, markdown: entry.markdown.replaceAll("{{CLAIM_CODE}}", claimCode(wallet)) };
    },
  };
}

let shared: Scraper | null = null;
export function getScraper(): Scraper {
  if (!shared) {
    if (env.fixtureMode()) console.warn("[FIXTURE MODE] Firecrawl fixtures are ON. Verification results are not from live pages.");
    shared = env.fixtureMode() ? createFixtureScraper() : createFirecrawlScraper();
  }
  return shared;
}
