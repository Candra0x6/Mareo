import { readFileSync } from "node:fs";
import {
  appendTransactionMessageInstruction,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createTransactionMessage,
  generateKeyPairSigner,
  getBase64EncodedWireTransaction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
  getSignatureFromTransaction,
  type Address,
} from "@solana/kit";
import { claimCode } from "@/lib/shared/claim-code";
import { createCampaignInstruction, deriveCampaignPda } from "@/lib/solana/program";

const base = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3917";
const rpcUrl = process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com";
const founderFile = process.env.E2E_FOUNDER_KEYFILE ?? "";
const verifierFile = process.env.E2E_VERIFIER_KEYFILE ?? "";
const rpc = createSolanaRpc(rpcUrl);

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function balance(addr: string): Promise<bigint> {
  for (let i = 0; i < 6; i++) {
    try {
      return (await rpc.getBalance(addr as Address, { commitment: "confirmed" }).send()).value;
    } catch {
      await sleep(1500);
    }
  }
  throw new Error("balance unavailable");
}

async function main(): Promise<void> {
  const founder = await createKeyPairSignerFromBytes(new Uint8Array(JSON.parse(readFileSync(founderFile, "utf8")) as number[]));
  const verifier = await createKeyPairSignerFromBytes(new Uint8Array(JSON.parse(readFileSync(verifierFile, "utf8")) as number[]));
  const campaignId = BigInt(Date.now());
  const pda = await deriveCampaignPda({ creator: founder.address, campaignId });
  console.log("founder", founder.address);
  console.log("verifier", verifier.address);
  console.log("campaign pda", pda);

  const ix = await createCampaignInstruction({
    creator: founder,
    campaignId,
    targetDomain: "hack.dev3pack.xyz",
    rewardLamports: 50_000_000n,
    poolLamports: 500_000_000n,
    minWordCount: 40,
    verifier: verifier.address,
  });
  const { value: blockhash } = await rpc.getLatestBlockhash({ commitment: "confirmed" }).send();
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(founder, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
    (m) => appendTransactionMessageInstruction(ix, m),
  );
  const signed = await signTransactionMessageWithSigners(message);
  const createSig = getSignatureFromTransaction(signed);
  await rpc.sendTransaction(getBase64EncodedWireTransaction(signed), { encoding: "base64", preflightCommitment: "confirmed" }).send();
  for (let i = 0; i < 40; i++) {
    const st = (await rpc.getSignatureStatuses([createSig]).send()).value[0];
    if (st?.err) throw new Error(`create failed ${JSON.stringify(st.err, (_k, v: unknown) => (typeof v === "bigint" ? v.toString() : v))}`);
    if (st?.confirmationStatus === "confirmed" || st?.confirmationStatus === "finalized") break;
    await sleep(1000);
  }
  console.log("create_campaign signature", createSig);

  const reg = await fetch(`${base}/api/campaigns`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pda, signature: createSig, title: "Dev3pack launch notes (e2e)", pitch: "Write about the Dev3pack hackathon.", keyword: "dev3pack" }),
  });
  console.log("register", reg.status);

  const wallet = await generateKeyPairSigner();
  console.log("demo wallet", wallet.address, "claim code", claimCode(wallet.address));
  const url = "https://gist.github.com/solbuzz-demo/dev3pack-launch";
  const before = await balance(wallet.address);

  const call = async (): Promise<unknown> => {
    const t0 = Date.now();
    const res = await fetch(`${base}/api/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaign: pda, url, wallet: wallet.address }),
    });
    const body = (await res.json()) as Record<string, unknown>;
    return { http: res.status, clientMs: Date.now() - t0, body };
  };
  const first = (await call()) as { body: { signature?: string } };
  console.log("claim 1", JSON.stringify(first));
  await sleep(2000);
  const after = await balance(wallet.address);
  console.log("wallet balance before/after (lamports)", before.toString(), after.toString(), "delta", (after - before).toString());
  if (first.body.signature) {
    const st = (await rpc.getSignatureStatuses([first.body.signature as never]).send()).value[0];
    console.log("payout signature status", st?.confirmationStatus ?? "unknown", st?.err ? "ERR" : "ok");
  }
  console.log("claim 2", JSON.stringify(await call()));
  const campaignAfter = await (await fetch(`${base}/api/campaigns/${pda}`)).json();
  console.log("campaign after", JSON.stringify(campaignAfter));
}

main().catch((e: unknown) => {
  console.error("e2e failed:", e instanceof Error ? e.message : String(e));
  const cause = e instanceof Error ? (e.cause as { logs?: string[] } | undefined) : undefined;
  if (cause?.logs) console.error(cause.logs.join("\n"));
  process.exit(1);
});
