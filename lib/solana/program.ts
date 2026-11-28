import {
  type Address,
  AccountRole,
  type Instruction,
  type TransactionSigner,
  address,
  addSignersToInstruction,
  getAddressEncoder,
  getProgramDerivedAddress,
} from "@solana/kit";

const SYSTEM_PROGRAM = "11111111111111111111111111111111";

export type CampaignAccount = {
  creator: string;
  verifier: string;
  campaignId: bigint;
  targetDomain: string;
  rewardLamports: bigint;
  remainingLamports: bigint;
  minWordCount: number;
  claimsCount: number;
  isActive: boolean;
  createdAt: bigint;
  bump: number;
};

export const CAMPAIGN_DISCRIMINATOR = new Uint8Array([50, 40, 49, 11, 157, 220, 229, 192]);
export const CLAIM_BOUNTY_DISCRIMINATOR = new Uint8Array([225, 157, 163, 238, 239, 169, 75, 226]);
export const CREATE_CAMPAIGN_DISCRIMINATOR = new Uint8Array([111, 131, 187, 98, 160, 193, 114, 244]);
export const CLOSE_CAMPAIGN_DISCRIMINATOR = new Uint8Array([65, 49, 110, 7, 63, 238, 206, 77]);

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder("utf-8", { fatal: true });

export function u64Le(value: bigint): Uint8Array {
  const out = new Uint8Array(8);
  new DataView(out.buffer).setBigUint64(0, value, true);
  return out;
}

export const DEFAULT_PROGRAM_ID = "Gw9HvRtTmDmTwgNvYFDQ3sxCX843GSYxWuoHmWfUX334";

function resolveProgramId(programId?: string): string {
  return programId ?? process.env.NEXT_PUBLIC_PROGRAM_ID ?? DEFAULT_PROGRAM_ID;
}

type AddressOrSigner = Address | TransactionSigner;

function addressOf(account: AddressOrSigner): Address {
  return typeof account === "string" ? account : account.address;
}

export async function deriveCampaignPda(input: {
  creator: string;
  campaignId: bigint;
  programId?: string;
}): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({
    programAddress: address(resolveProgramId(input.programId)),
    seeds: [textEncoder.encode("campaign"), getAddressEncoder().encode(address(input.creator)), u64Le(input.campaignId)],
  });
  return pda;
}

export async function deriveReceiptPda(programId: string, campaign: string, urlHash: Uint8Array): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({
    programAddress: address(programId),
    seeds: [textEncoder.encode("claim"), getAddressEncoder().encode(address(campaign)), urlHash],
  });
  return pda;
}

function startsWith(data: Uint8Array, prefix: Uint8Array): boolean {
  if (data.length < prefix.length) return false;
  return prefix.every((byte, i) => data[i] === byte);
}

export function decodeCampaign(data: Uint8Array): CampaignAccount | null {
  if (!startsWith(data, CAMPAIGN_DISCRIMINATOR)) return null;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let offset = 8;
  const readKey = (): string => {
    const bytes = data.subarray(offset, offset + 32);
    offset += 32;
    return base58(bytes);
  };
  try {
    const creator = readKey();
    const verifier = readKey();
    const campaignId = view.getBigUint64(offset, true);
    offset += 8;
    const len = view.getUint32(offset, true);
    offset += 4;
    if (len > 64 || offset + len > data.length) return null;
    const targetDomain = textDecoder.decode(data.subarray(offset, offset + len));
    offset += len;
    const rewardLamports = view.getBigUint64(offset, true);
    offset += 8;
    const remainingLamports = view.getBigUint64(offset, true);
    offset += 8;
    const minWordCount = view.getUint16(offset, true);
    offset += 2;
    const claimsCount = view.getUint32(offset, true);
    offset += 4;
    const isActive = view.getUint8(offset) === 1;
    offset += 1;
    const createdAt = view.getBigInt64(offset, true);
    offset += 8;
    const bump = view.getUint8(offset);
    return {
      creator,
      verifier,
      campaignId,
      targetDomain,
      rewardLamports,
      remainingLamports,
      minWordCount,
      claimsCount,
      isActive,
      createdAt,
      bump,
    };
  } catch {
    return null;
  }
}

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function base58(bytes: Uint8Array): string {
  let n = 0n;
  for (const b of bytes) n = n * 256n + BigInt(b);
  let out = "";
  while (n > 0n) {
    out = B58.charAt(Number(n % 58n)) + out;
    n /= 58n;
  }
  for (const b of bytes) {
    if (b !== 0) break;
    out = "1" + out;
  }
  return out;
}

