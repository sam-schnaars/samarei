import React, { useState } from "react";

// samarei.com/flyers: a $100 service that prints 15 posters on recycled stock and puts them up
// around one of four Bay Area places. Orders go out as an email to Sam; payment is settled after.

const PRICE = 100;
const COUNT = 15;
const RECYCLE_PRICE = 0.5;
const RECYCLE_CHOICES = [
  { id: "none", name: "No mark", note: "Just your design" },
  { id: "front", name: "Front", note: "Small, set in the bottom corner" },
  { id: "back", name: "Back", note: "Centered on the reverse, invisible from the street" },
] as const;
type RecycleId = (typeof RECYCLE_CHOICES)[number]["id"];
const money = (n: number) => `$${n % 1 ? n.toFixed(2) : n}`;

const ORDER_EMAIL = "samschnaars@berkeley.edu";
const paidReturn = () => new URLSearchParams(window.location.search).has("paid");

const PAPER = {
  name: "Neenah Environment PC 100",
  spec: "100 lb cover · smooth · 12 × 18 in · 100% recycled",
  url: "https://www.amazon.com/ENVIRONMENT-100-White-Card-Stock/dp/B0034JWSC2",
};

const CITIES = [
  { id: "berkeley", name: "Berkeley", hint: "Sproul Plaza, Telegraph, Northside cafés" },
  { id: "sf", name: "San Francisco", hint: "Valencia St., Hayes Valley, Dolores Park" },
  { id: "stanford", name: "Stanford", hint: "White Plaza, Tresidder, the Row" },
  { id: "san-jose", name: "San José", hint: "SJSU, SoFA District, Japantown" },
] as const;

type CityId = (typeof CITIES)[number]["id"];

const OPTIONS = {
  finish: {
    label: "Finish",
    choices: [
      { id: "uncoated", name: "Uncoated", note: "Soft, matte, takes the ink like a letterpress print" },
      { id: "satin", name: "Satin seal", note: "A thin clear coat so it lasts outdoors in the fog" },
    ],
  },
  ink: {
    label: "Ink",
    choices: [
      { id: "color", name: "Full color", note: "Four-color, calibrated to your file" },
      { id: "mono", name: "Black only", note: "Deep single-ink black, the most editorial" },
    ],
  },
  edge: {
    label: "Edge",
    choices: [
      { id: "bleed", name: "Full bleed", note: "Your art runs to every edge" },
      { id: "margin", name: "Gallery margin", note: "A ¾ in white border, like a framed print" },
    ],
  },
  orientation: {
    label: "Orientation",
    choices: [
      { id: "portrait", name: "Portrait", note: "12 wide × 18 tall" },
      { id: "landscape", name: "Landscape", note: "18 wide × 12 tall" },
    ],
  },
} as const;

type OptionKey = keyof typeof OPTIONS;

const eyebrow = "text-[11px] uppercase tracking-[0.28em] text-gray-500 font-sans";
const field =
  "w-full bg-transparent border-0 border-b border-gray-300 py-2 text-lg focus:outline-none focus:border-black placeholder:text-gray-400";

