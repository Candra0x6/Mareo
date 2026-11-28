import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import {
  appendTransactionMessageInstruction,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  getSignatureFromTransaction,
  isAddress,
  pipe,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
  address,
} from "@solana/kit";
import { createCampaignInstruction, decodeCampaign, deriveCampaignPda, DEFAULT_PROGRAM_ID } from "../lib/solana/program";

const LAMPORTS_PER_SOL = 1_000_000_000n;
const SEED = {
  title: "Dev3pack Global Hackathon",
  pitch: "Publish a post about the Dev3pack Global Hackathon that mentions Dev3pack, links to hack.dev3pack.xyz and carries your claim code. Get paid 0.05 SOL when it verifies.",
  targetDomain: "hack.dev3pack.xyz",
  keyword: "Dev3pack",
  rewardLamports: 50_000_000n,
  poolLamports: LAMPORTS_PER_SOL,
  minWordCount: 40,
  campaignId: 20261128n,
};

const USAGE = `Usage: tsx scripts/seed-campaign.ts --keypair <path> --verifier <base58> [options]

Required
  --keypair <path>       Founder keypair JSON file (path only, contents never printed)
  --verifier <address>   Verifier public key (or env NEXT_PUBLIC_VERIFIER_ADDRESS)

Options
  --api <url>            App base URL (default http://localhost:3000)
  --rpc <url>            Solana RPC URL (default env SOLANA_RPC_URL or https://api.devnet.solana.com)
  --program <address>    Program id (default env NEXT_PUBLIC_PROGRAM_ID or the deployed devnet id)
  --pool-sol <number>    Pool in SOL (default 1.0)
  --campaign-id <u64>    Campaign id (default ${SEED.campaignId})
  --dry-run              Print the plan, send nothing
  --help`;

function parseArgs(argv: string[]): Map<string, string> {
  const out = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (!arg.startsWith("--")) throw new Error(`Unexpected argument: ${arg}`);
    const key = arg.slice(2);
    if (key === "dry-run" || key === "help") {
      out.set(key, "1");
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`Missing value for --${key}`);
    out.set(key, value);
    i++;
  }
  return out;
}

function solToLamports(text: string): bigint {
  if (!/^\d+(\.\d{1,9})?$/.test(text)) throw new Error("--pool-sol must be a decimal number with at most 9 decimals");
  const [whole = "0", frac = ""] = text.split(".");
  return BigInt(whole) * LAMPORTS_PER_SOL + BigInt(frac.padEnd(9, "0"));
}

