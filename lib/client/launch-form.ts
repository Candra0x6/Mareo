import type { CampaignDto } from "@/lib/shared/types";
import { parseSolToLamports } from "./lamports";

export type LaunchFields = {
  title: string;
  pitch: string;
  domain: string;
  keyword: string;
  reward: string;
  pool: string;
  minWords: string;
};

export type LaunchFieldName = keyof LaunchFields;

export type LaunchErrors = Partial<Record<LaunchFieldName, string>>;

export type LaunchValues = {
  title: string;
  pitch: string;
  targetDomain: string;
  keyword: string;
  rewardLamports: bigint;
  poolLamports: bigint;
  minWordCount: number;
};

export const EMPTY_LAUNCH_FIELDS: LaunchFields = {
  title: "",
  pitch: "",
  domain: "",
  keyword: "",
  reward: "0.05",
  pool: "1",
  minWords: "40",
};

const LIMITS = { title: 80, pitch: 400, keyword: 32, domainBytes: 64, maxWords: 65535 } as const;
const HOST_PATTERN = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");
}

export function validateLaunch(fields: LaunchFields): { errors: LaunchErrors; values: LaunchValues | null } {
  const errors: LaunchErrors = {};
  const title = fields.title.trim();
  const pitch = fields.pitch.trim();
  const keyword = fields.keyword.trim();
  const domain = normalizeDomain(fields.domain);
  const reward = parseSolToLamports(fields.reward);
  const pool = parseSolToLamports(fields.pool);
  const minWords = /^\d+$/.test(fields.minWords.trim()) ? Number(fields.minWords.trim()) : Number.NaN;

  if (title.length === 0) errors.title = "Give the campaign a title.";
  else if (title.length > LIMITS.title) errors.title = `Keep the title under ${LIMITS.title} characters.`;

  if (pitch.length === 0) errors.pitch = "Tell creators what to write about.";
  else if (pitch.length > LIMITS.pitch) errors.pitch = `Keep the pitch under ${LIMITS.pitch} characters.`;

  if (!HOST_PATTERN.test(domain)) errors.domain = "Enter the site creators must link to, like example.com.";
  else if (new TextEncoder().encode(domain).length > LIMITS.domainBytes) errors.domain = "That domain is too long.";

  if (keyword.length === 0) errors.keyword = "Pick a keyword every post must include.";
  else if (keyword.length > LIMITS.keyword) errors.keyword = `Keep the keyword under ${LIMITS.keyword} characters.`;

  if (reward === null || reward === 0n) errors.reward = "Enter a reward above 0 SOL, with up to 9 decimals.";
  if (pool === null) errors.pool = "Enter a pool amount in SOL, with up to 9 decimals.";
  else if (reward !== null && reward > 0n && pool < reward) errors.pool = "The pool must cover at least one reward.";

  if (!Number.isInteger(minWords) || minWords < 1 || minWords > LIMITS.maxWords) {
    errors.minWords = "Enter a whole number of words, 1 or more.";
  }

  if (Object.keys(errors).length > 0 || reward === null || pool === null) return { errors, values: null };

  return {
    errors,
    values: {
      title,
      pitch,
      targetDomain: domain,
      keyword,
      rewardLamports: reward,
      poolLamports: pool,
      minWordCount: minWords,
    },
  };
}

export function describeSendError(error: unknown): string {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  const lower = text.toLowerCase();
  if (lower.includes("reject") || lower.includes("denied") || lower.includes("declined") || lower.includes("cancel")) {
    return "The wallet request was rejected. Approve it in your wallet to create the campaign.";
  }
  if (lower.includes("insufficient") || lower.includes("0x1") || lower.includes("debit an account")) {
    return "Your wallet does not hold enough SOL for the pool plus network fees. Add devnet SOL and try again.";
  }
  if (lower.includes("blockhash")) {
    return "The transaction expired before it confirmed. Try again.";
  }
  return "The transaction did not go through. Nothing was charged for a failed transaction, so you can try again.";
}

export const LAUNCH_STEPS = [
  { key: "details", label: "Details", fields: ["title", "pitch", "domain", "keyword"] },
  { key: "reward", label: "Reward", fields: ["reward", "pool", "minWords"] },
  { key: "fund", label: "Fund", fields: [] },
] as const satisfies readonly { key: string; label: string; fields: readonly LaunchFieldName[] }[];

const LAMPORTS_PER_SOL = 1_000_000_000n;

export function solToUnits(input: string, decimals: number): number | null {
  const lamports = parseSolToLamports(input);
  if (lamports === null) return null;
  return Number(lamports / (LAMPORTS_PER_SOL / 10n ** BigInt(decimals)));
}

export function unitsToSol(units: number, decimals: number): string {
  const scale = 10 ** decimals;
  const whole = Math.floor(units / scale);
  const fraction = String(units % scale)
    .padStart(decimals, "0")
    .replace(/0+$/, "");
  return fraction.length > 0 ? `${whole}.${fraction}` : String(whole);
}

export function postsFunded(fields: LaunchFields): bigint {
  const reward = parseSolToLamports(fields.reward);
  const pool = parseSolToLamports(fields.pool);
  if (reward === null || pool === null || reward === 0n) return 0n;
  return pool / reward;
}

export function previewCampaign(fields: LaunchFields): CampaignDto {
  const reward = parseSolToLamports(fields.reward) ?? 0n;
  const pool = parseSolToLamports(fields.pool) ?? 0n;
  return {
    pda: `preview:${normalizeDomain(fields.domain)}:${fields.keyword.trim().toLowerCase()}:${fields.title.trim().toLowerCase()}`,
    creator: "",
    verifier: "",
    campaignId: "0",
    title: fields.title.trim() || "Your campaign title",
    pitch: fields.pitch.trim() || "One line that tells creators what to post.",
    targetDomain: normalizeDomain(fields.domain) || "yourdomain.com",
    keyword: fields.keyword.trim(),
    minWordCount: Number(fields.minWords) || 0,
    rewardLamports: reward.toString(),
    remainingLamports: pool.toString(),
    claimsCount: 0,
    isActive: true,
    createdAt: new Date(0).toISOString(),
    audioUrl: null,
  };
}
