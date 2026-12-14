import React, { useEffect, useMemo, useRef, useState } from 'react';

// Synillion: Krillion, but synonyms. Three words at a time; the first set is the day's, and you can keep
// diving through more sets. Listed answers arrive as hashes with their depth, so most guesses are
// checked right here, instantly. A guess that isn't on the list goes to the server, which judges it and
// scores it the same way (surprisal × meaning). Progress is kept per day in localStorage.

type Ans = { h: string; d: number; g?: 1 };
type PWord = { word: string; clue: string; total: number; answers: Ans[] };
type Puzzle = { day: string; note: string; rounds: PWord[][] };
type RevealWord = { word: string; synillion: string; answers: { text: string; depth: number; gem: boolean }[] };
type Result = { guess: string | null; depth: number; gem: boolean; misses: string[] };
type Saved = Record<number, (Result | null)[]>;

const TRIES = 3;

function mark(r: Result | null | undefined): string {
  if (!r) return '·';
  if (!r.guess) return '⬜';
  if (r.gem) return '💎';
  if (r.depth >= 3000) return '⬛';
  if (r.depth >= 800) return '🟪';
  if (r.depth >= 200) return '🟦';
  return '🟩';
}

function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s-]/g, '')
    .replace(/[-\s]+/g, ' ')
    .trim();
}

/** The guess plus its other likely forms, so "pleasured", "strolling" or "glows" still match a listed
 *  "pleased", "stroll" or "glow". */
function variants(g: string): string[] {
  const out = new Set([g]);
  if (g.includes(' ') || g.length < 4) return [...out];
  const stems = new Set([g]);
  for (const suf of ['ing', 'ed', 'd', 'es', 's', 'ly', 'ily', 'er', 'est', 'ness']) {
    if (g.endsWith(suf) && g.length - suf.length >= 3) {
      const base = g.slice(0, -suf.length);
      stems.add(base);
      stems.add(base + 'e');
      if (suf === 'ily') stems.add(base + 'y');
      if (/(.)\1$/.test(base)) stems.add(base.slice(0, -1)); // "stopped" -> "stop"
    }
  }
  for (const st of stems) {
    out.add(st);
    for (const suf of ['ed', 'd', 's', 'ing', 'ly']) out.add(st + suf);
    if (st.endsWith('e')) out.add(st.slice(0, -1) + 'ing');
    if (st.endsWith('ure')) out.add(st.slice(0, -3) + 'ed'); // "pleasured" -> "pleased"
  }
  return [...out];
}

