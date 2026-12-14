import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";

// The living-room TV project: a working rendering of the custom Fire TV home screen, photos of the real
// thing, and what it does. The launcher itself lives in ~/Gabriel/firetv (built on tv-vibehack, MIT); the
// art feed behind it is api/art.ts, api/submit.ts, api/version.ts and api/shown.ts.

/** fill: close to the screen's shape, so it fills the screen like the launcher does; others sit whole. */
type Art = { src: string; title: string; artist: string; local?: boolean; pixel?: boolean; fill?: boolean };

const ART: Art[] = [
  { src: "/tv/art-alley-oop.webp", title: "Wade to LeBron, 2010", artist: "Morry Gash / AP", fill: true },
  { src: "/tv/art-pipe.webp", title: "This is not a website.", artist: "René Magritte" },
];

const PHOTOS = [
  { src: "/tv/home.webp", caption: "Home: the art behind a pixel clock and a frosted dock of six apps." },
  { src: "/tv/gallery-sunflowers.webp", caption: "Portrait art sits whole over a blurred copy of itself." },
  { src: "/tv/gallery-magritte.webp", caption: "Sleep mode: the Gallery screensaver, one picture every 30 seconds." },
];

const FEATURES: { title: string; body: string }[] = [
  {
    title: "A home screen that's mostly art",
    body: "Amazon's home is gone. In its place: a picture full screen, a big pixel clock, and a frosted dock of six apps. Press Down for a \"Jump back in\" row of recent apps and every other app.",
  },
  {
    title: "Anyone can put art on it",
    body: "Send a picture at samarei.com/submit and it's on my TV within seconds. The TV asks the site every few seconds whether anything changed, new pictures jump the queue, and your page flips to \"on the TV now\" once it's actually on screen.",
  },
  {
    title: "My Claude agents can too",
    body: "Any of my Claude Code agents can \"add this to my TV art\" from a link, a museum page or a screenshot. The site resizes it for a 1080p screen and keeps its own copy.",
  },
  {
    title: "Fits any shape",
    body: "Wide pictures fill the screen. Portraits and small images sit whole in the middle over a dimmed, blurred copy of themselves, so nothing gets cropped.",
  },
  {
    title: "Two screensavers, no burn-in",
    body: "Gallery drifts each picture slowly for 30 seconds, then crossfades. Clock is a thin clock on black that moves every minute while a soft glow changes color.",
  },
  {
    title: "Live Polymarket odds over everything",
    body: "A glass card in the corner over any app, HDMI or live TV. During a game it shows both teams' odds and a win-probability graph since kickoff, held 30 seconds back so it moves with the stream, not ahead of it. Hold the remote's Menu button in any app to show or hide it.",
  },
  {
    title: "Home button takeover",
    body: "Fire OS always sends Home to Amazon's launcher. A tiny accessibility service notices Amazon's home coming up and opens mine in its place.",
  },
  {
    title: "Works offline, runs on 1.4 GB",
    body: "The TV keeps a local copy of the feed, so the art keeps showing when the Wi-Fi drops. Pictures are decoded at screen size, because the TV shares 1.4 GB of RAM with whatever app is open.",
  },
  {
    title: "Moderation built in",
    body: "A private review page lists everything on the TV with Remove buttons and a switch to pause submissions. Bots get a hidden honeypot field, a minimum time on the form, and rate limits.",
  },
];

const PRIVACY: string[] = [
  "Uploads are shrunk and re-encoded in your browser before they're sent, which drops location and camera data. The server re-encodes every picture again, links included.",
  "No account, no email. Your name is optional (it shows as \"sent by a friend\" without one).",
  "Your IP address is never stored. Rate limits use a salted one-way hash of it, and the API never returns it.",
  "Only the TV and my agents can list the feed; that needs a key. I can remove any picture, and it leaves the TV at its next check.",
  "The odds are Polymarket's public market data: read-only, with no account and no trading.",
  "The Home-button service only sees windows from Amazon's launcher and reads nothing on screen. \"Jump back in\" uses Android's per-app usage stats, which stay on the TV and can't see what you watched.",
  "No sponsored rows and no ads on the home screen.",
];

// False while the home page's prerendered HTML is being hydrated (and at build time), true after.
// Keeps the build-time clock out of the static HTML, which would otherwise mismatch on hydration.
const noSubscribe = () => () => {};
const useIsClient = () =>
  useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );

