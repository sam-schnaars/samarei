// Calls OpenAI with the site's own key (OPENAI_API_KEY, set in Vercel; the same key as the drone sim).
// Every caller asks for JSON that matches a schema, so the output can be used without parsing guesswork.
// OPENAI_MODEL overrides the model without a code change.

const URL = "https://api.openai.com/v1/chat/completions";
const MODEL = process.env.OPENAI_MODEL || "gpt-6-luna";

export function hasOpenAIKey(): boolean {
  return !!process.env.OPENAI_API_KEY;
}

export async function jsonCompletion<T>(opts: {
  system: string;
  user: string;
  schemaName: string;
  schema: Record<string, unknown>;
  maxTokens?: number;
}): Promise<T> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw Object.assign(new Error("OPENAI_API_KEY is not set"), { status: 503 });
  const res = await fetch(URL, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      reasoning_effort: "low",
      max_completion_tokens: opts.maxTokens ?? 2000,
      messages: [
        { role: "system", content: opts.system },
        { role: "user", content: opts.user },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: opts.schemaName, strict: true, schema: opts.schema },
      },
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`openai ${res.status}: ${detail.slice(0, 300)}`);
    throw Object.assign(new Error(`openai ${res.status}`), { status: res.status });
  }
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("openai returned no content");
  return JSON.parse(content) as T;
}