async function hashAnswer(day: string, round: number, slot: number, text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${day}|${round}|${slot}|${normalize(text)}`));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 16);
}

function load(day: string): Saved {
  try {
    return JSON.parse(localStorage.getItem(`synillion2:${day}`) ?? '{}') as Saved;
  } catch {
    return {};
  }
}

function save(day: string, s: Saved) {
  try {
    localStorage.setItem(`synillion2:${day}`, JSON.stringify(s));
  } catch {
    /* private mode: still works for this visit */
  }
}

const m = (n: number) => `${n.toLocaleString()} m`;

export default function Synillion() {
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved>({});
  const [round, setRound] = useState(0);
  const [reveals, setReveals] = useState<Record<number, RevealWord[]>>({});
  const [showNote, setShowNote] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/synillion')
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error ?? 'the puzzle didn’t load');
        return body as Puzzle;
      })
      .then((p) => {
        const s = load(p.day);
        setPuzzle(p);
        setSaved(s);
        // Pick up at the first set that isn't finished.
        const firstOpen = p.rounds.findIndex((_, r) => !(s[r] && s[r].length === 3 && s[r].every(Boolean)));
        setRound(firstOpen < 0 ? p.rounds.length - 1 : firstOpen);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'the puzzle didn’t load'));
  }, []);

  const results = saved[round] ?? [null, null, null];
  const setDone = results.length === 3 && results.every(Boolean);
  const total = useMemo(
    () => Object.values(saved).reduce((sum, rs) => sum + rs.reduce((s, r) => s + (r?.depth ?? 0), 0), 0),
    [saved],
  );
  const setDepth = results.reduce((s, r) => s + (r?.depth ?? 0), 0);

  useEffect(() => {
    if (!setDone || reveals[round]) return;
    fetch(`/api/synillion?reveal=${round}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => r && setReveals((rv) => ({ ...rv, [round]: r.words as RevealWord[] })))
      .catch(() => {});
  }, [setDone, round, reveals]);

  const record = (slot: number, res: Result) => {
    if (!puzzle) return;
    setSaved((s) => {
      const rs = [...(s[round] ?? [null, null, null])];
      rs[slot] = res;
      const next = { ...s, [round]: rs };
      save(puzzle.day, next);
      return next;
    });
  };

  const share = async () => {
    if (!puzzle) return;
    const lines = Object.keys(saved)
      .map(Number)
      .sort((a, b) => a - b)
      .map((r) => (saved[r] ?? []).map(mark).join(''));
    const text = `Synillion ${puzzle.day}\n${lines.join('\n')}\n${m(total)} deep\nsamarei.com/synillion`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="h-full overflow-auto bg-white font-serif text-black">
      <div className="max-w-2xl mx-auto px-5 md:px-8 py-7 flex flex-col gap-5">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-4xl tracking-tight">
              syn<span className="creative-gradient">illion</span>
            </h2>
            <p className="mt-1 font-sans text-[15px] text-gray-600">
              Name a synonym for each word. The rarer it is, the deeper you sink.
            </p>
          </div>
          <button onClick={() => setShowNote((v) => !v)} className="text-right shrink-0 group" aria-expanded={showNote}>
            <div className="font-sans text-xs uppercase tracking-widest text-gray-400 group-hover:text-gray-600">
              depth <span aria-hidden>ⓘ</span>
            </div>
            <div className="text-2xl tabular-nums">{m(total)}</div>
          </button>
        </header>

        {showNote && puzzle && (
          <p className="font-sans text-sm leading-relaxed text-gray-700 border-l-2 pl-3" style={{ borderImage: 'var(--creative-gradient) 1' }}>
            {puzzle.note}
          </p>
        )}

        {error && <p className="font-sans text-red-600">{error}</p>}
        {!puzzle && !error && <p className="font-sans text-gray-500">Fetching today’s words…</p>}

        {puzzle && (
          <>
            <div className="flex items-baseline justify-between font-sans text-xs uppercase tracking-widest text-gray-400">
              <span>{round === 0 ? 'today’s three' : `bonus set ${round}`}</span>
              <span>
                set {round + 1} of {puzzle.rounds.length}
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {puzzle.rounds[round].map((w, slot) => (
                <WordCard
                  key={`${round}-${slot}`}
                  day={puzzle.day}
                  round={round}
                  slot={slot}
                  word={w}
                  result={results[slot] ?? null}
                  onDone={(r) => record(slot, r)}
                />
              ))}
            </div>

            {setDone && (
              <section className="flex flex-col gap-5 border-t border-gray-200 pt-5">
                <div className="flex items-baseline justify-between gap-4">
                  <div className="text-2xl">
                    {m(setDepth)} <span className="text-gray-500 text-lg">this set</span>
                  </div>
                  <div className="font-sans text-xl">{results.map(mark).join('')}</div>
                </div>

                <div className="flex flex-col gap-4">
                  {(reveals[round] ?? []).map((rv, i) => (
                    <div key={rv.word}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-xl">{rv.word}</span>
                        <span className="font-sans text-sm text-gray-500">
                          {results[i]?.guess ? `${results[i]!.guess} · ${m(results[i]!.depth)}` : 'no answer'}
                        </span>
                      </div>
                      <p className="mt-1 font-sans text-sm text-gray-600 leading-relaxed">
                        rarest:{' '}
                        {rv.answers.slice(0, 5).map((a, k) => (
                          <span key={a.text}>
                            {k > 0 && ', '}
                            <span className={a.gem ? 'creative-gradient font-medium' : ''}>
                              {a.text}
                              {a.gem && ' 💎'}
                            </span>{' '}
                            <span className="text-gray-400 tabular-nums">{m(a.depth)}</span>
                          </span>
                        ))}
                      </p>
                    </div>
                  ))}
                  {!reveals[round] && <p className="font-sans text-sm text-gray-400">Finding the rarest answers…</p>}
                </div>

                <div className="flex flex-wrap gap-3 font-sans">
                  {round + 1 < puzzle.rounds.length ? (
                    <button onClick={() => setRound(round + 1)} className="grad-btn rounded-md px-6 py-2 text-base">
                      <span className="grad-text">dive 3 more ↓</span>
                    </button>
                  ) : (
                    <span className="self-center text-sm text-gray-500">That’s every word today. New ones at midnight Pacific.</span>
                  )}
                  <button onClick={share} className="grad-btn rounded-md px-6 py-2 text-base">
                    <span className="grad-text">{copied ? 'copied' : 'share your dive'}</span>
                  </button>
                </div>
              </section>
            )}

            {round > 0 && (
              <button onClick={() => setRound(round - 1)} className="self-start font-sans text-sm text-gray-400 underline underline-offset-4 hover:text-black">
                ← back to set {round}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function WordCard({
  day,
  round,
  slot,
  word,
  result,
  onDone,
}: {
  day: string;
  round: number;
  slot: number;
  word: PWord;
  result: Result | null;
  onDone: (r: Result) => void;
}) {
  const [guess, setGuess] = useState('');
  const [misses, setMisses] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const g = normalize(guess);
    if (!g || busy || result) return;
    if (g === normalize(word.word)) return setNote('that’s the word itself, dig deeper');
    if (misses.includes(g)) return setNote('you tried that one');

    // Listed answers: checked right here, no waiting.
    const forms = variants(g);
    for (const f of forms) {
      const h = await hashAnswer(day, round, slot, f);
      const hit = word.answers.find((a) => a.h === h);
      if (hit) return onDone({ guess: g, depth: hit.d, gem: !!hit.g, misses });
    }

    // Not on the list: ask the judge.
    setBusy(true);
    setNote('not on our list, asking the judge…');
    let ok = false;
    let depth = 0;
    try {
      const res = await fetch('/api/synillion', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ round, slot, guess: g }),
      });
      const body = await res.json().catch(() => ({}));
      ok = !!body.ok;
      depth = body.depth ?? 0;
    } catch {
      /* counts as a miss */
    }
    setBusy(false);
    if (ok) return onDone({ guess: g, depth, gem: false, misses });

    const next = [...misses, g];
    setGuess('');
    if (next.length >= TRIES) {
      setNote(null);
      onDone({ guess: null, depth: 0, gem: false, misses: next });
    } else {
      setMisses(next);
      setNote(`not a synonym here. ${TRIES - next.length} ${TRIES - next.length === 1 ? 'try' : 'tries'} left`);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 px-4 py-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <span className="text-2xl">{word.word}</span>
          <span className="ml-2 italic text-gray-500">{word.clue}</span>
        </div>
        <span className="shrink-0 font-sans text-xs text-gray-400">{word.total} answers</span>
      </div>

      {result ? (
        <div className="mt-2 flex items-baseline justify-between gap-3">
          {result.guess ? (
            <span className={`text-xl ${result.gem || result.depth >= 3000 ? 'creative-gradient' : ''}`}>
              {result.guess}
              {result.gem && ' 💎'}
            </span>
          ) : (
            <span className="font-sans text-sm text-gray-500">no answer{result.misses.length ? ` · tried ${result.misses.join(', ')}` : ''}</span>
          )}
          <span className="font-sans text-sm tabular-nums text-gray-600">
            {mark(result)} {result.gem ? 'SYNILLION · ' : ''}+{m(result.depth)}
          </span>
        </div>
      ) : (
        <>
          <form onSubmit={submit} className="mt-2.5 flex gap-2 font-sans">
            <input
              ref={inputRef}
              value={guess}
              onChange={(e) => {
                setGuess(e.target.value);
                setNote(null);
              }}
              placeholder="a synonym…"
              aria-label={`A synonym for ${word.word}`}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={40}
              className="flex-1 min-w-0 border border-gray-300 rounded-md px-3 py-1.5 text-base focus:outline-none focus:border-black"
            />
            <button type="submit" className="grad-btn rounded-md px-5 py-1.5 text-base" disabled={busy}>
              <span className="grad-text">{busy ? '…' : 'dive'}</span>
            </button>
          </form>
          <div className="mt-1.5 flex items-baseline justify-between font-sans text-xs text-gray-500 min-h-4">
            <span>{note ?? (misses.length ? `missed: ${misses.join(', ')}` : '')}</span>
            <button
              type="button"
              onClick={() => onDone({ guess: null, depth: 0, gem: false, misses })}
              className="text-gray-400 underline underline-offset-4 hover:text-black"
            >
              skip
            </button>
          </div>
        </>
      )}
    </div>
  );
}
