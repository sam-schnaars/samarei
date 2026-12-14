// Synillion (/synillion): Krillion, but synonyms. Seven words a day, the same for everyone. For each word
// you name a synonym; rarer synonyms sink you deeper, and one hidden answer per word is the Synillion.
//
// The day's puzzle is written by OpenAI once, on the first visit after midnight Pacific, and saved to
// Blob under synillion/<day>-<random>.json, so the key is spent once a day however many people play.
// Players get each answer only as a short hash, and the game checks guesses in the browser; the
// answer lists come from ?reveal=1, which the page asks for once you've finished.
//
//   GET /api/synillion            ->  { day, words: [{ word, clue, total, answers: [{ h, tier }] }] }
//   GET /api/synillion?reveal=1   ->  { day, words: [{ word, answers: [{ text, tier }] }] }
import { list, put } from "@vercel/blob";
import { createHash } from "node:crypto";
import { json } from "./_lib/http.js";
import { hasOpenAIKey, jsonCompletion } from "./_lib/openai.js";
import { today } from "./_lib/limits.js";

type Answer = { text: string; aliases: string[]; tier: number };
type Word = { word: string; clue: string; answers: Answer[]; synillion: string };
type Puzzle = { day: string; words: Word[] };

const WORDS_PER_DAY = 7;

export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s-]/g, "")
    .replace(/[-\s]+/g, " ")
    .trim();
}

export function hashAnswer(day: string, index: number, text: string): string {
  return createHash("sha256").update(`${day}|${index}|${normalize(text)}`).digest("hex").slice(0, 16);
}

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["words"],
  properties: {
    words: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["word", "clue", "answers", "synillion"],
        properties: {
          word: { type: "string" },
          clue: { type: "string" },
          synillion: { type: "string" },
          answers: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["text", "aliases", "tier"],
              properties: {
                text: { type: "string" },
                aliases: { type: "array", items: { type: "string" } },
                tier: { type: "integer" },
              },
            },
          },
        },
      },
    },
  },
};

async function recentWords(): Promise<string[]> {
  try {
    const { blobs } = await list({ prefix: "synillion/" });
    const latest = blobs.sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt)).slice(0, 10);
    const puzzles = await Promise.all(
      latest.map((b) => fetch(b.url).then((r) => (r.ok ? (r.json() as Promise<Puzzle>) : null)).catch(() => null)),
    );
    return puzzles.flatMap((p) => p?.words.map((w) => w.word) ?? []);
  } catch {
    return [];
  }
}

async function generate(day: string): Promise<Puzzle> {
  const avoid = await recentWords();
  const out = await jsonCompletion<{ words: Word[] }>({
    system: [
      "You write the daily puzzle for Synillion, a word game. Players see a word and name one synonym; rarer valid synonyms score more.",
      `Pick ${WORDS_PER_DAY} everyday English words with big, fun synonym sets. Mix nouns, verbs and adjectives, and make them feel different from each other.`,
      "For each word give a clue of 2 to 6 words that pins down which sense counts (for example 'bright: full of light').",
      "Then list 25 to 40 valid synonyms for that sense: single words or very common two-word phrases, never the word itself or a form of it.",
      "Give every synonym a tier from 1 to 5 for how readily people would think of it: 1 = the first thing most people say, 2 = common, 3 = good, 4 = uncommon, 5 = rare but clearly valid.",
      "Spread the tiers: a few 1s, most in 2 to 4, and several 5s. Add aliases for other spellings or forms a player might type (plural, British spelling, hyphenation).",
      "Finally pick the synillion: one tier-5 synonym from the list that is rare, unmistakably correct, and delightful to land on.",
      "Only include synonyms a good dictionary would accept. No slurs, nothing crude.",
    ].join(" "),
    user: `Puzzle for ${day}.${avoid.length ? ` Don't use any of these recent words: ${avoid.join(", ")}.` : ""}`,
    schemaName: "synillion_puzzle",
    schema,
    maxTokens: 9000,
  });

  const words = out.words.slice(0, WORDS_PER_DAY).map((w) => {
    const base = normalize(w.word);
    const seen = new Set<string>();
    const answers = w.answers
      .map((a) => ({
        text: a.text.trim().toLowerCase(),
        aliases: a.aliases.map((x) => x.trim().toLowerCase()).filter(Boolean),
        tier: Math.min(5, Math.max(1, Math.round(a.tier))),
      }))
      .filter((a) => {
        const n = normalize(a.text);
        if (!n || n === base || seen.has(n)) return false;
        seen.add(n);
        return true;
      });
    const gem = answers.find((a) => normalize(a.text) === normalize(w.synillion)) ?? answers.find((a) => a.tier === 5);
    return { word: w.word.trim().toLowerCase(), clue: w.clue.trim(), answers, synillion: gem?.text ?? "" };
  });
  if (words.length < WORDS_PER_DAY || words.some((w) => w.answers.length < 10)) throw new Error("puzzle came back too thin");
  return { day, words };
}

let cached: Puzzle | null = null;
let pending: Promise<Puzzle> | null = null;

async function stored(day: string): Promise<Puzzle | null> {
  const { blobs } = await list({ prefix: `synillion/${day}-` });
  if (!blobs.length) return null;
  const first = blobs.sort((a, b) => +new Date(a.uploadedAt) - +new Date(b.uploadedAt))[0];
  const res = await fetch(first.url, { cache: "no-store" });
  return res.ok ? ((await res.json()) as Puzzle) : null;
}

async function puzzleFor(day: string): Promise<Puzzle> {
  if (cached?.day === day) return cached;
  if (!pending) {
    pending = (async () => {
      const existing = await stored(day);
      if (existing) return existing;
      const fresh = await generate(day);
      await put(`synillion/${day}.json`, JSON.stringify(fresh), {
        access: "public",
        contentType: "application/json",
        addRandomSuffix: true,
      });
      // If another server wrote one at the same moment, everyone uses the earliest.
      return (await stored(day)) ?? fresh;
    })().finally(() => {
      pending = null;
    });
  }
  cached = await pending;
  return cached;
}

export async function GET(request: Request): Promise<Response> {
  const day = today();
  if (!cached || cached.day !== day) {
    if (!hasOpenAIKey()) {
      const existing = await stored(day).catch(() => null);
      if (!existing) return json({ error: "Synillion isn't set up yet" }, 503);
      cached = existing;
    }
  }
  let puzzle: Puzzle;
  try {
    puzzle = await puzzleFor(day);
  } catch (err) {
    console.error("synillion", err);
    return json({ error: "today's puzzle is still being written, try again in a minute" }, 503);
  }

  if (new URL(request.url).searchParams.get("reveal")) {
    return json({
      day,
      words: puzzle.words.map((w) => ({
        word: w.word,
        synillion: w.synillion,
        answers: w.answers.map((a) => ({ text: a.text, tier: a.text === w.synillion ? 6 : a.tier })),
      })),
    });
  }

  return json({
    day,
    words: puzzle.words.map((w, i) => {
      const answers: { h: string; tier: number }[] = [];
      for (const a of w.answers) {
        const tier = a.text === w.synillion ? 6 : a.tier;
        for (const form of [a.text, ...a.aliases]) answers.push({ h: hashAnswer(day, i, form), tier });
      }
      return { word: w.word, clue: w.clue, total: w.answers.length, answers };
    }),
  });
}
