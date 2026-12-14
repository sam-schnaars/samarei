// Synillion's scoring: surprisal × meaning.
//
// Rarity is measured as surprisal, the information-theory way: −log2 of how often a word shows up per
// word of English (Zipf frequencies from the wordfreq project, in api/_lib/zipf.ts as Zipf×100).
// "the" carries about 8 bits; "lambent", which wordfreq barely sees, carries about 26.
// Meaning is cosine similarity between OpenAI embeddings of the answer and of the prompt in its sense
// ("bright: full of light"), so an answer right on target counts fully and a loose one counts less.
// Depth grows exponentially with surprisal, so every extra bit of rarity sinks you noticeably deeper.
import ZIPF from "./zipf.js";

const EMBED_URL = "https://api.openai.com/v1/embeddings";
const EMBED_MODEL = process.env.OPENAI_EMBED_MODEL || "text-embedding-3-small";

/** Zipf frequency (log10 of uses per billion words). Words wordfreq never saw count as very rare. */
export function zipf(word: string): number {
  const parts = word.toLowerCase().split(/[\s-]+/).filter(Boolean);
  if (!parts.length) return 1;
  // A phrase is as rare as its rarest word, minus a little because the pair is itself less common.
  const z = Math.min(...parts.map((p) => (ZIPF[p] ?? 100) / 100));
  return parts.length > 1 ? Math.max(1, z - 0.5) : z;
}

/** Bits of surprisal: −log2 p, where p is the word's share of all English words. */
export function surprisal(word: string): number {
  return (9 - zipf(word)) * Math.log2(10);
}

/** Similarity → weight: below 0.25 it isn't really the same idea; 0.6 and up is fully on target. */
export function closeness(cos: number): number {
  return Math.max(0.35, Math.min(1, (cos - 0.25) / 0.35));
}

/** Meters of depth. ~13 bits (a common synonym) ≈ 300 m; ~23 bits ≈ 9,000 m; the Synillion doubles. */
export function depthOf(word: string, cos: number, gem = false): number {
  const bits = surprisal(word);
  const d = 100 * Math.pow(2, (bits - 10) / 2) * closeness(cos) * (gem ? 2 : 1);
  return Math.max(10, Math.round(d / 10) * 10);
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

export async function embed(texts: string[]): Promise<number[][]> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw Object.assign(new Error("OPENAI_API_KEY is not set"), { status: 503 });
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 512) {
    const res = await fetch(EMBED_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ model: EMBED_MODEL, input: texts.slice(i, i + 512), dimensions: 256 }),
    });
    if (!res.ok) throw Object.assign(new Error(`embeddings ${res.status}`), { status: res.status });
    const data = (await res.json()) as { data: { embedding: number[]; index: number }[] };
    data.data.sort((a, b) => a.index - b.index).forEach((d) => out.push(d.embedding));
  }
  return out;
}

export const SCORING_NOTE =
  "Depth is surprisal × meaning: each answer is worth the bits of information it carries (−log₂ of how often it appears in English), weighted by how close its meaning sits to the prompt in embedding space. Rare and right sinks deepest.";
