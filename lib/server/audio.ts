import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "./env";

const dir = (): string => path.join(process.cwd(), ".data", "audio");
const fileFor = (pda: string): string => path.join(dir(), `${pda}.mp3`);

export async function readCachedAudio(pda: string): Promise<Buffer | null> {
  try {
    return await readFile(fileFor(pda));
  } catch {
    return null;
  }
}

export async function generateAudio(pda: string, text: string): Promise<Buffer | null> {
  const { key, voice } = env.elevenLabs();
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) return null;
  const audio = Buffer.from(await res.arrayBuffer());
  await mkdir(dir(), { recursive: true });
  await writeFile(fileFor(pda), audio);
  return audio;
}
