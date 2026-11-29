import { BOLT_PATH, BRAND_GRADIENT } from "@/lib/client/brand";

export function EmptyIllustration() {
  return (
    <svg className="sb-empty__art" viewBox="0 0 160 120" width="160" height="120" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sb-empty-g" x1="0" y1="1" x2="1" y2="0">
          <stop stopColor={BRAND_GRADIENT.from} />
          <stop offset="1" stopColor={BRAND_GRADIENT.to} />
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="108" rx="52" ry="7" fill="white" fillOpacity="0.06" />
      <rect x="22" y="30" width="74" height="62" rx="14" fill="white" fillOpacity="0.04" stroke="white" strokeOpacity="0.14" strokeDasharray="4 5" transform="rotate(-8 59 61)" />
      <rect x="64" y="26" width="74" height="62" rx="14" fill="white" fillOpacity="0.04" stroke="white" strokeOpacity="0.14" strokeDasharray="4 5" transform="rotate(7 101 57)" />
      <rect x="42" y="18" width="76" height="72" rx="16" fill="var(--sb-panel)" stroke="white" strokeOpacity="0.2" />
      <rect x="52" y="28" width="56" height="26" rx="9" fill="url(#sb-empty-g)" fillOpacity="0.85" />
      <path d={BOLT_PATH} fill="white" transform="translate(66 29) scale(0.36)" />
      <rect x="52" y="62" width="34" height="6" rx="3" fill="white" fillOpacity="0.28" />
      <rect x="52" y="74" width="22" height="6" rx="3" fill="white" fillOpacity="0.14" />
      <circle cx="104" cy="74" r="9" fill="none" stroke="url(#sb-empty-g)" strokeWidth="4" strokeDasharray="14 60" strokeLinecap="round" />
    </svg>
  );
}
