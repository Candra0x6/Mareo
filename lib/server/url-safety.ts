import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type UrlSafety = { ok: true; url: URL } | { ok: false; message: string };

function ipv4Private(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  const [a = 0, b = 0] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

export function ipIsPrivate(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return ipv4Private(ip);
  if (version === 6) {
    const lower = ip.toLowerCase();
    const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped && mapped[1]) return ipv4Private(mapped[1]);
    return (
      lower === "::" ||
      lower === "::1" ||
      lower.startsWith("fc") ||
      lower.startsWith("fd") ||
      lower.startsWith("fe8") ||
      lower.startsWith("fe9") ||
      lower.startsWith("fea") ||
      lower.startsWith("feb") ||
      lower.startsWith("ff") ||
      lower.startsWith("::ffff:")
    );
  }
  return true;
}

export function checkUrlSyntax(raw: string): UrlSafety {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, message: "The URL is not valid." };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, message: "Only http and https URLs are accepted." };
  }
  if (url.username || url.password) {
    return { ok: false, message: "URLs with embedded credentials are not accepted." };
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    return { ok: false, message: "Local hosts are not accepted." };
  }
  if (isIP(host) && ipIsPrivate(host)) {
    return { ok: false, message: "Private or loopback addresses are not accepted." };
  }
  if (/^0x[0-9a-f]+$/i.test(host) || /^\d+$/.test(host)) {
    return { ok: false, message: "Numeric hosts are not accepted." };
  }
  return { ok: true, url };
}

export async function checkUrlSafety(raw: string): Promise<UrlSafety> {
  const syntax = checkUrlSyntax(raw);
  if (!syntax.ok) return syntax;
  const host = syntax.url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) return syntax;
  try {
    const records = await lookup(host, { all: true });
    if (records.length === 0 || records.some((r) => ipIsPrivate(r.address))) {
      return { ok: false, message: "The host resolves to a private address." };
    }
  } catch {
    return { ok: false, message: "The host could not be resolved." };
  }
  return syntax;
}
