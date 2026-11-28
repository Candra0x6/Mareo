import { MobileWrap } from "@/components/ui/MobileWrap";
import { SectionHeading } from "@/components/ui/SectionHeading";

function LockMock() {
  return (
    <div className="sb-mock">
      <p className="sb-mock__title">New campaign</p>
      <div className="sb-mock__field">Dev3pack launch week</div>
      <div className="sb-mock__field">hack.dev3pack.xyz</div>
      <div className="sb-mock__row">
        <div className="sb-mock__field">0.05 SOL</div>
        <div className="sb-mock__field">1 SOL</div>
      </div>
      <div className="sb-mock__cta">Lock SOL</div>
    </div>
  );
}

function PublishMock() {
  return (
    <div className="sb-mock">
      <p className="sb-mock__title">Claim reward</p>
      <div className="sb-mock__code">SB-7Hk2mQ9x</div>
      <div className="sb-mock__field">https://gist.github.com/…</div>
      <div className="sb-mock__cta">Verify & Claim</div>
    </div>
  );
}

function PaidMock() {
  return (
    <div className="sb-mock">
      <p className="sb-mock__title sb-mock__title--success">Paid 0.05 SOL</p>
      <div className="sb-mock__quote">Launch week notes from the build floor…</div>
      <div className="sb-mock__row">
        <span className="sb-chip sb-chip--plain">212 words</span>
        <span className="sb-chip sb-chip--plain">4.2 s</span>
      </div>
      <div className="sb-mock__cta sb-mock__cta--ghost">View transaction</div>
    </div>
  );
}

const STEPS = [
  {
    title: "Lock SOL",
    body: "Founders set a reward, a keyword and a target link, then fund the pool in one transaction. The campaign goes live the moment it confirms.",
    mock: <LockMock />,
    label: "Campaign form preview",
  },
  {
    title: "Publish",
    body: "Creators write a post that mentions the keyword and the link, add their personal claim code, and paste the page URL into the claim sheet.",
    mock: <PublishMock />,
    label: "Claim sheet preview",
  },
  {
    title: "Get paid",
    body: "We check the page and send the reward from escrow to the wallet that owns the code. Repeat links are blocked, so one post pays once.",
    mock: <PaidMock />,
    label: "Paid result preview",
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" className="sb-section" aria-labelledby="how-title">
      <div className="sb-container">
        <SectionHeading id="how-title" chip="How it works" title="From launch to payout in three steps" />
        <ol className="sb-steps-list">
          {STEPS.map((step, index) => (
            <li key={step.title} className="sb-how-step" data-flip={index % 2 === 1}>
              <div className="sb-how-step__copy">
                <h3 className="sb-display sb-display--s">{step.title}</h3>
                <p className="sb-body">{step.body}</p>
              </div>
              <MobileWrap label={step.label}>{step.mock}</MobileWrap>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
