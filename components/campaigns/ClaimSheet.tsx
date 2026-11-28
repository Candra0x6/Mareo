"use client";

import { isAddress } from "@solana/kit";
import { useWalletConnection } from "@solana/react-hooks";
import { useEffect, useReducer, useRef, useState } from "react";
import { CheckIcon, CloseIcon, CopyIcon } from "@/components/ui/Icons";
import { postVerify } from "@/lib/client/api";
import {
  claimReducer,
  describeFailure,
  DUPLICATE_HINTS,
  REJECT_HINTS,
  REJECT_TITLES,
  VERIFY_STEPS,
  type ClaimState,
  type VerifyStep,
} from "@/lib/client/claim-state";
import { formatDuration } from "@/lib/client/format";
import { formatSol } from "@/lib/client/lamports";
import { claimCode } from "@/lib/shared/claim-code";
import type { CampaignDto, VerifyPaid } from "@/lib/shared/types";

type SheetProps = {
  campaign: CampaignDto | null;
  onClose: () => void;
  onPaid?: () => void;
};

const STEP_LABELS: Record<VerifyStep, string> = {
  scraping: "Reading your post",
  checking: "Checking the rules",
  paying: "Sending your reward",
};

const STEP_DELAYS_MS: Record<VerifyStep, number> = { scraping: 0, checking: 2200, paying: 4200 };

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function ClaimSheet({ campaign, onClose, onPaid }: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (campaign && !dialog.open) dialog.showModal();
    if (!campaign && dialog.open) dialog.close();
  }, [campaign]);

  return (
    <dialog
      ref={dialogRef}
      className="sb-dialog sb-sheet"
      aria-labelledby="claim-sheet-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) dialogRef.current?.close();
      }}
    >
      {campaign ? (
        <ClaimForm key={campaign.pda} campaign={campaign} onDismiss={() => dialogRef.current?.close()} onPaid={onPaid} />
      ) : null}
    </dialog>
  );
}

function StepList({ current }: { current: VerifyStep }) {
  const currentIndex = VERIFY_STEPS.indexOf(current);
  return (
    <ol className="sb-steps" aria-live="polite">
      {VERIFY_STEPS.map((step, index) => {
        const state = index < currentIndex ? "done" : index === currentIndex ? "active" : "pending";
        return (
          <li key={step} className="sb-step" data-state={state}>
            <span className="sb-step__dot">
              {state === "done" ? <CheckIcon size={14} /> : state === "active" ? <span className="sb-spinner" /> : null}
            </span>
            <span>{STEP_LABELS[step]}</span>
          </li>
        );
      })}
    </ol>
  );
}

function PaidResult({ result, onDone }: { result: VerifyPaid; onDone: () => void }) {
  return (
    <>
      <div className="sb-result" data-tone="success" role="status">
        <p className="sb-result__title">Paid {formatSol(result.rewardLamports)} SOL</p>
        <p className="sb-body">The reward is in your wallet. Your post now counts as claimed on this campaign.</p>
        <blockquote className="sb-quote" style={{ margin: 0 }}>
          {result.snippet}
        </blockquote>
        <div className="sb-stat-row">
          <span className="sb-chip sb-chip--plain">{result.wordCount} words</span>
          <span className="sb-chip sb-chip--plain">Verified in {formatDuration(result.elapsedMs)}</span>
        </div>
      </div>
      <a className="sb-button sb-button--block" href={result.explorerUrl} target="_blank" rel="noreferrer">
        View transaction on Solana Explorer
      </a>
      <button type="button" className="sb-button sb-button--ghost sb-button--block" onClick={onDone}>
        Done
      </button>
    </>
  );
}

