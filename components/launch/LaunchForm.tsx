"use client";

import { createWalletTransactionSigner } from "@solana/client";
import { useSendTransaction, useWalletActions, useWalletConnection } from "@solana/react-hooks";
import { useState, type ChangeEvent } from "react";
import { fetchCampaigns, postRegisterCampaign } from "@/lib/client/api";
import { clientConfig } from "@/lib/client/config";
import { formatSol } from "@/lib/client/lamports";
import {
  describeSendError,
  EMPTY_LAUNCH_FIELDS,
  validateLaunch,
  type LaunchErrors,
  type LaunchFieldName,
  type LaunchFields,
  type LaunchValues,
} from "@/lib/client/launch-form";
import { createCampaignInstruction, deriveCampaignPda } from "@/lib/solana/program";
import { BlueLink } from "@/components/ui/BlueButton";
import { ConnectWalletButton } from "@/components/wallet/ConnectWalletButton";

type LaunchPhase =
  | { phase: "editing" }
  | { phase: "signing" }
  | { phase: "registering"; signature: string }
  | { phase: "done"; pda: string; signature: string }
  | { phase: "error"; message: string };

const FEE_BUFFER_LAMPORTS = 10_000_000n;
const REGISTER_ATTEMPTS = 6;
const REGISTER_DELAY_MS = 1500;

function listingFailedMessage(signature: string): string {
  return `Your pool is funded on-chain (transaction ${signature}) but the campaign is not listed yet. Press Retry listing. Your SOL is not charged again.`;
}

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

async function resolveVerifier(): Promise<string | null> {
  if (clientConfig.verifierAddress) return clientConfig.verifierAddress;
  const campaigns = await fetchCampaigns();
  return campaigns.ok ? (campaigns.data[0]?.verifier ?? null) : null;
}