function useClock() {
  const client = useIsClient();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  const h = now.getHours();
  const time = `${h % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`;
  const date = now
    .toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
    .replace(",", "")
    .toUpperCase();
  if (!client) return { time: "", date: "" };
  return { time, date: `${date} · ${h < 12 ? "AM" : "PM"}` };
}

/** A picture whole over a dimmed, blurred copy of itself, the way the launcher draws non-16:9 art. */
function ArtLayer({ art, drift }: { art: Art; drift?: boolean }) {
  return (
    <div key={art.src} className="absolute inset-0 tv-fade">
      <img src={art.src} alt="" aria-hidden loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl brightness-[0.55]" />
      <img
        src={art.src}
        alt={`${art.title}, ${art.artist}`}
        loading="lazy"
        decoding="async"
        style={art.pixel ? { imageRendering: "pixelated" } : undefined}
        className={`absolute ${art.fill ? "inset-0 h-full w-full object-cover" : "inset-[6%] h-[88%] w-[88%] object-contain drop-shadow-2xl"} ${drift ? "tv-drift" : ""}`}
      />
    </div>
  );
}

function OddsCard() {
  // Sample numbers for the rendering; the real card reads Polymarket's live prices.
  const points = [50, 48, 53, 57, 55, 61, 58, 64, 62, 66, 63, 62];
  // Win probability 40–80% from bottom to top of a 100x40 box.
  const y = (p: number) => 80 - p;
  const path = points.map((p, i) => `${(i / (points.length - 1)) * 100},${y(p)}`).join(" ");
  return (
    <div className="absolute right-[3%] top-[5%] w-[30%] text-white" style={{ textShadow: "0 1px 4px rgba(0,0,0,.7)" }}>
      <div className="flex items-baseline justify-between" style={{ fontSize: "2.1cqw" }}>
        <span>
          HOME <b>62%</b>
        </span>
        <span className="opacity-80">
          <b>38%</b> AWAY
        </span>
      </div>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="mt-[1cqw] h-[7cqw] w-full overflow-visible" aria-hidden>
        <line x1="0" x2="100" y1={y(50)} y2={y(50)} stroke="white" strokeOpacity=".45" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        <polyline points={path} fill="none" stroke="white" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <circle cx="100" cy={y(points[points.length - 1])} r="1.6" fill="white" className="animate-pulse" />
      </svg>
      <div className="mt-[0.4cqw] opacity-70" style={{ fontSize: "1.2cqw" }}>
        sample game · live, 30s behind
      </div>
    </div>
  );
}

// 5x7 bitmap digits, like the launcher's AsciiClockView: chunky pixels with an outlined echo behind.
const GLYPHS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ":": ["0", "0", "1", "0", "1", "0", "0"],
};

function PixelClock({ time, height }: { time: string; height: string }) {
  if (!time) return null; // not known yet (prerendered HTML, before hydration)
  const cells: [number, number][] = [];
  let x = 0;
  for (const ch of time) {
    const g = GLYPHS[ch];
    if (!g) continue;
    g.forEach((row, y) => [...row].forEach((on, dx) => on === "1" && cells.push([x + dx, y])));
    x += g[0].length + 1;
  }
  const w = x - 1;
  const echo = 0.45; // the outlined copy sits down-left of the solid digits
  return (
    <svg viewBox={`${-echo - 0.2} -0.2 ${w + echo + 0.4} ${7 + echo + 0.4}`} style={{ height }} className="block overflow-visible" aria-label={time} role="img">
      {cells.map(([cx, cy]) => (
        <rect key={`e${cx}-${cy}`} x={cx - echo} y={cy + echo} width="1" height="1" fill="none" stroke="#bae6fd" strokeOpacity=".75" strokeWidth=".09" />
      ))}
      {cells.map(([cx, cy]) => (
        <rect key={`s${cx}-${cy}`} x={cx} y={cy} width="1.02" height="1.02" fill="#e0f2fe" />
      ))}
    </svg>
  );
}

