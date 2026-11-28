import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { createHash } from 'node:crypto'
import {
  AccountRole,
  appendTransactionMessageInstruction,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  generateKeyPairSigner,
  getAddressEncoder,
  getProgramDerivedAddress,
  getSignatureFromTransaction,
  pipe,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from '@solana/kit'

const idl = JSON.parse(readFileSync(new URL('../../idl/solbuzz_escrow.json', import.meta.url), 'utf8'))
const programId = idl.address
const rpcUrl = process.env.SOLANA_RPC_URL ?? 'https://api.devnet.solana.com'
const wsUrl = rpcUrl.replace('https://', 'wss://').replace('http://', 'ws://')
const rpc = createSolanaRpc(rpcUrl)
const subs = createSolanaRpcSubscriptions(wsUrl)
const sendAndConfirm = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions: subs })

const load = async (p) => createKeyPairSignerFromBytes(Uint8Array.from(JSON.parse(readFileSync(p.replace('~', homedir()), 'utf8'))))
const creator = await load('~/.config/solbuzz/deployer.json')
const verifier = await load('~/.config/solbuzz/verifier.json')
const promoter = await generateKeyPairSigner()

const disc = (name) => Uint8Array.from(idl.instructions.find((i) => i.name === name).discriminator)
const addr = getAddressEncoder()
const u64 = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b }
const u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b }
const str = (s) => { const d = Buffer.from(s); const l = Buffer.alloc(4); l.writeUInt32LE(d.length); return Buffer.concat([l, d]) }
const sha = (s) => createHash('sha256').update(s).digest()

const campaignId = BigInt(Date.now())
const [campaign] = await getProgramDerivedAddress({
  programAddress: programId,
  seeds: [Buffer.from('campaign'), addr.encode(creator.address), u64(campaignId)],
})
const urlHash = sha(`https://gist.github.com/smoke/${campaignId}`)
const contentHash = sha(`smoke content ${campaignId}`)
const [receipt] = await getProgramDerivedAddress({
  programAddress: programId,
  seeds: [Buffer.from('claim'), addr.encode(campaign), urlHash],
})
const SYSTEM = '11111111111111111111111111111111'

const run = async (payer, instruction) => {
  const { value: blockhash } = await rpc.getLatestBlockhash({ commitment: 'confirmed' }).send()
  const msg = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(payer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
    (m) => appendTransactionMessageInstruction(instruction, m),
  )
  const signed = await signTransactionMessageWithSigners(msg)
  await sendAndConfirm(signed, { commitment: 'confirmed' })
  return getSignatureFromTransaction(signed)
}

const createIx = {
  programAddress: programId,
  accounts: [
    { address: creator.address, role: AccountRole.WRITABLE_SIGNER, signer: creator },
    { address: campaign, role: AccountRole.WRITABLE },
    { address: SYSTEM, role: AccountRole.READONLY },
  ],
  data: Buffer.concat([
    disc('create_campaign'), u64(campaignId), str('hack.dev3pack.xyz'), u64(50_000_000), u64(200_000_000), u16(40), addr.encode(verifier.address),
  ]),
}
const claimIx = {
  programAddress: programId,
  accounts: [
    { address: verifier.address, role: AccountRole.WRITABLE_SIGNER, signer: verifier },
    { address: campaign, role: AccountRole.WRITABLE },
    { address: promoter.address, role: AccountRole.WRITABLE },
    { address: receipt, role: AccountRole.WRITABLE },
    { address: SYSTEM, role: AccountRole.READONLY },
  ],
  data: Buffer.concat([disc('claim_bounty'), urlHash, contentHash]),
}

console.log('program', programId)
console.log('campaign', campaign)
console.log('promoter', promoter.address)
console.log('create', await run(creator, createIx))
const before = (await rpc.getBalance(promoter.address).send()).value
console.log('claim', await run(verifier, claimIx))
const after = (await rpc.getBalance(promoter.address).send()).value
console.log('promoter balance delta', String(after - before))
try {
  const sig = await run(verifier, claimIx)
  console.log('DUPLICATE UNEXPECTEDLY SUCCEEDED', sig)
  process.exitCode = 1
} catch (e) {
  console.log('duplicate rejected:', String((e?.cause?.context?.logs ?? e?.context?.logs ?? [e.message]).slice(-4).join(" | ")).slice(0, 400))
}