export function LaunchForm() {
  const [fields, setFields] = useState<LaunchFields>(EMPTY_LAUNCH_FIELDS);
  const [errors, setErrors] = useState<LaunchErrors>({});
  const [state, setState] = useState<LaunchPhase>({ phase: "editing" });
  const { connected, wallet, isReady } = useWalletConnection();
  const [pending, setPending] = useState<{ values: LaunchValues; pda: string; signature: string } | null>(null);
  const { send } = useSendTransaction();
  const actions = useWalletActions();

  const busy = state.phase === "signing" || state.phase === "registering";
  const claimCodeExample = wallet ? `SB-${wallet.account.address.toString().slice(0, 8)}` : "SB-7Hk2mQ9x";

  const bind = (name: LaunchFieldName) => ({
    id: `launch-${name}`,
    value: fields[name],
    disabled: busy,
    "aria-invalid": errors[name] !== undefined,
    "aria-describedby": errors[name] ? `launch-${name}-error` : `launch-${name}-hint`,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = event.target.value;
      setFields((current) => ({ ...current, [name]: next }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  const fieldMessage = (name: LaunchFieldName, hint: string) =>
    errors[name] ? (
      <p id={`launch-${name}-error`} className="sb-error-text">
        {errors[name]}
      </p>
    ) : (
      <p id={`launch-${name}-hint`} className="sb-hint">
        {hint}
      </p>
    );

  const register = async (values: LaunchValues, pda: string, signature: string) => {
    for (let attempt = 0; attempt < REGISTER_ATTEMPTS; attempt += 1) {
      const result = await postRegisterCampaign({
        pda,
        signature,
        title: values.title,
        pitch: values.pitch,
        keyword: values.keyword,
      });
      if (result.ok || result.code === "already_registered") return true;
      if (result.code !== "not_on_chain") return false;
      await sleep(REGISTER_DELAY_MS);
    }
    return false;
  };

  const submit = async () => {
    if (!connected || !wallet || busy) return;
    if (pending) {
      setState({ phase: "registering", signature: pending.signature });
      const listed = await register(pending.values, pending.pda, pending.signature);
      if (listed) {
        setPending(null);
        setState({ phase: "done", pda: pending.pda, signature: pending.signature });
      } else {
        setState({ phase: "error", message: listingFailedMessage(pending.signature) });
      }
      return;
    }
    const { errors: nextErrors, values } = validateLaunch(fields);
    setErrors(nextErrors);
    if (!values) return;

    setState({ phase: "signing" });
    try {
      const creator = wallet.account.address.toString();
      const balance = BigInt(await actions.fetchBalance(wallet.account.address));
      const required = values.poolLamports + FEE_BUFFER_LAMPORTS;
      if (balance < required) {
        setState({
          phase: "error",
          message: `You need about ${formatSol(required)} SOL (the pool plus fees and rent) but this wallet holds ${formatSol(balance)} SOL on ${clientConfig.cluster}.`,
        });
        return;
      }

      const verifier = await resolveVerifier();
      if (!verifier) {
        setState({ phase: "error", message: "The campaign verifier is not available right now. Try again shortly." });
        return;
      }

      const { signer } = createWalletTransactionSigner(wallet);
      const campaignId = BigInt(Date.now());
      const instruction = await createCampaignInstruction({
        creator: signer,
        campaignId,
        targetDomain: values.targetDomain,
        rewardLamports: values.rewardLamports,
        poolLamports: values.poolLamports,
        minWordCount: values.minWordCount,
        verifier,
        programId: clientConfig.programId,
      });
      const pda = await deriveCampaignPda({ creator, campaignId, programId: clientConfig.programId });
      const signature = await send({ instructions: [instruction], feePayer: signer });

      setPending({ values, pda, signature });
      setState({ phase: "registering", signature });
      const registered = await register(values, pda, signature);
      if (!registered) {
        setState({ phase: "error", message: listingFailedMessage(signature) });
        return;
      }
      setPending(null);
      setState({ phase: "done", pda, signature });
    } catch (error) {
      setState({ phase: "error", message: describeSendError(error) });
    }
  };

  if (state.phase === "done") {
    return (
      <div className="sb-card sb-card--pad sb-empty" role="status">
        <h2 className="sb-result__title" style={{ color: "var(--sb-success)" }}>
          Campaign created
        </h2>
        <p className="sb-body">The pool is locked in escrow and the campaign is live in the feed.</p>
        <div className="sb-hero__actions">
          <BlueLink href={`/campaigns/${state.pda}`}>Open campaign</BlueLink>
          <BlueLink href="/#campaigns" tone="ghost">
            See it in the feed
          </BlueLink>
        </div>
      </div>
    );
  }

  return (
    <form
      className="sb-launch"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="sb-field">
        <label className="sb-label" htmlFor="launch-title">
          Campaign title
        </label>
        <input className="sb-input" maxLength={80} placeholder="Dev3pack launch week" {...bind("title")} />
        {fieldMessage("title", "Shown on the campaign card.")}
      </div>

      <div className="sb-field">
        <label className="sb-label" htmlFor="launch-pitch">
          Pitch
        </label>
        <textarea
          className="sb-input"
          maxLength={400}
          placeholder="Write about what you built with Dev3pack and what you learned."
          {...bind("pitch")}
        />
        {fieldMessage("pitch", "Tell creators what to write about. Up to 400 characters.")}
      </div>

      <div className="sb-launch__pair">
        <div className="sb-field">
          <label className="sb-label" htmlFor="launch-domain">
            Domain to link
          </label>
          <input
            className="sb-input"
            inputMode="url"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="hack.dev3pack.xyz"
            {...bind("domain")}
          />
          {fieldMessage("domain", "Every post must link to this site.")}
        </div>
        <div className="sb-field">
          <label className="sb-label" htmlFor="launch-keyword">
            Keyword
          </label>
          <input
            className="sb-input"
            maxLength={32}
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Dev3pack"
            {...bind("keyword")}
          />
          {fieldMessage("keyword", "Every post must mention this word.")}
        </div>
      </div>

      <aside className="sb-notice" aria-label="Claim code rule">
        <strong>How creators prove a post is theirs.</strong> Each creator gets a code made of{" "}
        <span className="sb-mono">SB-</span> and the first 8 characters of their wallet address, for example{" "}
        <span className="sb-mono">{claimCodeExample}</span>. A post only pays out when it contains the keyword, a link to
        your domain and that code.
      </aside>

      <div className="sb-launch__pair">
        <div className="sb-field">
          <label className="sb-label" htmlFor="launch-reward">
            Reward per post (SOL)
          </label>
          <input className="sb-input" inputMode="decimal" {...bind("reward")} />
          {fieldMessage("reward", "Paid to each creator after verification.")}
        </div>
        <div className="sb-field">
          <label className="sb-label" htmlFor="launch-pool">
            Pool to lock (SOL)
          </label>
          <input className="sb-input" inputMode="decimal" {...bind("pool")} />
          {fieldMessage("pool", "Locked in escrow now. You can close the campaign to take back what is left.")}
        </div>
      </div>

      <div className="sb-field">
        <label className="sb-label" htmlFor="launch-minWords">
          Minimum words
        </label>
        <input className="sb-input" inputMode="numeric" {...bind("minWords")} />
        {fieldMessage("minWords", "Posts shorter than this are rejected.")}
      </div>

      {state.phase === "error" ? (
        <p className="sb-notice" data-tone="danger" role="alert">
          {state.message}
        </p>
      ) : null}

      {!isReady || !connected ? (
        <div className="sb-launch__gate">
          <p className="sb-body">Connect the wallet that will fund and own this campaign.</p>
          <ConnectWalletButton variant="primary" />
        </div>
      ) : (
        <button type="submit" className="sb-button sb-button--block" disabled={busy}>
          {state.phase === "signing"
            ? "Waiting for your wallet"
            : state.phase === "registering"
              ? "Listing your campaign"
              : pending
                ? "Retry listing"
                : "Create campaign"}
        </button>
      )}
      {state.phase === "registering" ? (
        <p className="sb-hint" aria-live="polite">
          Pool funded. Listing the campaign now.
        </p>
      ) : null}
    </form>
  );
}
