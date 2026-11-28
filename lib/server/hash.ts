import { createHash } from "node:crypto";

export function normalizeUrl(input: string): string {
  const url = new URL(input.trim());
  url.protocol = url.protocol.toLowerCase();
  url.hostname = url.hostname.toLowerCase();
  url.hash = "";
  if (
    (url.protocol === "http:" && url.port === "80") ||
    (url.protocol === "https:" && url.port === "443")
  ) {
    url.port = "";
  }
  const kept: [string, string][] = [];
  url.searchParams.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower.startsWith("utm_") || lower === "ref") return;
    kept.push([key, value]);
  });
  kept.sort(([a, av], [b, bv]) => (a === b ? av.localeCompare(bv) : a.localeCompare(b)));
  url.search = "";
  for (const [key, value] of kept) url.searchParams.append(key, value);
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    url.pathname = url.pathname.replace(/\/+$/, "");
  }
  return url.toString();
}

export function normalizeText(markdown: string): string {
  return markdown.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

export function sha256Bytes(value: string): Uint8Array {
  return new Uint8Array(createHash("sha256").update(value, "utf8").digest());
}

export function toHex(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("hex");
}

export function fromHex(hex: string): Uint8Array {
  return new Uint8Array(Buffer.from(hex, "hex"));
}

export function urlHash(url: string): Uint8Array {
  return sha256Bytes(normalizeUrl(url));
}

export function contentHash(markdown: string): Uint8Array {
  return sha256Bytes(normalizeText(markdown));
}
