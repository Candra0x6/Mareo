import { readFileSync } from "node:fs";
import path from "node:path";
import { AccountRole, address, generateKeyPairSigner } from "@solana/kit";
import { describe, expect, it } from "vitest";
import {
  CLOSE_CAMPAIGN_DISCRIMINATOR,
  CREATE_CAMPAIGN_DISCRIMINATOR,
  DEFAULT_PROGRAM_ID,
  closeCampaignInstruction,
  createCampaignInstruction,
  decodeCampaign,
  deriveCampaignPda,
} from "@/lib/solana/program";

type IdlArg = { name: string; type: string };
type IdlIx = { name: string; discriminator: number[]; accounts: { name: string; writable?: boolean; signer?: boolean }[]; args: IdlArg[] };
const idl = JSON.parse(readFileSync(path.join(process.cwd(), "idl/solbuzz_escrow.json"), "utf8")) as { address: string; instructions: IdlIx[] };
const ix = (name: string): IdlIx => {
  const found = idl.instructions.find((i) => i.name === name);
  if (!found) throw new Error(name);
  return found;
};

describe("campaign instruction builders match the IDL", () => {
  it("uses the IDL program id and discriminators", () => {
    expect(DEFAULT_PROGRAM_ID).toBe(idl.address);
    expect(Array.from(CREATE_CAMPAIGN_DISCRIMINATOR)).toEqual(ix("create_campaign").discriminator);
    expect(Array.from(CLOSE_CAMPAIGN_DISCRIMINATOR)).toEqual(ix("close_campaign").discriminator);
  });

  it("encodes create_campaign args in IDL order", async () => {
    expect(ix("create_campaign").args.map((a) => a.type)).toEqual(["u64", "string", "u64", "u64", "u16", "pubkey"]);
    const creator = await generateKeyPairSigner();
    const verifier = await generateKeyPairSigner();
    const built = await createCampaignInstruction({
      creator,
      campaignId: 7n,
      targetDomain: "hack.dev3pack.xyz",
      rewardLamports: 50_000_000n,
      poolLamports: 500_000_000n,
      minWordCount: 40,
      verifier: verifier.address,
    });
    const data = built.data as Uint8Array;
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    expect(Array.from(data.subarray(0, 8))).toEqual(ix("create_campaign").discriminator);
    expect(view.getBigUint64(8, true)).toBe(7n);
    expect(view.getUint32(16, true)).toBe(17);
    expect(new TextDecoder().decode(data.subarray(20, 37))).toBe("hack.dev3pack.xyz");
    expect(view.getBigUint64(37, true)).toBe(50_000_000n);
    expect(view.getBigUint64(45, true)).toBe(500_000_000n);
    expect(view.getUint16(53, true)).toBe(40);
    expect(data.length).toBe(55 + 32);
    expect(built.programAddress).toBe(address(idl.address));
    const pda = await deriveCampaignPda({ creator: creator.address, campaignId: 7n });
    expect(built.accounts?.map((a) => [a.address, a.role])).toEqual([
      [creator.address, AccountRole.WRITABLE_SIGNER],
      [pda, AccountRole.WRITABLE],
      [address("11111111111111111111111111111111"), AccountRole.READONLY],
    ]);
    expect(ix("create_campaign").accounts.map((a) => a.name)).toEqual(["creator", "campaign", "system_program"]);
  });

  it("builds close_campaign with only the discriminator", async () => {
    const creator = await generateKeyPairSigner();
    const pda = await deriveCampaignPda({ creator: creator.address, campaignId: 1n });
    const built = closeCampaignInstruction({ creator: creator.address, campaignPda: pda });
    expect(Array.from(built.data as Uint8Array)).toEqual(ix("close_campaign").discriminator);
    expect(built.accounts?.map((a) => [a.address, a.role])).toEqual([
      [creator.address, AccountRole.WRITABLE_SIGNER],
      [pda, AccountRole.WRITABLE],
    ]);
  });

  it("rejects out-of-range arguments", async () => {
    const creator = await generateKeyPairSigner();
    await expect(
      createCampaignInstruction({ creator, campaignId: 1n, targetDomain: "x", rewardLamports: 1n, poolLamports: 1n, minWordCount: 70000, verifier: creator.address }),
    ).rejects.toThrow(RangeError);
    await expect(
      createCampaignInstruction({ creator, campaignId: -1n, targetDomain: "x", rewardLamports: 1n, poolLamports: 1n, minWordCount: 1, verifier: creator.address }),
    ).rejects.toThrow(RangeError);
  });

  it("derives a stable PDA", async () => {
    const a = await deriveCampaignPda({ creator: "Vote111111111111111111111111111111111111111", campaignId: 1n });
    const b = await deriveCampaignPda({ creator: "Vote111111111111111111111111111111111111111", campaignId: 1n, programId: DEFAULT_PROGRAM_ID });
    expect(a).toBe(b);
    expect(decodeCampaign(new Uint8Array(4))).toBeNull();
  });
});
