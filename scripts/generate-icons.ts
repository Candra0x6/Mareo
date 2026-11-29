import { createRequire } from "node:module";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { markSvg } from "../lib/client/brand";

type Sharp = (input: Buffer, options?: { density?: number }) => { resize: (size: number) => { png: () => { toBuffer: () => Promise<Buffer> } } };

const nextRequire = createRequire(createRequire(import.meta.url).resolve("next/package.json"));
const sharp = nextRequire("sharp") as Sharp;

const targets = [
  { file: "icon-192.png", size: 192, maskable: false },
  { file: "icon-512.png", size: 512, maskable: false },
  { file: "icon.png", size: 512, maskable: false },
  { file: "icon-maskable-512.png", size: 512, maskable: true },
] as const;

async function main() {
  for (const target of targets) {
    const svg = Buffer.from(markSvg({ maskable: target.maskable }));
    const png = await sharp(svg, { density: 384 }).resize(target.size).png().toBuffer();
    await writeFile(fileURLToPath(new URL(`../public/${target.file}`, import.meta.url)), png);
    console.log(`wrote public/${target.file}`);
  }
}

void main();
