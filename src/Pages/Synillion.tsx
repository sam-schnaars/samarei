import React, { useEffect, useMemo, useRef, useState } from 'react';

// Synillion: Krillion, but synonyms. The puzzle comes from /api/synillion; answers arrive as hashes and
// guesses are checked here, so a guess never needs a server round trip. Progress is kept per day in
// localStorage so a refresh doesn't lose your run.

type PuzzleWord = { word: string; clue: string; total: number; answers: { h: string; tier: number }[] };
type Puzzle = { day: string; words: PuzzleWord[] };
type Reveal = { day: string; words: { word: string; synillion: string; answers: { text: string; tier: number }[] }[] };
type Result = { guess: string | null; tier: number; misses: string[] };

const TRIES = 3;
const ZONES: Record<number, { name: string; depth: number; mark: string }> = {
  0: { name: 'stayed dry', depth: 0, mark: '⬜' },
  1: { name: 'surface', depth: 60, mark: '🟨' },
  2: { name: 'shallows', depth: 180, mark: '🟩' },
  3: { name: 'twilight zone', depth: 420, mark: '🟦' },
  4: { name: 'midnight zone', depth: 900, mark: '🟪' },
  5: { name: 'the abyss', depth: 1700, mark: '⬛' },
  6: { name: 'SYNILLION', depth: 3000, mark: '💎' },
};

function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s-]/g, '')
    .replace(/[-\s]+/g, ' ')
    .trim();
}

