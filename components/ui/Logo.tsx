import { useId } from "react";
import { BOLT_PATH, BOLT_STROKE, BRAND_GRADIENT, MARK_RADIUS, MARK_VIEWBOX } from "@/lib/client/brand";

type MarkProps = { size?: number; title?: string };

export function LogoMark({ size = 32, title }: MarkProps) {
  const uid = useId().replace(/:/g, "");
  const gradient = `sb-logo-g-${uid}`;
  const highlight = `sb-logo-h-${uid}`;
  return (
    <svg
      className="sb-logo__mark"
      width={size}
      height={size}
      viewBox={`0 0 ${MARK_VIEWBOX} ${MARK_VIEWBOX}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <linearGradient id={gradient} x1="6" y1="60" x2="58" y2="4" gradientUnits="userSpaceOnUse">
          <stop stopColor={BRAND_GRADIENT.from} />
          <stop offset="1" stopColor={BRAND_GRADIENT.to} />
        </linearGradient>
        <radialGradient id={highlight} cx="0.25" cy="0.15" r="0.9">
          <stop stopColor="white" stopOpacity="0.32" />
          <stop offset="0.6" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={MARK_VIEWBOX} height={MARK_VIEWBOX} rx={MARK_RADIUS} fill={`url(#${gradient})`} />
      <rect width={MARK_VIEWBOX} height={MARK_VIEWBOX} rx={MARK_RADIUS} fill={`url(#${highlight})`} />
      <path d={BOLT_PATH} fill="white" stroke="white" strokeWidth={BOLT_STROKE} strokeLinejoin="round" />
    </svg>
  );
}

type LogoProps = { variant?: "mark" | "full"; size?: number };

export function Logo({ variant = "full", size = 32 }: LogoProps) {
  if (variant === "mark") return <LogoMark size={size} />;
  return (
    <span className="sb-logo" style={{ fontSize: `${size * 0.78}px` }}>
      <LogoMark size={size} />
      <span className="sb-logo__word">
        Sol<span className="sb-serif">Buzz</span>
      </span>
    </span>
  );
}