export default function Flyers() {
  const [city, setCity] = useState<CityId | null>(null);
  const [place, setPlace] = useState("");
  const [opts, setOpts] = useState<Record<OptionKey, string>>({
    finish: "uncoated",
    ink: "color",
    edge: "bleed",
    orientation: "portrait",
  });
  const [recycle, setRecycle] = useState<RecycleId>("none");
  const total = PRICE + (recycle === "none" ? 0 : RECYCLE_PRICE);
  const [design, setDesign] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [website, setWebsite] = useState("");
  const [paid] = useState(paidReturn);

  const cityInfo = CITIES.find((c) => c.id === city);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!city || !cityInfo) return setError("Choose a city. We post in Berkeley, San Francisco, Stanford and San José only.");
    if (!place.trim()) return setError(`Tell us where in ${cityInfo.name} you want them.`);
    if (!design.trim()) return setError("Add a link to your flyer design.");
    if (!email.trim()) return setError("Add your email so we can confirm the order.");
    setError("");
    setSending(true);
    try {
      const res = await fetch("/api/flyers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ city: cityInfo.name, place, ...opts, recycle, design, name, email, website, startedAt }),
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
      {/* Hero */}
      <section className="px-[5vw] pt-24 pb-20 text-center">
        <p className={eyebrow}>Samarei · Flyer Service</p>
        <h1 className="mt-8 text-5xl sm:text-7xl md:text-8xl italic font-normal tracking-tight leading-[0.95]">
          Fifteen posters,
          <br />
          placed by hand.
        </h1>
        <p className="mt-10 mx-auto max-w-xl text-lg text-gray-600 leading-relaxed">
          We print your flyer on 100% recycled cover stock and post it at the place you choose in Berkeley, San
          Francisco, Stanford or San José. One price, ${PRICE}, for {COUNT}.
        </p>
      </section>

      <div className="mx-[5vw] border-t border-black" />

      {paid && (
        <div className="px-[5vw] py-16 text-center border-b border-gray-200" role="status">
          <p className={eyebrow}>Order received</p>
          <p className="mt-4 text-4xl italic">Thank you. Your posters are in the queue.</p>
          <p className="mt-4 text-gray-600">
            We'll email you when they're printed and again when they're up. Questions:{" "}
            <a className="underline" href={`mailto:${ORDER_EMAIL}`}>{ORDER_EMAIL}</a>
          </p>
        </div>
      )}

      <form onSubmit={submit} className="px-[5vw] max-w-5xl mx-auto" noValidate>
        {/* I. Place */}
        <Section numeral="I" title="The place">
          <div role="radiogroup" aria-label="City" className="grid grid-cols-2 md:grid-cols-4 border-l border-t border-gray-200">
            {CITIES.map((c) => {
              const on = city === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setCity(c.id)}
                  className={`text-left p-5 border-r border-b border-gray-200 transition-colors ${
                    on ? "bg-black text-white" : "hover:bg-gray-50"
                  }`}
                >
                  <span className="block text-2xl italic">{c.name}</span>
                  <span className={`block mt-2 text-xs font-sans ${on ? "text-gray-300" : "text-gray-500"}`}>{c.hint}</span>
                </button>
              );
            })}
          </div>
          <label className="block mt-10">
            <span className={eyebrow}>Where exactly</span>
            <input
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              maxLength={120}
              placeholder={cityInfo ? `e.g. ${cityInfo.hint.split(",")[0]}` : "Choose a city first"}
              disabled={!city}
              className={`${field} mt-2 disabled:opacity-40`}
            />
          </label>
        </Section>

        {/* II. Paper */}
        <Section numeral="II" title="The paper">
          <div className="grid md:grid-cols-[1fr_auto] gap-8 items-end">
            <div>
              <p className="text-3xl italic">{PAPER.name}</p>
              <p className="mt-2 text-sm font-sans text-gray-500 tracking-wide">{PAPER.spec}</p>
              <p className="mt-5 max-w-lg text-gray-600 leading-relaxed">
                A heavy, bright white sheet made from post-consumer fiber, chosen because it holds color like
                gallery stock and still feels like paper.
              </p>
            </div>
            <a
              href={PAPER.url}
              target="_blank"
              rel="noreferrer"
              className="self-start md:self-end text-sm font-sans uppercase tracking-[0.2em] border-b border-black pb-1 hover:opacity-60 transition-opacity"
            >
              View on Amazon ↗
            </a>
          </div>
        </Section>

        {/* III. Printing */}
        <Section numeral="III" title="The print">
          <div className="grid md:grid-cols-2 gap-x-16 gap-y-12">
            {(Object.keys(OPTIONS) as OptionKey[]).map((k) => (
              <fieldset key={k}>
                <legend className={eyebrow}>{OPTIONS[k].label}</legend>
                <div className="mt-4 flex flex-col">
                  {OPTIONS[k].choices.map((c) => {
                    const on = opts[k] === c.id;
                    return (
                      <label key={c.id} className="flex gap-4 items-baseline py-3 border-b border-gray-200 cursor-pointer group">
                        <input
                          type="radio"
                          name={k}
                          value={c.id}
                          checked={on}
                          onChange={() => setOpts((o) => ({ ...o, [k]: c.id }))}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`shrink-0 w-2.5 h-2.5 rounded-full border border-black translate-y-[-1px] ${on ? "bg-black" : "group-hover:bg-gray-200"}`}
                        />
                        <span className="flex-1">
                          <span className={`text-xl ${on ? "italic" : ""}`}>{c.name}</span>
                          <span className="block text-sm text-gray-500">{c.note}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <fieldset className="mt-16" data-recycle>
            <legend className={eyebrow}>Recycle me after · +{money(RECYCLE_PRICE)}</legend>
            <div className="mt-4 grid sm:grid-cols-[1fr_200px] gap-10 items-center">
              <div className="flex flex-col">
                {RECYCLE_CHOICES.map((c) => {
                  const on = recycle === c.id;
                  return (
                    <label key={c.id} className="flex gap-4 items-baseline py-3 border-b border-gray-200 cursor-pointer group">
                      <input type="radio" name="recycle" value={c.id} checked={on} onChange={() => setRecycle(c.id)} className="sr-only" />
                      <span
                        aria-hidden="true"
                        className={`shrink-0 w-2.5 h-2.5 rounded-full border border-black translate-y-[-1px] ${on ? "bg-black" : "group-hover:bg-gray-200"}`}
                      />
                      <span className="flex-1">
                        <span className={`text-xl ${on ? "italic" : ""}`}>{c.name}</span>
                        <span className="block text-sm text-gray-500">{c.note}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <RecyclePreview where={recycle} landscape={opts.orientation === "landscape"} />
            </div>
          </fieldset>
        </Section>

        {/* IV. Order */}
        <Section numeral="IV" title="The order">
          <div className="grid md:grid-cols-2 gap-x-16 gap-y-8">
            <label className="block md:col-span-2">
              <span className={eyebrow}>Link to your design</span>
              <input
                type="url"
                inputMode="url"
                value={design}
                onChange={(e) => setDesign(e.target.value)}
                placeholder="Google Drive, Figma or a PDF, https://…"
                className={`${field} mt-2`}
              />
            </label>
            <label className="block">
              <span className={eyebrow}>Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={`${field} mt-2`} />
            </label>
            <label className="block">
              <span className={eyebrow}>Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={120}
                className={`${field} mt-2`}
              />
            </label>
          </div>

          <div className="mt-16 pt-8 border-t border-black flex flex-col sm:flex-row sm:items-end justify-between gap-8">
            <div>
              <p className={eyebrow}>Total</p>
              <p className="mt-2 text-6xl italic">{money(total)}</p>
              <p className="mt-1 text-sm text-gray-500">
                {COUNT} posters{cityInfo ? `, ${cityInfo.name}` : ""}
                {recycle !== "none" ? ", with recycle mark" : ""}
              </p>
            </div>
            <div className="flex flex-col items-start sm:items-end gap-3">
              <button
                type="submit"
                disabled={sending}
                className="bg-black text-white py-4 px-12 rounded-full text-lg hover:opacity-85 transition-opacity disabled:opacity-50"
              >
                {sending ? "One moment…" : `Pay ${money(total)}`}
              </button>
              <p className="text-xs text-gray-500 font-sans">Secure checkout by Whop.</p>
            </div>
          </div>
          {error && <p className="mt-6 text-red-700" role="alert">{error}</p>}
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
        </Section>
      </form>
      <div className="h-24" />
    </div>
  );
}

function Section({ numeral, title, children }: { numeral: string; title: string; children: React.ReactNode }) {
  return (
    <section className="py-16 border-b border-gray-200 last:border-b-0 grid md:grid-cols-[180px_1fr] gap-8">
      <div>
        <p className="text-sm font-sans tracking-[0.3em] text-gray-400">{numeral}</p>
        <h2 className="mt-2 text-3xl italic font-normal">{title}</h2>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** A tiny poster showing where the "recycle me after" mark lands, front or back. */
function RecyclePreview({ where, landscape }: { where: RecycleId; landscape: boolean }) {
  const back = where === "back";
  const mark = (
    <span className="font-sans uppercase tracking-[0.18em] text-[7px] leading-none text-gray-700 whitespace-nowrap">
      {"\u267B\uFE0E"} Recycle me after
    </span>
  );
  return (
    <div className="flex flex-col items-center gap-3" aria-hidden="true">
      <div
        className={`relative border border-gray-300 shadow-sm transition-all duration-300 ${landscape ? "w-[180px] h-[120px]" : "w-[120px] h-[180px]"} ${
          back ? "bg-[#f7f6f2]" : "bg-gray-100"
        }`}
      >
        {!back && (
          <div className="absolute inset-3 flex flex-col justify-center gap-1.5 px-1">
            <div className="h-2.5 w-3/4 bg-gray-800" />
            <div className="h-2.5 w-1/2 bg-gray-800" />
            <div className="mt-2 h-1 w-2/3 bg-gray-400" />
            <div className="h-1 w-1/2 bg-gray-400" />
          </div>
        )}
        {where === "front" && <div className="absolute bottom-2 right-2">{mark}</div>}
        {back && <div className="absolute inset-0 grid place-items-center">{mark}</div>}
      </div>
      <span className="text-xs font-sans text-gray-400 tracking-wide">{back ? "Reverse" : "Front"}</span>
    </div>
  );
}
