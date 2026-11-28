export const CLAIM_CODE_PREFIX = "SB-";

export function claimCode(wallet: string): string {
  return `${CLAIM_CODE_PREFIX}${wallet.slice(0, 8)}`;
}