function ClaimForm({
  campaign,
  onDismiss,
  onPaid,
}: {
  campaign: CampaignDto;
  onDismiss: () => void;
  onPaid?: () => void;
}) {
  const [state, dispatch] = useReducer(claimReducer, { phase: "idle" } satisfies ClaimState);
  const [walletInput, setWalletInput] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const { connected, wallet: session } = useWalletConnection();

  const connectedAddress = connected && session ? session.account.address.toString() : "";
  const walletValue = (walletInput ?? connectedAddress).trim();
  const walletValid = isAddress(walletValue);
  const urlValid = isHttpUrl(url.trim());
  const code = walletValid ? claimCode(walletValue) : null;
  const verifying = state.phase === "verifying";

  useEffect(() => {
    if (state.phase !== "verifying") return;
    const timers = (["checking", "paying"] as const).map((step) =>
      window.setTimeout(() => dispatch({ type: "advance", step }), STEP_DELAYS_MS[step]),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [state.phase]);

  const submit = async () => {
    if (!walletValid || !urlValid || verifying) return;
    dispatch({ type: "submit" });
    const result = await postVerify({ campaign: campaign.pda, url: url.trim(), wallet: walletValue });
    if (!result.ok) {
      dispatch({ type: "failed", message: describeFailure(result) });
      return;
    }
    const outcome = result.data;
    if (outcome.status === "paid") {
      dispatch({ type: "paid", result: outcome });
      onPaid?.();
    } else if (outcome.status === "duplicate") {
      dispatch({ type: "duplicate", reason: outcome.reason });
    } else {
      dispatch({ type: "rejected", reason: outcome.reason, message: outcome.message });
    }
  };

  const copyCode = () => {
    if (!code) return;
    void navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  const showForm = state.phase === "idle" || state.phase === "entering" || state.phase === "error";

  return (
    <div className="sb-sheet__body">
      <div className="sb-sheet__grabber" aria-hidden="true" />
      <div className="sb-sheet__header">
        <div>
          <h2 id="claim-sheet-title" className="sb-result__title">
            {campaign.title}
          </h2>
          <p className="sb-small" style={{ marginTop: 4 }}>
            {formatSol(campaign.rewardLamports)} SOL for each verified post
          </p>
        </div>
        <button type="button" className="sb-icon-button" onClick={onDismiss} aria-label="Close">
          <CloseIcon />
        </button>
      </div>

      {state.phase === "paid" ? <PaidResult result={state.result} onDone={onDismiss} /> : null}

      {state.phase === "duplicate" ? (
        <>
          <div className="sb-result" data-tone="warning" role="status">
            <p className="sb-result__title">Duplicate blocked</p>
            <p className="sb-body">{DUPLICATE_HINTS[state.reason]}</p>
            <p className="sb-small">Each post can earn a reward once. Publish a new post to claim again.</p>
          </div>
          <button type="button" className="sb-button sb-button--ghost sb-button--block" onClick={() => dispatch({ type: "edit" })}>
            Try a different link
          </button>
        </>
      ) : null}

      {state.phase === "rejected" ? (
        <>
          <div className="sb-result" data-tone="danger" role="alert">
            <p className="sb-result__title">{REJECT_TITLES[state.reason]}</p>
            <p className="sb-body">{REJECT_HINTS[state.reason]}</p>
            {state.message ? <p className="sb-small">{state.message}</p> : null}
          </div>
          <button type="button" className="sb-button sb-button--block" onClick={() => dispatch({ type: "edit" })}>
            Edit and try again
          </button>
        </>
      ) : null}

      {verifying ? <StepList current={state.step} /> : null}

      {showForm ? (
        <form
          className="sb-sheet__body"
          style={{ padding: 0 }}
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          noValidate
        >
          <ul className="sb-requirements">
            <li>
              Mention <strong>{campaign.keyword}</strong>
            </li>
            <li>
              Link to <strong>{campaign.targetDomain}</strong>
            </li>
            <li>At least {campaign.minWordCount} words</li>
            <li>Include your claim code</li>
          </ul>

          <div className="sb-field">
            <label className="sb-label" htmlFor="claim-wallet">
              Your wallet address
            </label>
            <input
              id="claim-wallet"
              className="sb-input sb-mono"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="Paste the address that gets paid"
              value={walletInput ?? connectedAddress}
              aria-invalid={walletValue.length > 0 && !walletValid}
              aria-describedby="claim-wallet-hint"
              onChange={(event) => {
                setWalletInput(event.target.value);
                dispatch({ type: "edit" });
              }}
            />
            <p id="claim-wallet-hint" className={walletValue.length > 0 && !walletValid ? "sb-error-text" : "sb-hint"}>
              {walletValue.length > 0 && !walletValid
                ? "That does not look like a Solana address."
                : "No wallet connection needed. Paste an address, or connect to fill it in."}
            </p>
          </div>

          <div className="sb-field">
            <span className="sb-label">Your claim code</span>
            <div className="sb-code-box">
              <span className="sb-code-box__code sb-mono">{code ?? "SB-????????"}</span>
              <button type="button" className="sb-icon-button" onClick={copyCode} disabled={!code} aria-label="Copy claim code">
                {copied ? <CheckIcon /> : <CopyIcon />}
              </button>
            </div>
            <p className="sb-hint">
              Paste this code into your post exactly as shown. Without it the claim is rejected, which stops anyone
              else from claiming your post.
            </p>
          </div>

          <div className="sb-field">
            <label className="sb-label" htmlFor="claim-url">
              Link to your published post
            </label>
            <input
              id="claim-url"
              className="sb-input"
              type="url"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="https://gist.github.com/you/…"
              value={url}
              aria-invalid={url.length > 0 && !urlValid}
              onChange={(event) => {
                setUrl(event.target.value);
                dispatch({ type: "edit" });
              }}
            />
            {url.length > 0 && !urlValid ? <p className="sb-error-text">Enter a full link starting with https://</p> : null}
          </div>

          {state.phase === "error" ? (
            <p className="sb-notice" data-tone="danger" role="alert">
              {state.message}
            </p>
          ) : null}

          <button type="submit" className="sb-button sb-button--block" disabled={!walletValid || !urlValid}>
            Verify & Claim
          </button>
        </form>
      ) : null}
    </div>
  );
}
