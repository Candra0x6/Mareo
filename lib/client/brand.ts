export const BRAND_GRADIENT = { from: "rgb(66, 170, 255)", to: "rgb(197, 114, 238)" } as const;

export const MARK_VIEWBOX = 64;
export const MARK_RADIUS = 18;
export const BOLT_PATH = "M37 6L13 36.4h14.4L24 58l27-32.4H35.8z";
export const BOLT_STROKE = 3;

export function markSvg({ maskable = false }: { maskable?: boolean } = {}): string {
  const inset = maskable ? 0 : MARK_RADIUS;
  const boltTransform = maskable ? ' transform="translate(9.6 9.6) scale(0.7)"' : "";
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MARK_VIEWBOX} ${MARK_VIEWBOX}">`,
    "<defs>",
    `<linearGradient id="g" x1="6" y1="60" x2="58" y2="4" gradientUnits="userSpaceOnUse"><stop stop-color="${BRAND_GRADIENT.from}"/><stop offset="1" stop-color="${BRAND_GRADIENT.to}"/></linearGradient>`,
    `<radialGradient id="h" cx="0.25" cy="0.15" r="0.9"><stop stop-color="white" stop-opacity="0.32"/><stop offset="0.6" stop-color="white" stop-opacity="0"/></radialGradient>`,
    "</defs>",
    `<rect width="${MARK_VIEWBOX}" height="${MARK_VIEWBOX}" rx="${inset}" fill="url(#g)"/>`,
    `<rect width="${MARK_VIEWBOX}" height="${MARK_VIEWBOX}" rx="${inset}" fill="url(#h)"/>`,
    `<path d="${BOLT_PATH}" fill="white" stroke="white" stroke-width="${BOLT_STROKE}" stroke-linejoin="round"${boltTransform}/>`,
    "</svg>",
  ].join("");
}
