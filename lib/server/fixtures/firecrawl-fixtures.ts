export type FixtureEntry = { url: string; markdown: string };

const BODY = [
  "Notes from the Dev3pack Global Hackathon kickoff.",
  "",
  "I spent the weekend reading through the tracks and the tooling. Dev3pack brought together builders working on payments, mobile wallets and creator tools, and the one idea that stuck with me is how small a payout can be while still feeling instant.",
  "",
  "A bounty that lands in a wallet within seconds changes how a creator thinks about publishing. Instead of waiting for an invoice, the post itself becomes the proof of work. The team behind the entry I followed built the flow on Solana devnet and linked the campaign page at https://hack.dev3pack.xyz for anyone who wants to look at the rules.",
  "",
  "What I liked most: the verification is boring on purpose. A server reads the published page, checks for the keyword, the link and a short claim code, then asks the escrow program to pay out. No dashboards to refresh and no manual review queue for the person who wrote the post.",
  "",
  "Claim code: {{CLAIM_CODE}}",
].join("\n");

export const FIRECRAWL_FIXTURES: FixtureEntry[] = [
  { url: "https://gist.github.com/solbuzz-demo/dev3pack-launch", markdown: BODY },
  { url: "https://telegra.ph/Dev3pack-Hackathon-Notes-11-28", markdown: BODY },
];
