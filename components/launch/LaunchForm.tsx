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
  LAUNCH_STEPS,
  postsFunded,
  previewCampaign,
  validateLaunch,
  type LaunchErrors,
  type LaunchFieldName,
  type LaunchFields,
  type LaunchValues,
} from "@/lib/client/launch-form";
import type { CampaignDto } from "@/lib/shared/types";
import { createCampaignInstruction, deriveCampaignPda } from "@/lib/solana/program";
import { CampaignCard } from "@/components/campaigns/CampaignCard";
import { BlueLink } from "@/components/ui/BlueButton";
import { CheckIcon, CopyIcon } from "@/components/ui/Icons";
import { AmountField } from "./AmountField";
import { ConnectWalletButton } from "@/components/wallet/ConnectWalletButton";

type LaunchPhase =
  | { phase: "editing" }
  | { phase: "signing" }
  | { phase: "registering"; signature: string }
  | { phase: "done"; pda: string; signature: string; values: LaunchValues }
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

const REWARD_PICKS = ["0.01", "0.05", "0.1"] as const;
const POOL_PICKS = ["0.5", "1", "2"] as const;
const WORD_PICKS = ["20", "40", "100"] as const;
const TITLE_LIMIT = 80;
const PITCH_LIMIT = 400;

function noop() {}