export function TvScreen({
  art,
  mode,
  odds,
  toast,
}: {
  art: Art;
  mode: "home" | "sleep";
  odds: boolean;
  toast?: string;
}) {
  const { time, date } = useClock();
  return (
    <div className="absolute inset-0 overflow-hidden bg-black font-sans" style={{ containerType: "inline-size" }}>
      <ArtLayer art={art} drift={mode === "sleep"} />
      {/* Soft shade so the clock, caption and odds read over busy photos. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, rgba(0,0,0,.6), rgba(0,0,0,0) 45%), radial-gradient(ellipse at 100% 0%, rgba(0,0,0,.55), rgba(0,0,0,0) 45%)",
        }}
      />

      {mode === "home" ? (
        <>
          <div
            className="absolute left-[5%] top-[6%] flex items-center gap-[0.8cqw] rounded-full bg-sky-200/90 px-[1.6cqw] py-[0.7cqw] text-sky-900"
            style={{ fontSize: "1.5cqw" }}
          >
            <span aria-hidden>≡</span> Menu
          </div>
          <div className="absolute bottom-[9%] left-[6%]" style={{ filter: "drop-shadow(0 0.3cqw 0.6cqw rgba(0,0,0,.45))" }}>
            <PixelClock time={time} height="10cqw" />
            <div className="mt-[1.4cqw] font-mono font-bold tracking-[0.25em] text-sky-100" style={{ fontSize: "1.5cqw" }}>
              {date}
            </div>
          </div>
          <div className="absolute bottom-[9%] right-[6%] text-right text-white" style={{ textShadow: "0 1px 3px rgba(0,0,0,.8)" }}>
            <div style={{ fontSize: "1.7cqw" }}>{art.title}</div>
            <div className="opacity-80" style={{ fontSize: "1.3cqw" }}>
              {art.artist}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="absolute bottom-[7%] left-[6%] text-white" style={{ textShadow: "0 1px 4px rgba(0,0,0,.8)" }}>
            <div style={{ fontSize: "2.2cqw" }}>{art.title}</div>
            <div className="opacity-85" style={{ fontSize: "1.5cqw" }}>
              {art.artist}
            </div>
          </div>
          <div
            className="absolute bottom-[6%] right-[6%] font-light text-sky-100"
            style={{ fontSize: "5cqw", textShadow: "0 1px 6px rgba(0,0,0,.6)" }}
          >
            {time}
          </div>
        </>
      )}

      {odds && <OddsCard />}

      {toast && (
        <div
          className="tv-fade absolute left-1/2 top-[5%] -translate-x-1/2 rounded-full bg-black/60 px-[2cqw] py-[0.8cqw] text-white backdrop-blur"
          style={{ fontSize: "1.6cqw" }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

const TV_STYLES = `
  @keyframes tvFade { from { opacity: 0 } to { opacity: 1 } }
  @keyframes tvDrift { 0% { transform: scale(1) translate(0,0) } 100% { transform: scale(1.06) translate(-1.5%, -1%) } }
  .tv-fade { animation: tvFade .9s ease both }
  .tv-drift { animation: tvDrift 9s ease-in-out both }
  @media (prefers-reduced-motion: reduce) { .tv-fade, .tv-drift { animation: none } }
`;

/**
 * The project card's thumbnail: a real photo of the TV, with the odds card over a live game. When a visitor
 * really stops on it (the card sits well in view and the page stays still for a few seconds, or the pointer
 * rests on it), it fades to the working rendering, live clock and all. Any real scroll, or the pointer
 * leaving, brings the photo back, so the photo is what most visitors see.
 * Each state has a small tag: "the real one" and "the sim".
 */
export function TvPreview() {
  const ref = useRef<HTMLDivElement | null>(null);
  // Starts on the real photo; stopping to look swaps in the working rendering.
  const [real, setReal] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // "Stopped to look": the card is mostly on screen and the page has barely moved for a moment.
    // Checked by sampling the scroll position, so the tail of a phone's momentum scroll and the
    // address bar sliding in and out (tiny moves that still fire scroll events) don't keep resetting
    // it. Phones get a shorter wait, since people read faster there and scroll in bigger flicks.
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    // The real photo is the star: the sim only comes in after a proper pause with the card well in view,
    // and any real scroll brings the photo straight back.
    const needStill = coarse ? 2400 : 3200;
    const minVisible = coarse ? 0.7 : 0.8;
    let ratio = 0;
    let lastY = window.scrollY;
    let stillFor = 0;
    let showingSim = false;
    const showReal = () => {
      stillFor = 0;
      if (showingSim) {
        showingSim = false;
        setReal(true);
      }
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        ratio = entry.intersectionRatio;
        if (ratio < minVisible) showReal();
      },
      { threshold: [0, 0.3, 0.45, 0.6, 0.7, 0.8, 1] },
    );
    io.observe(el);
    const tick = window.setInterval(() => {
      const y = window.scrollY;
      const moved = Math.abs(y - lastY);
      lastY = y;
      // Momentum tails and the address bar move a few px; a real scroll moves more.
      if (moved > 24) return showReal();
      if (ratio < minVisible || moved > 6) {
        stillFor = 0;
        return;
      }
      stillFor += 150;
      if (stillFor >= needStill && !showingSim) {
        showingSim = true;
        setReal(false);
      }
    }, 150);
    return () => {
      io.disconnect();
      window.clearInterval(tick);
    };
  }, []);

  return (
    <div
      ref={ref}
      onMouseEnter={() => setReal(false)}
      onMouseLeave={() => setReal(true)}
      className="relative overflow-hidden rounded-lg bg-[#e9e5dc] px-[6%] pb-[5%] pt-[7%] transition-shadow hover:shadow-lg"
    >
      <style>{TV_STYLES}</style>
      <div className="relative aspect-video w-full rounded-[8px] border-[6px] border-neutral-900 bg-black shadow-2xl md:border-[8px]">
        <TvScreen art={ART[0]} mode="home" odds />
      </div>
      <div className="mx-auto flex w-[70%] justify-between" aria-hidden>
        <div className="h-2 w-[7%] rounded-b bg-neutral-800 md:h-3" />
        <div className="h-2 w-[7%] rounded-b bg-neutral-800 md:h-3" />
      </div>
      <img
        src="/tv/real-odds.webp"
        alt="The real TV in my living room: Monday Night Football with the live Polymarket odds card in the corner"
        loading="eager"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700"
        style={{ opacity: real ? 1 : 0 }}
      />
      <span
        className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2.5 py-0.5 font-sans text-xs text-white transition-opacity duration-700"
        style={{ opacity: real ? 1 : 0 }}
        aria-hidden
      >
        the real one
      </span>
      <span
        className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2.5 py-0.5 font-sans text-xs text-white transition-opacity duration-700"
        style={{ opacity: real ? 0 : 1 }}
        aria-hidden
      >
        the sim
      </span>
    </div>
  );
}

