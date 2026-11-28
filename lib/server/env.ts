export class ConfigError extends Error {
  readonly missing: string;
  constructor(missing: string) {
    super(`Missing required server configuration: ${missing}`);
    this.name = "ConfigError";
    this.missing = missing;
  }
}

function read(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

function require(name: string): string {
  const value = read(name);
  if (!value) throw new ConfigError(name);
  return value;
}

export const env = {
  cluster: (): string => read("NEXT_PUBLIC_SOLANA_CLUSTER") ?? "devnet",
  rpcUrl: (): string =>
    read("SOLANA_RPC_URL") ?? read("NEXT_PUBLIC_SOLANA_RPC_URL") ?? "https://api.devnet.solana.com",
  programId: (): string => require("NEXT_PUBLIC_PROGRAM_ID"),
  verifierSecretKey: (): string => require("VERIFIER_SECRET_KEY"),
  firecrawlKey: (): string => require("FIRECRAWL_API_KEY"),
  fixtureMode: (): boolean => read("FIRECRAWL_FIXTURE_MODE") === "1",
  supabase: (): { url: string; key: string } | null => {
    const url = read("SUPABASE_URL");
    if (!url) return null;
    return { url: url.replace(/\/$/, ""), key: require("SUPABASE_SERVICE_ROLE_KEY") };
  },
  elevenLabs: (): { key: string; voice: string } => ({
    key: require("ELEVENLABS_API_KEY"),
    voice: require("ELEVENLABS_VOICE_ID"),
  }),
  appUrl: (): string => read("NEXT_PUBLIC_APP_URL") ?? "http://localhost:3000",
};

export function explorerTxUrl(signature: string): string {
  const cluster = env.cluster();
  const suffix = cluster === "mainnet-beta" ? "" : `?cluster=${cluster}`;
  return `https://explorer.solana.com/tx/${signature}${suffix}`;
}