export function LaunchForm() {
  const [fields, setFields] = useState<LaunchFields>(EMPTY_LAUNCH_FIELDS);
  const [errors, setErrors] = useState<LaunchErrors>({});
  const [state, setState] = useState<LaunchPhase>({ phase: "editing" });
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const { connected, wallet, isReady } = useWalletConnection();
  const [pending, setPending] = useState<{ values: LaunchValues; pda: string; signature: string } | null>(null);
  const { send } = useSendTransaction();
  const actions = useWalletActions();

  const busy = state.phase === "signing" || state.phase === "registering";
  const claimCodeExample = wallet ? `SB-${wallet.account.address.toString().slice(0, 8)}` : "SB-7Hk2mQ9x";

  const setField = (name: LaunchFieldName, value: string) => {
    setFields((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const bind = (name: LaunchFieldName) => ({
    id: `launch-${name}`,
    value: fields[name],
    disabled: busy,
    "aria-invalid": errors[name] !== undefined,
    "aria-describedby": errors[name] ? `launch-${name}-error` : `launch-${name}-hint`,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setField(name, event.target.value),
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

  const amountProps = (name: LaunchFieldName, hint: string) => ({
    id: `launch-${name}`,
    value: fields[name],
    disabled: busy,
    invalid: errors[name] !== undefined,
    describedBy: errors[name] ? `launch-${name}-error` : `launch-${name}-hint`,
    message: fieldMessage(name, hint),
    onChange: (value: string) => setField(name, value),
  });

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

  const goNext = () => {
    const current = LAUNCH_STEPS[step];
    if (!current) return;
    const { errors: nextErrors } = validateLaunch(fields);
    const stepErrors: LaunchErrors = {};
    for (const name of current.fields) stepErrors[name] = nextErrors[name];
    setErrors((existing) => ({ ...existing, ...stepErrors }));
    if (Object.values(stepErrors).some((message) => message !== undefined)) return;
    setStep(step + 1);
  };

  const submit = async () => {
    if (!connected || !wallet || busy) return;
    if (pending) {
      setState({ phase: "registering", signature: pending.signature });
      const listed = await register(pending.values, pending.pda, pending.signature);
      if (listed) {
        setPending(null);
        setState({ phase: "done", pda: pending.pda, signature: pending.signature, values: pending.values });
      } else {
        setState({ phase: "error", message: listingFailedMessage(pending.signature) });
      }
      return;
    }
    const { errors: nextErrors, values } = validateLaunch(fields);
    setErrors(nextErrors);
    if (!values) {
      const failing = LAUNCH_STEPS.findIndex((candidate) => candidate.fields.some((name) => nextErrors[name]));
      if (failing >= 0) setStep(failing);
      return;
    }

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
      setState({ phase: "done", pda, signature, values });
    } catch (error) {
      setState({ phase: "error", message: describeSendError(error) });
    }
  };

  if (state.phase === "done") {
    const shareUrl = `${clientConfig.appUrl || window.location.origin}/campaigns/${state.pda}`;
    const finalCampaign: CampaignDto = {
      ...previewCampaign(fields),
      pda: state.pda,
      creator: wallet?.account.address.toString() ?? "",
    };
    const copyLink = () => {
      void navigator.clipboard.writeText(shareUrl).then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      });
    };
    return (
      <div className="sb-launch-layout">
        <div className="sb-launch-layout__main">
          <div className="sb-panel sb-success" role="status">
            <span className="sb-success__badge">
              <CheckIcon size={28} />
            </span>
            <h2 className="sb-display sb-display--s">
              You are <span className="sb-serif">live</span>
            </h2>
            <div className="sb-tiles">
              <div className="sb-tile">
                <span className="sb-tile__value">{formatSol(state.values.rewardLamports)}</span>
                <span className="sb-small">SOL per post</span>
              </div>
              <div className="sb-tile">
                <span className="sb-tile__value">{formatSol(state.values.poolLamports)}</span>
                <span className="sb-small">SOL locked</span>
              </div>
            </div>
            <div className="sb-share">
              <span className="sb-share__link sb-mono">{shareUrl}</span>
              <button type="button" className="sb-icon-button" onClick={copyLink} aria-label="Copy campaign link">
                {copied ? <CheckIcon /> : <CopyIcon />}
              </button>
            </div>
            <div className="sb-hero__actions sb-hero__actions--start">
              <BlueLink href={`/campaigns/${state.pda}`}>Open campaign</BlueLink>
              <BlueLink href="/campaigns" tone="ghost">
                All campaigns
              </BlueLink>
            </div>
          </div>
        </div>
        <div className="sb-launch-layout__preview">
          <CampaignCard campaign={finalCampaign} onClaim={noop} preview />
        </div>
      </div>
    );
  }

  const last = step === LAUNCH_STEPS.length - 1;
  const posts = postsFunded(fields);

  return (
    <div className="sb-launch-layout">
      <div className="sb-launch-layout__preview">
        <span className="sb-chip sb-chip--plain sb-launch-layout__tag">Live preview</span>
        <CampaignCard campaign={previewCampaign(fields)} onClaim={noop} preview />
      </div>
      <div className="sb-launch-layout__main">
        <ol className="sb-stepper" aria-label="Launch progress">
          {[...LAUNCH_STEPS.map((item) => item.label), "Done"].map((label, index) => (
            <li
              key={label}
              className="sb-stepper__item"
              data-state={index < step ? "done" : index === step ? "active" : "todo"}
              aria-current={index === step ? "step" : undefined}
            >
              <button
                type="button"
                className="sb-stepper__button"
                disabled={busy || index >= step}
                onClick={() => setStep(index)}
              >
                <span className="sb-stepper__dot">{index < step ? <CheckIcon size={14} /> : index + 1}</span>
                <span className="sb-stepper__label">{label}</span>
              </button>
            </li>
          ))}
        </ol>

        <form
          className="sb-panel sb-launch"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (last) void submit();
            else goNext();
          }}
        >
          {step === 0 ? (
            <>
              <div className="sb-field">
                <label className="sb-label" htmlFor="launch-title">
                  Title
                </label>
                <input
                  className="sb-input sb-input--big"
                  maxLength={TITLE_LIMIT}
                  placeholder="Dev3pack launch week"
                  {...bind("title")}
                />
                {fieldMessage("title", `${fields.title.length}/${TITLE_LIMIT}`)}
              </div>
              <div className="sb-field">
                <label className="sb-label" htmlFor="launch-pitch">
                  Pitch
                </label>
                <textarea
                  className="sb-input sb-input--big"
                  maxLength={PITCH_LIMIT}
                  placeholder="What did you build, and what did you learn?"
                  {...bind("pitch")}
                />
                {fieldMessage("pitch", `${fields.pitch.length}/${PITCH_LIMIT}`)}
              </div>
              <div className="sb-launch__pair">
                <div className="sb-field">
                  <label className="sb-label" htmlFor="launch-domain">
                    Link to
                  </label>
                  <input
                    className="sb-input sb-input--big"
                    inputMode="url"
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder="hack.dev3pack.xyz"
                    {...bind("domain")}
                  />
                  {fieldMessage("domain", "Posts must link here.")}
                </div>
                <div className="sb-field">
                  <label className="sb-label" htmlFor="launch-keyword">
                    Keyword
                  </label>
                  <input
                    className="sb-input sb-input--big"
                    maxLength={32}
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder="Dev3pack"
                    {...bind("keyword")}
                  />
                  {fieldMessage("keyword", "Posts must mention it.")}
                </div>
              </div>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <AmountField
                {...amountProps("reward", "Paid per verified post.")}
                label="Reward per post"
                unit="SOL"
                inputMode="decimal"
                picks={REWARD_PICKS}
                slider={{ min: 1, max: 50, decimals: 2 }}
              />
              <AmountField
                {...amountProps("pool", "Locked now. Close anytime for the rest.")}
                label="Pool"
                unit="SOL"
                inputMode="decimal"
                picks={POOL_PICKS}
                slider={{ min: 1, max: 100, decimals: 1 }}
              />
              <AmountField
                {...amountProps("minWords", "Shorter posts are rejected.")}
                label="Minimum words"
                unit="words"
                inputMode="numeric"
                picks={WORD_PICKS}
              />
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div className="sb-tiles sb-tiles--three">
                <div className="sb-tile">
                  <span className="sb-tile__value">{fields.reward || "0"}</span>
                  <span className="sb-small">SOL per post</span>
                </div>
                <div className="sb-tile">
                  <span className="sb-tile__value">{fields.pool || "0"}</span>
                  <span className="sb-small">SOL locked</span>
                </div>
                <div className="sb-tile">
                  <span className="sb-tile__value">{posts.toString()}</span>
                  <span className="sb-small">posts funded</span>
                </div>
              </div>
              <aside className="sb-notice" aria-label="Claim code rule">
                Posts need the keyword, your link and a claim code like{" "}
                <span className="sb-mono">{claimCodeExample}</span>.
              </aside>
              {state.phase === "error" ? (
                <p className="sb-notice" data-tone="danger" role="alert">
                  {state.message}
                </p>
              ) : null}
              {state.phase === "registering" ? (
                <p className="sb-hint" aria-live="polite">
                  Pool funded. Listing the campaign now.
                </p>
              ) : null}
            </>
          ) : null}

          <div className="sb-launch__actions">
            {step > 0 ? (
              <button type="button" className="sb-button sb-button--ghost" disabled={busy} onClick={() => setStep(step - 1)}>
                Back
              </button>
            ) : null}
            {last && (!isReady || !connected) ? (
              <ConnectWalletButton variant="primary" />
            ) : (
              <button type="submit" className="sb-button sb-launch__next" disabled={busy}>
                {!last
                  ? "Next"
                  : state.phase === "signing"
                    ? "Waiting for your wallet"
                    : state.phase === "registering"
                      ? "Listing your campaign"
                      : pending
                        ? "Retry listing"
                        : "Fund and launch"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
