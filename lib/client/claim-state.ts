import type { DuplicateReason, RejectReason, VerifyPaid } from "@/lib/shared/types";
import type { ApiFailure } from "./api";

export type VerifyStep = "scraping" | "checking" | "paying";

export const VERIFY_STEPS: readonly VerifyStep[] = ["scraping", "checking", "paying"];

export type ClaimState =
  | { phase: "idle" }
  | { phase: "entering" }
  | { phase: "verifying"; step: VerifyStep }
  | { phase: "paid"; result: VerifyPaid }
  | { phase: "duplicate"; reason: DuplicateReason }
  | { phase: "rejected"; reason: RejectReason; message: string }
  | { phase: "error"; message: string };

export type ClaimAction =
  | { type: "edit" }
  | { type: "submit" }
  | { type: "advance"; step: VerifyStep }
  | { type: "paid"; result: VerifyPaid }
  | { type: "duplicate"; reason: DuplicateReason }
  | { type: "rejected"; reason: RejectReason; message: string }
  | { type: "failed"; message: string }
  | { type: "reset" };

export function claimReducer(state: ClaimState, action: ClaimAction): ClaimState {
  switch (action.type) {
    case "edit":
      return state.phase === "verifying" ? state : { phase: "entering" };
    case "submit":
      return state.phase === "verifying" ? state : { phase: "verifying", step: "scraping" };
    case "advance":
      return state.phase === "verifying" ? { phase: "verifying", step: action.step } : state;
    case "paid":
      return { phase: "paid", result: action.result };
    case "duplicate":
      return { phase: "duplicate", reason: action.reason };
    case "rejected":
      return { phase: "rejected", reason: action.reason, message: action.message };
    case "failed":
      return { phase: "error", message: action.message };
    case "reset":
      return { phase: "idle" };
  }
}

export const REJECT_TITLES: Record<RejectReason, string> = {
  campaign_inactive: "This campaign is closed",
  pool_empty: "The reward pool is empty",
  scrape_failed: "We could not read that page",
  keyword_missing: "The campaign keyword is missing",
  domain_missing: "The campaign link is missing",
  too_short: "The post is too short",
  code_missing: "Your claim code is missing",
  unsafe_url: "That link cannot be checked",
};

export const REJECT_HINTS: Record<RejectReason, string> = {
  campaign_inactive: "The founder closed this campaign. Browse other live campaigns.",
  pool_empty: "Every reward in this pool has been paid out.",
  scrape_failed: "Make sure the post is public and loads without a login, then try again.",
  keyword_missing: "Mention the campaign keyword in the post text and verify again.",
  domain_missing: "Add the campaign link to the post and verify again.",
  too_short: "Add more text to reach the minimum word count and verify again.",
  code_missing: "Paste your claim code into the post exactly as shown, then verify again.",
  unsafe_url: "Use a public https link to a post, such as a Gist or a blog page.",
};

export const DUPLICATE_HINTS: Record<DuplicateReason, string> = {
  url: "This link already earned a reward on this campaign.",
  content: "A post with the same text already earned a reward on this campaign.",
  onchain: "The chain already holds a receipt for this link on this campaign.",
};

export function describeFailure(failure: ApiFailure): string {
  switch (failure.code) {
    case "rate_limited":
      return failure.retryAfterSeconds
        ? `Too many attempts. Try again in ${failure.retryAfterSeconds} seconds.`
        : "Too many attempts. Wait a moment and try again.";
    case "chain_unavailable":
      return "The Solana network did not answer. Try again in a few seconds.";
    case "campaign_not_found":
    case "not_found":
      return "This campaign no longer exists.";
    case "invalid_input":
      return "Check the wallet address and the link, then try again.";
    case "network":
      return "Could not reach SolBuzz. Check your connection and try again.";
    default:
      return "Something went wrong on our side. Try again in a moment.";
  }
}
