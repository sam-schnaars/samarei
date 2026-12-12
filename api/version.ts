// The TV asks this every few seconds while pictures are on screen: has the art changed? It reads the
// change marker (config/version.json, rewritten on every add or remove) through the Blob API, because the
// public CDN copy can be up to a minute stale, which is what made new pictures slow to appear.
//
//   GET /api/version  ->  { v: number }   (0 before the first change)
import { head } from "@vercel/blob";
import { json } from "./_lib/art.js";

export async function GET(): Promise<Response> {
  try {
    const meta = await head("config/version.json");
    return json({ v: new Date(meta.uploadedAt).getTime() });
  } catch {
    return json({ v: 0 });
  }
}
