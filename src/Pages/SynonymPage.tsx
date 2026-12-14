import React, { useState } from 'react';

// The OpenAI call runs in /api/synonyms on the site's own key, with a daily limit per visitor.
type Quote = { text: string; author: string };
type SynonymsResponse = { synonyms: string[]; quotes: Quote[]; left: number };

async function fetchSynonyms(word: string, context: string): Promise<SynonymsResponse> {
  const res = await fetch('/api/synonyms', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ word, context }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `synonyms request failed (${res.status})`);
  return body as SynonymsResponse;
}

export default function SynonymPage() {
  const [word, setWord] = useState('');
  const [context, setContext] = useState('');
  const [result, setResult] = useState<SynonymsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const lookUp = async (w: string) => {
    if (!w.trim() || loading) return;
    setError(null);
    setLoading(true);
    try {
      setResult(await fetchSynonyms(w.trim(), context));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookUp(word);
  };

  return (
    <div className="h-full overflow-auto bg-white px-5 md:px-10 py-8 font-serif text-black">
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
            <span className="grad-text">{loading ? 'thinking…' : 'find synonyms'}</span>
          </button>
        </form>
        {error && <p className="mt-3 font-sans text-sm text-red-600">{error}</p>}

        {result && (
          <div className="mt-8 grid md:grid-cols-2 gap-8">
            <section>
              <h3 className="text-2xl mb-3">synonyms</h3>
              <div className="flex flex-wrap gap-2 font-sans">
                {result.synonyms.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setWord(s);
                      lookUp(s);
                    }}
                    className="grad-btn rounded-full px-4 py-1.5 text-[15px]"
                  >
                    <span className="grad-text">{s}</span>
                  </button>
                ))}
              </div>
            </section>
            <section>
              <h3 className="text-2xl mb-3">lines</h3>
              <div className="flex flex-col gap-4">
                {result.quotes.map((q) => (
                  <blockquote key={q.text} className="text-lg leading-snug">
                    “{q.text.replace(/^["“]|["”]$/g, '')}”
                    <span className="block mt-1 font-sans text-sm text-gray-500">{q.author}</span>
                  </blockquote>
                ))}
              </div>
            </section>
            <p className="md:col-span-2 font-sans text-xs text-gray-400">{result.left} lookups left today</p>
          </div>
        )}
      </div>
    </div>
  );
}