function wsUrl(rpcUrl: string): string {
  return rpcUrl.replace(/^https:/, "wss:").replace(/^http:/, "ws:");
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (args.has("help")) {
    console.log(USAGE);
    return;
  }
  const keypairArg = args.get("keypair");
  const verifier = args.get("verifier") ?? process.env.NEXT_PUBLIC_VERIFIER_ADDRESS;
  if (!keypairArg || !verifier) {
    console.error(USAGE);
    process.exitCode = 2;
    return;
  }
  if (!isAddress(verifier)) throw new Error("--verifier is not a base58 address");
  const apiBase = (args.get("api") ?? "http://localhost:3000").replace(/\/$/, "");
  const rpcUrl = args.get("rpc") ?? process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com";
  const programId = args.get("program") ?? process.env.NEXT_PUBLIC_PROGRAM_ID ?? DEFAULT_PROGRAM_ID;
  if (!isAddress(programId)) throw new Error("--program is not a base58 address");
  const poolLamports = args.has("pool-sol") ? solToLamports(args.get("pool-sol") ?? "") : SEED.poolLamports;
  const campaignId = args.has("campaign-id") ? BigInt(args.get("campaign-id") ?? "") : SEED.campaignId;
  const dryRun = args.has("dry-run");

  const keyBytes = Uint8Array.from(JSON.parse(readFileSync(keypairArg.replace(/^~/, homedir()), "utf8")) as number[]);
  const founder = await createKeyPairSignerFromBytes(keyBytes);
  const pda = await deriveCampaignPda({ creator: founder.address, campaignId, programId });

  console.log(`founder   ${founder.address}`);
  console.log(`program   ${programId}`);
  console.log(`campaign  ${pda} (id ${campaignId})`);
  console.log(`pool      ${Number(poolLamports) / 1e9} SOL, reward ${Number(SEED.rewardLamports) / 1e9} SOL`);

  const rpc = createSolanaRpc(rpcUrl);
  const existing = await rpc.getAccountInfo(pda, { encoding: "base64", commitment: "confirmed" }).send();

  if (existing.value) {
    const bytes = Uint8Array.from(Buffer.from(existing.value.data[0], "base64"));
    const decoded = decodeCampaign(bytes);
    if (!decoded) throw new Error("Account at the derived PDA exists but is not a Campaign account");
    console.log(`on-chain  exists, remaining ${decoded.remainingLamports} lamports, claims ${decoded.claimsCount}, active ${decoded.isActive}`);
  } else {
    const balance = (await rpc.getBalance(founder.address, { commitment: "confirmed" }).send()).value;
    console.log(`balance   ${Number(balance) / 1e9} SOL`);
    if (balance < poolLamports + 5_000_000n) {
      throw new Error(`Founder balance is too low for a ${Number(poolLamports) / 1e9} SOL pool plus rent and fees. Lower --pool-sol or fund the founder on devnet.`);
    }
    if (dryRun) {
      console.log("dry-run   would send create_campaign");
    } else {
      const instruction = await createCampaignInstruction({
        creator: founder,
        campaignId,
        targetDomain: SEED.targetDomain,
        rewardLamports: SEED.rewardLamports,
        poolLamports,
        minWordCount: SEED.minWordCount,
        verifier,
        programId,
      });
      const { value: blockhash } = await rpc.getLatestBlockhash({ commitment: "confirmed" }).send();
      const message = pipe(
        createTransactionMessage({ version: 0 }),
        (m) => setTransactionMessageFeePayerSigner(founder, m),
        (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
        (m) => appendTransactionMessageInstruction(instruction, m),
      );
      const signed = await signTransactionMessageWithSigners(message);
      const sendAndConfirm = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions: createSolanaRpcSubscriptions(wsUrl(rpcUrl)) });
      await sendAndConfirm(signed as Parameters<typeof sendAndConfirm>[0], { commitment: "confirmed" });
      const signature = getSignatureFromTransaction(signed);
      console.log(`created   signature ${signature}`);
      console.log(`explorer  https://explorer.solana.com/tx/${signature}?cluster=devnet`);
    }
  }

  if (dryRun) {
    console.log("dry-run   skipping registration");
    return;
  }

  const known = await fetch(`${apiBase}/api/campaigns/${pda}`);
  if (known.status === 200) {
    console.log("register  already registered, nothing to do");
    return;
  }
  if (known.status !== 404) throw new Error(`GET /api/campaigns/${pda} returned ${known.status}`);

  const signatureForBody = await latestSignature(rpc, pda);
  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch(`${apiBase}/api/campaigns`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pda, signature: signatureForBody, title: SEED.title, pitch: SEED.pitch, keyword: SEED.keyword }),
    });
    if (res.status === 201) {
      console.log("register  201 registered");
      return;
    }
    if (res.status === 409) {
      console.log("register  409 already registered, nothing to do");
      return;
    }
    console.log(`register  attempt ${attempt} returned ${res.status}`);
    if (res.status !== 422 && res.status !== 502) throw new Error(`Registration failed with ${res.status}`);
    await sleep(1500);
  }
  throw new Error("Registration did not succeed after retries");
}

async function latestSignature(rpc: ReturnType<typeof createSolanaRpc>, pda: string): Promise<string> {
  const sigs = await rpc.getSignaturesForAddress(address(pda), { limit: 1, commitment: "confirmed" }).send();
  const first = sigs[0];
  if (!first) throw new Error("No transaction signature found for the campaign PDA");
  return first.signature;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