export function encodeClaimBountyData(urlHash: Uint8Array, contentHash: Uint8Array): Uint8Array {
  const data = new Uint8Array(8 + 32 + 32);
  data.set(CLAIM_BOUNTY_DISCRIMINATOR, 0);
  data.set(urlHash, 8);
  data.set(contentHash, 40);
  return data;
}

export function claimBountyInstruction(input: {
  programId: string;
  verifier: TransactionSigner;
  campaign: string;
  promoter: string;
  receipt: string;
  urlHash: Uint8Array;
  contentHash: Uint8Array;
}): Instruction {
  const instruction: Instruction = {
    programAddress: address(input.programId),
    accounts: [
      { address: input.verifier.address, role: AccountRole.WRITABLE_SIGNER },
      { address: address(input.campaign), role: AccountRole.WRITABLE },
      { address: address(input.promoter), role: AccountRole.WRITABLE },
      { address: address(input.receipt), role: AccountRole.WRITABLE },
      { address: address(SYSTEM_PROGRAM), role: AccountRole.READONLY },
    ],
    data: encodeClaimBountyData(input.urlHash, input.contentHash),
  };
  return addSignersToInstruction([input.verifier], instruction);
}

const U64_MAX = 0xffffffffffffffffn;

function assertU64(name: string, value: bigint): void {
  if (value < 0n || value > U64_MAX) throw new RangeError(`${name} must fit in u64`);
}

export function encodeCreateCampaignData(input: {
  campaignId: bigint;
  targetDomain: string;
  rewardLamports: bigint;
  poolLamports: bigint;
  minWordCount: number;
  verifier: string;
}): Uint8Array {
  assertU64("campaignId", input.campaignId);
  assertU64("rewardLamports", input.rewardLamports);
  assertU64("poolLamports", input.poolLamports);
  if (!Number.isInteger(input.minWordCount) || input.minWordCount < 0 || input.minWordCount > 0xffff) {
    throw new RangeError("minWordCount must fit in u16");
  }
  const domain = textEncoder.encode(input.targetDomain);
  if (domain.length > 64) throw new RangeError("targetDomain must be at most 64 bytes");
  const data = new Uint8Array(8 + 8 + 4 + domain.length + 8 + 8 + 2 + 32);
  const view = new DataView(data.buffer);
  let offset = 0;
  data.set(CREATE_CAMPAIGN_DISCRIMINATOR, offset);
  offset += 8;
  view.setBigUint64(offset, input.campaignId, true);
  offset += 8;
  view.setUint32(offset, domain.length, true);
  offset += 4;
  data.set(domain, offset);
  offset += domain.length;
  view.setBigUint64(offset, input.rewardLamports, true);
  offset += 8;
  view.setBigUint64(offset, input.poolLamports, true);
  offset += 8;
  view.setUint16(offset, input.minWordCount, true);
  offset += 2;
  data.set(getAddressEncoder().encode(address(input.verifier)), offset);
  return data;
}

export async function createCampaignInstruction(input: {
  creator: AddressOrSigner;
  campaignId: bigint;
  targetDomain: string;
  rewardLamports: bigint;
  poolLamports: bigint;
  minWordCount: number;
  verifier: string;
  programId?: string;
}): Promise<Instruction> {
  const programId = resolveProgramId(input.programId);
  const creatorAddress = addressOf(input.creator);
  const campaign = await deriveCampaignPda({ creator: creatorAddress, campaignId: input.campaignId, programId });
  const instruction: Instruction = {
    programAddress: address(programId),
    accounts: [
      { address: creatorAddress, role: AccountRole.WRITABLE_SIGNER },
      { address: campaign, role: AccountRole.WRITABLE },
      { address: address(SYSTEM_PROGRAM), role: AccountRole.READONLY },
    ],
    data: encodeCreateCampaignData(input),
  };
  return typeof input.creator === "string" ? instruction : addSignersToInstruction([input.creator], instruction);
}

export function closeCampaignInstruction(input: {
  creator: AddressOrSigner;
  campaignPda: string;
  programId?: string;
}): Instruction {
  const instruction: Instruction = {
    programAddress: address(resolveProgramId(input.programId)),
    accounts: [
      { address: addressOf(input.creator), role: AccountRole.WRITABLE_SIGNER },
      { address: address(input.campaignPda), role: AccountRole.WRITABLE },
    ],
    data: CLOSE_CAMPAIGN_DISCRIMINATOR,
  };
  return typeof input.creator === "string" ? instruction : addSignersToInstruction([input.creator], instruction);
}