function RemoteButton({ onClick, children, label }: { onClick: () => void; children: ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="rounded-full border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 transition-colors hover:bg-gray-100 active:bg-gray-200"
    >
      {children}
    </button>
  );
}

export default function TvHome() {
  const [art, setArt] = useState<Art[]>(ART);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<"home" | "sleep">("home");
  const [odds, setOdds] = useState(true);
  const [toast, setToast] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const toastTimer = useRef<number>();

  const say = useCallback((text: string) => {
    setToast(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2600);
  }, []);

  // The real home changes picture on its own; the rendering does too, faster than the TV's 30 seconds.
  useEffect(() => {
    const id = window.setInterval(() => setIndex((i) => (i + 1) % art.length), mode === "sleep" ? 9000 : 14000);
    return () => window.clearInterval(id);
  }, [art.length, mode]);

  useEffect(() => {
    const urls = art.filter((a) => a.local).map((a) => a.src);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [art]);

  const nextArt = (step: number) => setIndex((i) => (i + step + art.length) % art.length);

  const press = (key: "left" | "right" | "home" | "sleep" | "menu") => {
    if (key === "menu") setOdds((o) => !o);
    else if (key === "sleep") setMode("sleep");
    else if (key === "home") setMode("home");
    else nextArt(key === "left" ? -1 : 1);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const map: Record<string, Parameters<typeof press>[0]> = {
      ArrowLeft: "left",
      ArrowRight: "right",
      Escape: "home",
      m: "menu",
      s: "sleep",
    };
    const k = map[e.key];
    if (!k) return;
    e.preventDefault();
    e.stopPropagation(); // Escape would otherwise close the whole project panel
    press(k);
  };

  // Shows a picture of yours on the rendered TV. It never leaves the browser; /submit is the real thing.
  const tryYours = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    const piece: Art = { src: URL.createObjectURL(file), title: file.name.replace(/\.[^.]+$/, "").slice(0, 40), artist: "sent by you", local: true };
    setArt((all) => [piece, ...all.filter((a) => !a.local)]);
    setIndex(0);
    say("New picture · on the TV now");
  };

  const current = art[index % art.length];

  return (
    <div className="h-full w-full overflow-y-auto bg-white font-serif text-black">
      <style>{TV_STYLES}</style>

      <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
        <p className="max-w-3xl text-base leading-relaxed md:text-lg">
          I replaced the home screen on my Toshiba Fire TV with my own. Below is a working rendering of it: use the
          remote, or click the TV and use your arrow keys.
        </p>

        {/* Rendering */}
        <div className="mt-6">
          <div
            tabIndex={0}
            onKeyDown={onKey}
            aria-label="Rendering of the TV home screen. Left and right change the picture, S sleeps, M toggles the odds, Escape goes home."
            className="relative mx-auto aspect-video w-full rounded-[10px] border-[6px] border-neutral-900 bg-black shadow-2xl outline-none ring-sky-300 focus-visible:ring-4 md:border-[10px]"
          >
            <TvScreen art={current} mode={mode} odds={odds} toast={toast} />
          </div>
          <div className="mx-auto flex w-[70%] justify-between" aria-hidden>
            <div className="h-2 w-[7%] rounded-b bg-neutral-800 md:h-4" />
            <div className="h-2 w-[7%] rounded-b bg-neutral-800 md:h-4" />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 font-sans">
          <RemoteButton onClick={() => press("left")} label="Previous picture">◀</RemoteButton>
          <RemoteButton onClick={() => press("right")} label="Next picture">▶</RemoteButton>
          <RemoteButton onClick={() => press("home")} label="Home">⌂ home</RemoteButton>
          <RemoteButton onClick={() => press("sleep")} label="Sleep">☾ sleep</RemoteButton>
          <RemoteButton onClick={() => press("menu")} label="Hold Menu">≡ odds {odds ? "off" : "on"}</RemoteButton>
          <RemoteButton onClick={() => fileRef.current?.click()} label="Try your own picture">+ try your picture</RemoteButton>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => tryYours(e.target.files?.[0])} />
        </div>
        <p className="mt-2 text-center font-sans text-xs text-gray-500">
          "Try your picture" only shows it here and never uploads it. The odds in the rendering are sample numbers.
        </p>

        <div className="mt-6 flex justify-center">
          <a href="/submit" className="grad-btn inline-block px-5 py-1.5 text-base">
            send art to the real tv →
          </a>
        </div>

        {/* Photos */}
        <h3 className="mt-14 text-2xl">the real thing</h3>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {PHOTOS.map((p) => (
            <figure key={p.src}>
              <img src={p.src} alt={p.caption} loading="lazy" decoding="async" className="w-full rounded-lg border border-gray-200 shadow-md" />
              <figcaption className="mt-2 font-sans text-sm leading-relaxed text-gray-600">{p.caption}</figcaption>
            </figure>
          ))}
        </div>

        {/* Features */}
        <h3 className="mt-14 text-2xl">what it does</h3>
        <div className="mt-5 grid gap-x-10 gap-y-7 md:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title}>
              <h4 className="text-lg">{f.title}</h4>
              <p className="mt-1.5 font-sans text-[15px] leading-relaxed text-gray-700">{f.body}</p>
            </div>
          ))}
        </div>

        {/* Privacy */}
        <div className="mt-14 rounded-lg border border-gray-200 bg-gray-50 p-5 md:p-8">
          <h3 className="text-2xl">privacy</h3>
          <ul className="mt-4 flex list-disc flex-col gap-2.5 pl-5 font-sans text-[15px] leading-relaxed text-gray-700">
            {PRIVACY.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>

        <p className="mt-10 font-sans text-sm text-gray-500">
          The launcher is built on{" "}
          <a href="https://github.com/Gathin23/tv-vibehack" target="_blank" rel="noreferrer" className="underline">
            tv-vibehack
          </a>{" "}
          (MIT). The art feed runs on Vercel Functions and Blob.
        </p>
      </div>
    </div>
  );
}
