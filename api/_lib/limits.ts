// Daily request limits for the tools that spend Sam's OpenAI key. Counters live in Blob under
// limits/<tool>/<day>/<who>.json, keyed by a hash of the visitor's IP (never the IP itself), plus one
// counter for everyone, which caps the worst-case daily bill. Two requests landing at the same moment
// can both read the same count; that slack is fine for a cost cap.
import { head, put } from "@vercel/blob";
import { createHash } from "node:crypto";

/** Today's date in California, so the day turns over at midnight Pacific. */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
}

export function visitorHash(request: Request): string {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const salt = process.env.LIMIT_SALT ?? process.env.TV_ART_WRITE_TOKEN ?? "samarei";
  return createHash("sha256").update(`${ip}|${salt}`).digest("hex").slice(0, 16);
}

async function readCount(path: string): Promise<number> {
  try {
    const meta = await head(path);
    const res = await fetch(`${meta.url}?v=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return 0;
    const body = (await res.json()) as { n?: number };
    return typeof body.n === "number" ? body.n : 0;
  } catch {
    return 0;
  }
}

async function writeCount(path: string, n: number): Promise<void> {
  await put(path, JSON.stringify({ n }), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

export type LimitResult = { ok: true; left: number } | { ok: false; reason: "you" | "everyone" };

/** Counts one use of `tool` by this visitor, unless they or everyone together are out for today. */
export async function spend(request: Request, tool: string, perVisitor: number, overall: number): Promise<LimitResult> {
  const day = today();
  const mine = `limits/${tool}/${day}/${visitorHash(request)}.json`;
  const all = `limits/${tool}/${day}/_all.json`;
  const [m, a] = await Promise.all([readCount(mine), readCount(all)]);
  if (m >= perVisitor) return { ok: false, reason: "you" };
  if (a >= overall) return { ok: false, reason: "everyone" };
  await Promise.all([writeCount(mine, m + 1), writeCount(all, a + 1)]);
  return { ok: true, left: perVisitor - m - 1 };
}
