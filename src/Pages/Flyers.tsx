import React, { useEffect, useState } from "react";
import poleWebp from "../assets/flyer-pole.webp";
import poleJpg from "../assets/flyer-pole.jpg";

// samarei.com/flyers: a $100 service that prints 15 posters on recycled stock and puts them up in one of
// four Bay Area places. One short form, then Whop checkout. Agents can order the same way through
// POST /api/flyers (described at /llms.txt and GET /api/flyers).

const PRICE = 100;
const COUNT = 15;
const RECYCLE_PRICE = 0.5;
const money = (n: number) => `$${n % 1 ? n.toFixed(2) : n}`;
const ORDER_EMAIL = "samschnaars@berkeley.edu";

const PAPER = {
  name: "Neenah Environment PC 100",
  spec: "100 lb cover · 12 × 18 in · 100% recycled",
  url: "https://www.amazon.com/ENVIRONMENT-100-White-Card-Stock/dp/B0034JWSC2",
};

const CITIES = [
  { name: "Berkeley", hint: "Sproul Plaza" },
  { name: "San Francisco", hint: "Valencia St." },
  { name: "Stanford", hint: "White Plaza" },
  { name: "San José", hint: "SoFA District" },
] as const;
type City = (typeof CITIES)[number]["name"];

const OPTIONS = {
  finish: [["uncoated", "Uncoated"], ["satin", "Satin seal"]],
  ink: [["color", "Full color"], ["mono", "Black only"]],
  edge: [["bleed", "Full bleed"], ["margin", "White border"]],
  orientation: [["portrait", "Portrait"], ["landscape", "Landscape"]],
  recycle: [["none", "No mark"], ["front", "Front"], ["back", "Back"]],
} as const;
type OptionKey = keyof typeof OPTIONS;
const LABELS: Record<OptionKey, string> = {
  finish: "Finish",
  ink: "Ink",
  edge: "Edge",
  orientation: "Orientation",
  recycle: `“Recycle me after” mark · +${money(RECYCLE_PRICE)}`,
};

/** What the print dropdown starts on, shown as "Recommended settings". */
const RECOMMENDED: Record<OptionKey, string> = {
  finish: "uncoated",
  ink: "color",
  edge: "bleed",
  orientation: "portrait",
  recycle: "none",
};

const eyebrow = "text-[11px] uppercase tracking-[0.28em] text-gray-500 font-sans";
const field =
  "w-full bg-transparent border-0 border-b border-gray-300 py-2.5 text-lg focus:outline-none focus:border-black placeholder:text-gray-400";

const AGENT_EXAMPLE = `curl -X POST https://www.samarei.com/api/flyers \\
  -H "content-type: application/json" \\
  -d '{"city":"Berkeley","place":"Sproul Plaza",
       "design":"https://…/flyer.pdf","email":"you@…"}'

→ { "id": "…", "price": 100, "checkoutUrl": "https://whop.com/checkout/…" }`;

