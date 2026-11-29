export type AvatarPattern = "rings" | "stripes" | "dots" | "waves" | "blocks";

export type AvatarSpec = {
  hueA: number;
  hueB: number;
  angle: number;
  pattern: AvatarPattern;
  offsetX: number;
  offsetY: number;
};

const PATTERNS: AvatarPattern[] = ["rings", "stripes", "dots", "waves", "blocks"];

function hash(seed: string): number {
  let value = 0x811c9dc5;
  for (let index = 0; index < seed.length; index += 1) {
    value ^= seed.charCodeAt(index);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

function next(state: number): number {
  let value = (state + 0x6d2b79f5) >>> 0;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return (value ^ (value >>> 14)) >>> 0;
}

export function avatarSpec(seed: string): AvatarSpec {
  const a = next(hash(seed));
  const b = next(a);
  const c = next(b);
  const d = next(c);
  const e = next(d);
  const hueA = 190 + (a % 150);
  return {
    hueA,
    hueB: (hueA + 45 + (b % 60)) % 360,
    angle: c % 360,
    pattern: PATTERNS[d % PATTERNS.length] ?? "rings",
    offsetX: 20 + (e % 60),
    offsetY: 20 + (next(e) % 60),
  };
}

export function avatarGlyph(...sources: string[]): string {
  for (const source of sources) {
    const match = source.match(/[\p{L}\p{N}]/u);
    if (match) return match[0].toUpperCase();
  }
  return "S";
}
