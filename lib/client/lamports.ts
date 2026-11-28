const LAMPORTS_PER_SOL = 1_000_000_000n;
const SOL_DECIMALS = 9;
const SOL_INPUT_PATTERN = /^\d+(\.\d{1,9})?$/;
const LAMPORT_PATTERN = /^\d+$/;

export function parseLamports(value: string): bigint {
  return LAMPORT_PATTERN.test(value) ? BigInt(value) : 0n;
}

export function formatSol(lamports: string | bigint, maxFractionDigits = 4): string {
  const total = typeof lamports === "bigint" ? lamports : parseLamports(lamports);
  const whole = total / LAMPORTS_PER_SOL;
  const fraction = (total % LAMPORTS_PER_SOL).toString().padStart(SOL_DECIMALS, "0").slice(0, maxFractionDigits);
  const trimmed = fraction.replace(/0+$/, "");
  return trimmed.length > 0 ? `${whole.toString()}.${trimmed}` : whole.toString();
}

export function parseSolToLamports(input: string): bigint | null {
  const trimmed = input.trim();
  if (!SOL_INPUT_PATTERN.test(trimmed)) return null;
  const [whole = "0", fraction = ""] = trimmed.split(".");
  return BigInt(whole) * LAMPORTS_PER_SOL + BigInt(fraction.padEnd(SOL_DECIMALS, "0"));
}

export function poolRemainingPercent(remaining: string, reward: string, claimsCount: number): number {
  const remainingLamports = parseLamports(remaining);
  const funded = remainingLamports + parseLamports(reward) * BigInt(claimsCount);
  if (funded === 0n) return 0;
  return Number((remainingLamports * 100n) / funded);
}

export function claimsAffordable(remaining: string, reward: string): bigint {
  const rewardLamports = parseLamports(reward);
  return rewardLamports === 0n ? 0n : parseLamports(remaining) / rewardLamports;
}