export default function Flyers() {
  const [city, setCity] = useState<City | null>(null);
  const [place, setPlace] = useState("");
  const [design, setDesign] = useState("");
  const [email, setEmail] = useState("");
  const [opts, setOpts] = useState<Record<OptionKey, string>>(RECOMMENDED);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [website, setWebsite] = useState("");
  const [paid] = useState(() => new URLSearchParams(window.location.search).has("paid"));

  useEffect(() => {
    document.title = "Flyers — samarei.com";
  }, []);

  const total = PRICE + (opts.recycle === "none" ? 0 : RECYCLE_PRICE);
  const isRecommended = (Object.keys(RECOMMENDED) as OptionKey[]).every((k) => opts[k] === RECOMMENDED[k]);
  const summary = [OPTIONS.finish, OPTIONS.ink, OPTIONS.edge, OPTIONS.orientation]
    .map((list, i) => list.find(([id]) => id === opts[(["finish", "ink", "edge", "orientation"] as const)[i]])?.[1])
    .join(", ");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!city) return setError("Choose a city.");
    if (!place.trim()) return setError(`Where in ${city}?`);
    if (!design.trim()) return setError("Add a link to your design.");
    if (!email.trim()) return setError("Add your email.");
    setError("");
    setSending(true);
    try {
      const res = await fetch("/api/flyers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ city, place, design, email, ...opts, website, startedAt }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.checkoutUrl) throw new Error(body.error || "Something went wrong. Try again.");
      window.location.href = body.checkoutUrl;
    } catch (err) {
      setError((err as Error).message);
      setSending(false);
    }
  };

  return (
    <div className="font-serif text-black bg-white">
      <section className="px-[5vw] pt-10 md:pt-16 pb-20 grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-16 max-w-7xl mx-auto">
        {/* Photo */}
        <figure className="m-0 self-start lg:sticky lg:top-8">
          <picture>
            <source srcSet={poleWebp} type="image/webp" />
            <img
            src={poleJpg}
            alt="A white flyer with a QR code wrapped onto a street pole as people walk past"
            width={1024}
            height={768}
            fetchPriority="high"
            className="w-full aspect-[4/3] lg:aspect-[4/5] object-cover object-[30%_50%]"
            />
          </picture>
          <figcaption className="mt-3 text-xs font-sans text-gray-400 tracking-wide">One sheet, one pole, everyone who walks past.</figcaption>
          <aside className="relative mt-8 pl-5 max-w-md">
            <span aria-hidden="true" className="absolute left-0 inset-y-0 w-[2px] rounded-full"
              style={{ backgroundImage: "linear-gradient(180deg, #6fb98a, #36a3a0, #9b8cf2)" }}
            />
            <p className="text-lg italic leading-relaxed">
              A note: I won't hang poorly designed flyers, especially poorly generated AI ones. If yours isn't there
              yet, I'll connect you with local artists and designers who can make it.
            </p>
            <p className="mt-3 text-2xl italic">
              <span className="grad-text">— Sam</span>
            </p>
            <a
              href={`mailto:${ORDER_EMAIL}?subject=${encodeURIComponent("Flyer design: introduce me to a designer")}`}
              className="mt-3 inline-block text-xs font-sans uppercase tracking-[0.2em] border-b border-black pb-0.5 hover:opacity-60"
            >
              Meet a designer
            </a>
          </aside>
        </figure>

        {/* Order */}
        <div className="flex flex-col">
          <p className={eyebrow}>Samarei · Flyer Service</p>
          <h1 className="mt-5 text-5xl sm:text-6xl xl:text-7xl italic font-normal tracking-tight leading-[0.95]">
            Fifteen posters, placed by hand.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-gray-600 leading-relaxed">
            We print your flyer on 100% recycled cover stock and post it at the place you choose in Berkeley, San
            Francisco, Stanford or San José. One price, {money(PRICE)}, for {COUNT}.
          </p>

          {paid ? (
            <div className="mt-10 pt-8 border-t border-black" role="status">
              <p className={eyebrow}>Order received</p>
              <p className="mt-3 text-3xl italic">Thank you. Your posters are in the queue.</p>
              <p className="mt-3 text-gray-600">
                We'll email you when they're printed and again when they're up. Questions:{" "}
                <a className="underline" href={`mailto:${ORDER_EMAIL}`}>
                  {ORDER_EMAIL}
                </a>
              </p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-10 pt-8 border-t border-black flex flex-col gap-7" aria-label="Order flyers">
              <fieldset>
                <legend className={eyebrow}>City</legend>
                <div role="radiogroup" aria-label="City" className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CITIES.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      role="radio"
                      aria-checked={city === c.name}
                      onClick={() => setCity(c.name)}
                      className={`py-2.5 px-3 rounded-full border text-base transition-colors ${
                        city === c.name ? "bg-black text-white border-black" : "border-gray-300 hover:border-black"
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="block">
                <span className={eyebrow}>Where exactly</span>
                <input
                  name="place"
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                  maxLength={120}
                  placeholder={`e.g. ${CITIES.find((c) => c.name === city)?.hint ?? "Sproul Plaza"}`}
                  className={field}
                />
              </label>

              <label className="block">
                <span className={eyebrow}>Link to your design</span>
                <input
                  name="design"
                  type="url"
                  inputMode="url"
                  value={design}
                  onChange={(e) => setDesign(e.target.value)}
                  placeholder="Google Drive, Figma or a PDF"
                  className={field}
                />
              </label>

              <label className="block">
                <span className={eyebrow}>Email</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={120}
                  className={field}
                />
              </label>

              <div>
              <span className={eyebrow}>Print settings</span>
              <details className="group mt-3 border border-gray-300 rounded-2xl open:border-black transition-colors">
                <summary className="cursor-pointer list-none flex justify-between items-center gap-4 px-5 py-3.5 [&::-webkit-details-marker]:hidden">
                  <span className="text-lg">
                    {isRecommended ? (
                      "Recommended settings"
                    ) : (
                      <span className="text-base">
                        {summary}
                        {opts.recycle !== "none" ? `, recycle mark on ${opts.recycle}` : ""}
                      </span>
                    )}
                  </span>
                  <svg aria-hidden="true" viewBox="0 0 12 8" className="w-3 shrink-0 transition-transform group-open:rotate-180">
                    <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                </summary>
                <div className="px-5 pb-5 pt-2 border-t border-gray-200 flex flex-col gap-5">
                  <p className="mt-2 text-sm text-gray-500">
                    {isRecommended
                      ? "Uncoated paper, full color, full bleed, portrait. Our pick for most flyers."
                      : "You've changed the recommended settings."}
                    {!isRecommended && (
                      <button type="button" onClick={() => setOpts(RECOMMENDED)} className="ml-2 underline text-black">
                        Reset
                      </button>
                    )}
                  </p>
                  {(Object.keys(OPTIONS) as OptionKey[]).map((k) => (
                    <div key={k} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-sm text-gray-600">{LABELS[k]}</span>
                      <div role="radiogroup" aria-label={LABELS[k]} className="flex gap-1.5">
                        {OPTIONS[k].map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            role="radio"
                            aria-checked={opts[k] === id}
                            onClick={() => setOpts((o) => ({ ...o, [k]: id }))}
                            className={`py-1.5 px-3.5 rounded-full border text-sm font-sans ${
                              opts[k] === id ? "bg-black text-white border-black" : "border-gray-300 hover:border-black"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <p className="text-sm text-gray-500">
                    Printed on{" "}
                    <a href={PAPER.url} target="_blank" rel="noreferrer" className="underline">
                      {PAPER.name}
                    </a>
                    , {PAPER.spec}.
                  </p>
                </div>
              </details>
              </div>

              {/* Honeypot: hidden from people, irresistible to bots. */}
              <input
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
              />

              {error && (
                <p className="text-red-700 -mb-2" role="alert">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={sending}
                className="w-full bg-black text-white py-4 rounded-full text-lg hover:opacity-85 transition-opacity disabled:opacity-50"
              >
                {sending ? "One moment…" : `Pay ${money(total)}`}
              </button>
              <p className="-mt-4 text-center text-xs text-gray-500 font-sans">
                {COUNT} posters · secure checkout by Whop
              </p>
            </form>
          )}
        </div>
      </section>

      {/* For agents: the same order, in one request. */}
      <section id="agents" className="px-[5vw] py-20 border-t border-gray-200 max-w-7xl mx-auto grid lg:grid-cols-[1fr_1.4fr] gap-10">
        <div>
          <p className={eyebrow}>For AI agents</p>
          <h2 className="mt-4 text-4xl italic font-normal">Order in one request.</h2>
          <p className="mt-4 text-gray-600 leading-relaxed max-w-md">
            Send the city, spot, design link and email. You get back a checkout link for your person to pay. Full
            details at{" "}
            <a className="underline" href="/llms.txt">
              /llms.txt
            </a>{" "}
            and{" "}
            <a className="underline" href="/api/flyers">
              /api/flyers
            </a>
            .
          </p>
        </div>
        <pre className="m-0 p-6 bg-gray-50 border border-gray-200 text-[13px] leading-relaxed font-mono overflow-x-auto whitespace-pre">
          {AGENT_EXAMPLE}
        </pre>
      </section>
    </div>
  );
}