async function hashAnswer(day: string, index: number, text: string): Promise<string> {
  const data = new TextEncoder().encode(`${day}|${index}|${normalize(text)}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 16);
}

function loadRun(day: string): Result[] {
  try {
    const raw = localStorage.getItem(`synillion:${day}`);
    return raw ? (JSON.parse(raw) as Result[]) : [];
  } catch {
    return [];
  }
}

function saveRun(day: string, run: Result[]) {
  try {
    localStorage.setItem(`synillion:${day}`, JSON.stringify(run));
  } catch {
    /* private mode: the run still works for this visit */
  }
}

export default function Synillion() {
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState<Result[]>([]);
  const [misses, setMisses] = useState<string[]>([]);
  const [guess, setGuess] = useState('');
  const [flash, setFlash] = useState<{ text: string; tier: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/synillion')
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error ?? 'the puzzle didn’t load');
        return body as Puzzle;
      })
      .then((p) => {
        setPuzzle(p);
        setRun(loadRun(p.day));
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'the puzzle didn’t load'));
  }, []);

  const index = run.length;
  const done = !!puzzle && index >= puzzle.words.length;
  const current = puzzle && !done ? puzzle.words[index] : null;
  const depth = useMemo(() => run.reduce((sum, r) => sum + ZONES[r.tier].depth, 0), [run]);

  useEffect(() => {
    if (done && !reveal) {
      fetch('/api/synillion?reveal=1')
        .then((r) => (r.ok ? r.json() : null))
        .then((r) => r && setReveal(r as Reveal))
        .catch(() => {});
    }
  }, [done, reveal]);

  useEffect(() => {
    if (!flash) inputRef.current?.focus();
  }, [index, flash]);

  const finishWord = (result: Result) => {
    if (!puzzle) return;
    const next = [...run, result];
    saveRun(puzzle.day, next);
    setRun(next);
    setMisses([]);
    setGuess('');
    setNote(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!puzzle || !current || flash) return;
    const g = normalize(guess);
    if (!g) return;
    if (g === normalize(current.word)) {
      setNote('that’s the word itself, dig deeper');
      return;
    }
    if (misses.includes(g)) {
      setNote('you tried that one');
      return;
    }
    const forms = g.endsWith('s') && g.length > 3 ? [g, g.slice(0, -1)] : [g];
    let tier = 0;
    for (const f of forms) {
      const h = await hashAnswer(puzzle.day, index, f);
      const hit = current.answers.find((a) => a.h === h);
      if (hit) {
        tier = hit.tier;
        break;
      }
    }
    if (tier) {
      setFlash({ text: g, tier });
      window.setTimeout(() => {
        setFlash(null);
        finishWord({ guess: g, tier, misses });
      }, tier === 6 ? 2600 : 1400);
      return;
    }
    const nextMisses = [...misses, g];
    setGuess('');
    if (nextMisses.length >= TRIES) {
      setNote(null);
      finishWord({ guess: null, tier: 0, misses: nextMisses });
    } else {
      setMisses(nextMisses);
      setNote(`not on the list. ${TRIES - nextMisses.length} ${TRIES - nextMisses.length === 1 ? 'try' : 'tries'} left`);
    }
  };

  const share = async () => {
    if (!puzzle) return;
    const text = `Synillion ${puzzle.day}\n${run.map((r) => ZONES[r.tier].mark).join('')}\n${depth.toLocaleString()} m deep\nsamarei.com/synillion`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  // How far down the run has gone, for the depth gauge (3,000 m per word is the deepest possible).
  const maxDepth = (puzzle?.words.length ?? 7) * 3000;
  const sink = Math.min(1, depth / (maxDepth * 0.45));

  return (
    <div className="h-full overflow-auto bg-white font-serif text-black">
      <div className="max-w-2xl mx-auto px-5 md:px-8 py-8 flex flex-col gap-6">
        <header className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-5xl md:text-6xl tracking-tight">
              syn<span className="creative-gradient">illion</span>
            </h2>
            <p className="mt-2 font-sans text-[15px] text-gray-600">
              Name a synonym for each word. The rarer it is, the deeper you sink. One answer per word is the Synillion.
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="font-sans text-xs uppercase tracking-widest text-gray-400">depth</div>
            <div className="text-3xl tabular-nums">{depth.toLocaleString()} m</div>
          </div>
        </header>

        <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-700"
            style={{ width: `${Math.max(2, sink * 100)}%`, backgroundImage: 'var(--creative-gradient)', backgroundSize: '300% 100%' }}
          />
        </div>

        {error && <p className="font-sans text-red-600">{error}</p>}
        {!puzzle && !error && <p className="font-sans text-gray-500">Fetching today’s words…</p>}

        {puzzle && (
          <div className="flex gap-2 font-sans text-xl" aria-label="Your run so far">
            {puzzle.words.map((_, i) => (
              <span
                key={i}
                className={`w-9 h-9 flex items-center justify-center rounded-md border ${i === index && !done ? 'border-black' : 'border-gray-200'}`}
              >
                {run[i] ? ZONES[run[i].tier].mark : ''}
              </span>
            ))}
          </div>
        )}

        {current && (
          <section className="flex flex-col gap-4">
            <div className="font-sans text-xs uppercase tracking-widest text-gray-400">
              word {index + 1} of {puzzle!.words.length} · {current.total} answers
            </div>
            <div>
              <div className="text-6xl md:text-7xl">{current.word}</div>
              <div className="mt-1 text-xl italic text-gray-500">{current.clue}</div>
            </div>

            {flash ? (
              <div className="py-4">
                <div className={`text-4xl ${flash.tier >= 5 ? 'creative-gradient' : ''}`}>{flash.text}</div>
                <div className="mt-1 font-sans text-sm uppercase tracking-widest text-gray-500">
                  {ZONES[flash.tier].mark} {ZONES[flash.tier].name} · +{ZONES[flash.tier].depth.toLocaleString()} m
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="flex gap-3 font-sans">
                <input
                  ref={inputRef}
                  value={guess}
                  onChange={(e) => {
                    setGuess(e.target.value);
                    setNote(null);
                  }}
                  placeholder="a synonym…"
                  aria-label={`A synonym for ${current.word}`}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={40}
                  className="flex-1 min-w-0 border border-gray-300 rounded-md px-3 py-2 text-lg focus:outline-none focus:border-black"
                />
                <button type="submit" className="grad-btn rounded-md px-6 py-2 text-lg">
                  <span className="grad-text">dive</span>
                </button>
              </form>
            )}
            <div className="font-sans text-sm text-gray-500 min-h-5">
              {note}
              {misses.length > 0 && !note && `missed: ${misses.join(', ')}`}
            </div>
            {!flash && (
              <button
                onClick={() => finishWord({ guess: null, tier: 0, misses })}
                className="self-start font-sans text-sm text-gray-400 underline underline-offset-4 hover:text-black"
              >
                skip this word
              </button>
            )}
          </section>
        )}

        {done && puzzle && (
          <section className="flex flex-col gap-6">
            <div>
              <div className="text-4xl">{depth.toLocaleString()} m deep</div>
              <div className="mt-1 font-sans text-sm text-gray-500">New words at midnight Pacific.</div>
            </div>
            <button onClick={share} className="grad-btn self-start rounded-md px-6 py-2 text-lg font-sans">
              <span className="grad-text">{copied ? 'copied' : 'share your dive'}</span>
            </button>
            <div className="flex flex-col gap-5">
              {puzzle.words.map((w, i) => {
                const r = run[i];
                const rv = reveal?.words[i];
                const deep = rv?.answers.filter((a) => a.tier >= 4 && a.tier < 6).slice(0, 5) ?? [];
                return (
                  <div key={w.word} className="border-t border-gray-200 pt-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-2xl">{w.word}</span>
                      <span className="font-sans text-sm text-gray-500">
                        {r?.guess ? `${r.guess} · ${ZONES[r.tier].name}` : 'no answer'}
                      </span>
                    </div>
                    {rv && (
                      <p className="mt-1 font-sans text-sm text-gray-600">
                        Synillion: <span className="creative-gradient font-medium">{rv.synillion}</span>
                        {deep.length > 0 && <> · also deep: {deep.map((a) => a.text).join(', ')}</>}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
