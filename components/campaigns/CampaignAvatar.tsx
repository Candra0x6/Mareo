import { useId } from "react";
import { avatarGlyph, avatarSpec, type AvatarSpec } from "@/lib/client/avatar";

type Props = {
  seed: string;
  keyword?: string;
  title?: string;
  size?: number;
};

function Pattern({ spec }: { spec: AvatarSpec }) {
  const { pattern, offsetX, offsetY, angle } = spec;
  if (pattern === "rings") {
    return (
      <g fill="none" stroke="white" strokeOpacity="0.2" strokeWidth="2.4">
        {[16, 30, 44, 58, 72].map((radius) => (
          <circle key={radius} cx={offsetX} cy={offsetY} r={radius} />
        ))}
      </g>
    );
  }
  if (pattern === "stripes") {
    return (
      <g stroke="white" strokeOpacity="0.18" strokeWidth="5" transform={`rotate(${angle} 50 50)`}>
        {[-60, -40, -20, 0, 20, 40, 60, 80, 100, 120, 140].map((offset) => (
          <line key={offset} x1={offset} y1="-60" x2={offset} y2="160" />
        ))}
      </g>
    );
  }
  if (pattern === "dots") {
    const dots: { x: number; y: number }[] = [];
    for (let row = 0; row < 7; row += 1) {
      for (let column = 0; column < 7; column += 1) {
        dots.push({ x: 7 + column * 14.5 + (row % 2) * 7, y: 7 + row * 14.5 });
      }
    }
    return (
      <g fill="white" fillOpacity="0.22">
        {dots.map((dot) => (
          <circle key={`${dot.x}-${dot.y}`} cx={dot.x} cy={dot.y} r="2.8" />
        ))}
      </g>
    );
  }
  if (pattern === "waves") {
    return (
      <g fill="none" stroke="white" strokeOpacity="0.2" strokeWidth="3" strokeLinecap="round">
        {[18, 36, 54, 72, 90].map((y) => (
          <path key={y} d={`M-10 ${y}q15 -${10 + (offsetX % 8)} 30 0t30 0t30 0t30 0`} />
        ))}
      </g>
    );
  }
  return (
    <g fill="white" fillOpacity="0.14" transform={`rotate(${angle % 90} 50 50)`}>
      <rect x={offsetX - 30} y={offsetY - 30} width="44" height="44" rx="10" />
      <rect x={offsetX - 6} y={offsetY - 8} width="36" height="36" rx="9" fillOpacity="0.12" />
      <rect x={offsetX + 14} y={offsetY + 12} width="26" height="26" rx="8" fillOpacity="0.1" />
    </g>
  );
}

export function CampaignAvatar({ seed, keyword = "", title = "", size }: Props) {
  const uid = useId().replace(/:/g, "");
  const gradient = `sb-avatar-g-${uid}`;
  const spec = avatarSpec(seed);
  const glyph = avatarGlyph(keyword, title);
  const dimension = size ?? "100%";
  return (
    <svg
      className="sb-avatar"
      width={dimension}
      height={dimension}
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1" gradientTransform={`rotate(${spec.angle % 90} 0.5 0.5)`}>
          <stop stopColor={`hsl(${spec.hueA} 82% 52%)`} />
          <stop offset="1" stopColor={`hsl(${spec.hueB} 78% 34%)`} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${gradient})`} />
      <Pattern spec={spec} />
      <text className="sb-avatar__glyph" x="50" y="50" textAnchor="middle" dominantBaseline="central" fontSize="46">
        {glyph}
      </text>
    </svg>
  );
}
