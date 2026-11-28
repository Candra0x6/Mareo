import {
  type Base64EncodedWireTransaction,
  address,
  appendTransactionMessageInstruction,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createTransactionMessage,
  getBase64EncodedWireTransaction,
  getSignatureFromTransaction,
  isAddress,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from "@solana/kit";
import { ConfigError, env } from "./env";
import {
  type CampaignAccount,
  claimBountyInstruction,
  decodeCampaign,
  deriveReceiptPda,
} from "../solana/program";

export class ChainUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChainUnavailableError";
  }
}

export type SendClaimInput = {
  campaign: string;
  promoter: string;
  urlHash: Uint8Array;
  contentHash: Uint8Array;
};

export type SendClaimResult =
  | { ok: true; signature: string }
  | { ok: false; reason: "receipt_exists" | "failed"; message: string };

export interface Chain {
  getCampaign(pda: string): Promise<CampaignAccount | null>;
  getCampaigns(pdas: string[]): Promise<Map<string, CampaignAccount>>;
  receiptExists(campaign: string, urlHash: Uint8Array): Promise<boolean>;
  sendClaim(input: SendClaimInput): Promise<SendClaimResult>;
  verifierAddress(): Promise<string>;
}

function parseSecret(raw: string): Uint8Array {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new ConfigError("VERIFIER_SECRET_KEY (must be a JSON byte array)");
  }
  if (!Array.isArray(parsed) || parsed.length !== 64 || !parsed.every((n) => Number.isInteger(n) && n >= 0 && n < 256)) {
    throw new ConfigError("VERIFIER_SECRET_KEY (must be a JSON array of 64 bytes)");
  }
  return Uint8Array.from(parsed as number[]);
}

function decodeBase64(b64: string): Uint8Array {
  return new Uint8Array(Buffer.from(b64, "base64"));
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export function createRpcChain(): Chain {
  const rpc = createSolanaRpc(env.rpcUrl());
  let signerPromise: ReturnType<typeof createKeyPairSignerFromBytes> | null = null;
  const getSigner = (): ReturnType<typeof createKeyPairSignerFromBytes> => {
    if (!signerPromise) signerPromise = createKeyPairSignerFromBytes(parseSecret(env.verifierSecretKey()));
    return signerPromise;
  };

  const fetchAccounts = async (pdas: string[]): Promise<(Uint8Array | null)[]> => {
    if (pdas.length === 0) return [];
    try {
      const out: (Uint8Array | null)[] = [];
      for (let i = 0; i < pdas.length; i += 100) {
        const chunk = pdas.slice(i, i + 100).map((p) => address(p));
        const res = await rpc.getMultipleAccounts(chunk, { encoding: "base64" }).send();
        for (const account of res.value) {
          out.push(account ? decodeBase64(account.data[0]) : null);
        }
      }
      return out;
    } catch (error) {
      throw new ChainUnavailableError(error instanceof Error ? error.message : "rpc error");
    }
  };

  return {
    async getCampaign(pda) {
      if (!isAddress(pda)) return null;
      const [data] = await fetchAccounts([pda]);
      return data ? decodeCampaign(data) : null;
    },
    async getCampaigns(pdas) {
      const valid = pdas.filter((p) => isAddress(p));
      const datas = await fetchAccounts(valid);
      const map = new Map<string, CampaignAccount>();
      valid.forEach((pda, i) => {
        const data = datas[i];
        const decoded = data ? decodeCampaign(data) : null;
        if (decoded) map.set(pda, decoded);
      });
      return map;
    },
    async receiptExists(campaign, urlHash) {
      const receipt = await deriveReceiptPda(env.programId(), campaign, urlHash);
      const [data] = await fetchAccounts([receipt]);
      return data !== null && data !== undefined;
    },
    async verifierAddress() {
      return (await getSigner()).address;
    },
    async sendClaim(input) {
      const programId = env.programId();
      const signer = await getSigner();
      const receipt = await deriveReceiptPda(programId, input.campaign, input.urlHash);
      let signature: string;
      try {
        const { value: blockhash } = await rpc.getLatestBlockhash({ commitment: "confirmed" }).send();
        const message = pipe(
          createTransactionMessage({ version: 0 }),
          (m) => setTransactionMessageFeePayerSigner(signer, m),
          (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
          (m) =>
            appendTransactionMessageInstruction(
              claimBountyInstruction({
                programId,
                verifier: signer,
                campaign: input.campaign,
                promoter: input.promoter,
                receipt,
                urlHash: input.urlHash,
                contentHash: input.contentHash,
              }),
              m,
            ),
        );
        const signed = await signTransactionMessageWithSigners(message);
        signature = getSignatureFromTransaction(signed);
        const wire: Base64EncodedWireTransaction = getBase64EncodedWireTransaction(signed);
        await rpc.sendTransaction(wire, { encoding: "base64", skipPreflight: false, preflightCommitment: "confirmed" }).send();
      } catch (error) {
        const text = error instanceof Error ? `${error.message} ${String((error as { cause?: unknown }).cause ?? "")}` : "send failed";
        if (await this.receiptExists(input.campaign, input.urlHash).catch(() => false)) {
          return { ok: false, reason: "receipt_exists", message: "Receipt already exists." };
        }
        if (/already in use|custom program error: 0x0/i.test(text)) {
          return { ok: false, reason: "receipt_exists", message: "Receipt already exists." };
        }
        return { ok: false, reason: "failed", message: text.slice(0, 300) };
      }
      const deadline = Date.now() + 45_000;
      while (Date.now() < deadline) {
        const statuses = await rpc.getSignatureStatuses([signature as Parameters<typeof rpc.getSignatureStatuses>[0][number]]).send();
        const status = statuses.value[0];
        if (status) {
          if (status.err) return { ok: false, reason: "failed", message: "Transaction failed on chain." };
          if (status.confirmationStatus === "confirmed" || status.confirmationStatus === "finalized") {
            return { ok: true, signature };
          }
        }
        await sleep(400);
      }
      return { ok: false, reason: "failed", message: "Confirmation timed out." };
    },
  };
}

let shared: Chain | null = null;
export function getChain(): Chain {
  if (!shared) shared = createRpcChain();
  return shared;
}
