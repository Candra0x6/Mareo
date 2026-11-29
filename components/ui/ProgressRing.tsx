import { useId } from "react";
import { BRAND_GRADIENT } from "@/lib/client/brand";

type Props = { percent: number; size?: number; label: string };

const RADIUS = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ProgressRing({ percent, size = 72, label }: Props) {
  const uid = useId().replace(/:/g, "");
  const gradient = `sb-ring-g-${uid}`;
  const clamped = Math.min(100, Math.max(0, percent));
  return (
    <div
      className="sb-ring"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
    >
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={gradient} x1="0" y1="1" x2="1" y2="0">
            <stop stopColor={BRAND_GRADIENT.from} />
            <stop offset="1" stopColor={BRAND_GRADIENT.to} />
          </linearGradient>
        </defs>
        <circle className="sb-ring__track" cx="32" cy="32" r={RADIUS} fill="none" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          stroke={`url(#${gradient})`}
          strokeDasharray={`${(CIRCUMFERENCE * clamped) / 100} ${CIRCUMFERENCE}`}
          transform="rotate(-90 32 32)"
        />
      </svg>
      <span className="sb-ring__value">{clamped}%</span>
    </div>
  );
}
