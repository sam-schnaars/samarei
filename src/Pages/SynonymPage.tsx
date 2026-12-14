import React, { useRef, useState } from 'react';

// /api/synonyms streams its answer on the site's own OpenAI key (with a daily limit per visitor): one item
// per line, "S <synonym>" then "Q <quote> || <author>". Each synonym chip and each quote appears the
// moment its line arrives, instead of waiting for the whole answer.
type Quote = { text: string; author: string };

export default function SynonymPage() {
  const [word, setWord] = useState('');
  const [context, setContext] = useState('');
  const [synonyms, setSynonyms] = useState<string[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const take = (line: string) => {
    const t = line.trim();
    if (t.startsWith('S ')) {
      const s = t.slice(2).trim().replace(/[.,;]+$/, '');
      if (s) setSynonyms((xs) => (xs.includes(s) || xs.length >= 10 ? xs : [...xs, s]));
    } else if (t.startsWith('Q ')) {
      const [text, author = ''] = t.slice(2).split('||');
      if (text.trim()) setQuotes((qs) => (qs.length >= 3 ? qs : [...qs, { text: text.trim(), author: author.trim() }]));
    }
  };

  const lookUp = async (w: string) => {
    const q = w.trim();
    if (!q) return;
    // A new lookup cancels the one still streaming.
    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;
    setError(null);
    setSynonyms([]);
    setQuotes([]);
    setStarted(true);
    setLoading(true);
    try {
      const res = await fetch('/api/synonyms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ word: q, context }),
        signal: abort.signal,
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `synonyms request failed (${res.status})`);
      }
      const l = res.headers.get('x-lookups-left');
      if (l !== null) setLeft(Number(l));
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        lines.forEach(take);
      }
      take(buffer);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setError(err instanceof Error ? err.message : 'something went wrong');
    } finally {
      if (abortRef.current === abort) setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookUp(word);
  };

  return (
    <div className="h-full overflow-auto bg-white px-5 md:px-10 py-8 font-serif text-black">
      <style>{`
        .syn-in { animation: synIn .45s cubic-bezier(.22,1,.36,1) both; }
        @keyframes synIn { from { opacity: 0; transform: translateY(6px) scale(.96); } to { opacity: 1; transform: none; } }
        .syn-ghost { background: linear-gradient(90deg, #f3f4f6, #e9e7fb, #f3f4f6); background-size: 200% 100%; animation: synGhost 1.4s ease-in-out infinite; }
        @keyframes synGhost { from { background-position: 100% 0; } to { background-position: -100% 0; } }
        @media (prefers-reduced-motion: reduce) { .syn-in, .syn-ghost { animation: none; } }
      `}</style>
      <div className="max-w-3xl mx-auto">
        <h2 className="text-4xl md:text-5xl">
          words for <span className="creative-gradient">words</span>
        </h2>
        <p className="mt-2 font-sans text-[15px] text-gray-600">Ten synonyms and three lines about any word. Click a synonym to keep going.</p>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col sm:flex-row gap-3 font-sans">
          <input
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="luminous"
            aria-label="Word"
            maxLength={60}
            className="flex-1 min-w-0 border border-gray-300 rounded-md px-3 py-2 text-base focus:outline-none focus:border-black"
          />
          <input
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="context, optional: a poem about the sea"
            aria-label="Context, optional"
            maxLength={300}
            className="flex-[1.4] min-w-0 border border-gray-300 rounded-md px-3 py-2 text-base focus:outline-none focus:border-black"
          />
          <button type="submit" className="grad-btn px-6 py-2 rounded-md text-base">
            <span className="grad-text">find synonyms</span>
          </button>
        </form>
        {error && <p className="mt-3 font-sans text-sm text-red-600">{error}</p>}

        {started && !error && (
          <div className="mt-8 grid md:grid-cols-2 gap-8">
            <section>
              <h3 className="text-2xl mb-3">synonyms</h3>
              <div className="flex flex-wrap gap-2 font-sans" aria-live="polite">
                {synonyms.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setWord(s);
                      lookUp(s);
                    }}
                    className="syn-in grad-btn rounded-full px-4 py-1.5 text-[15px]"
                  >
                    <span className="grad-text">{s}</span>
                  </button>
                ))}
                {loading &&
                  Array.from({ length: Math.max(0, Math.min(3, 10 - synonyms.length)) }, (_, i) => (
                    <span key={`g${i}`} aria-hidden className="syn-ghost rounded-full h-[34px]" style={{ width: 70 + ((i * 23) % 40) }} />
                  ))}
              </div>
            </section>
            <section>
              <h3 className="text-2xl mb-3">lines</h3>
              <div className="flex flex-col gap-4">
                {quotes.map((q) => (
                  <blockquote key={q.text} className="syn-in text-lg leading-snug">
                    “{q.text.replace(/^["“]|["”]$/g, '')}”
                    {q.author && <span className="block mt-1 font-sans text-sm text-gray-500">{q.author}</span>}
                  </blockquote>
                ))}
                {loading && quotes.length < 3 && (
                  <div aria-hidden className="flex flex-col gap-2">
                    <span className="syn-ghost h-4 w-full rounded" />
                    <span className="syn-ghost h-4 w-2/3 rounded" />
                  </div>
                )}
              </div>
            </section>
            {left !== null && <p className="md:col-span-2 font-sans text-xs text-gray-400">{left} lookups left today</p>}
          </div>
        )}
      </div>
    </div>
  );
}
