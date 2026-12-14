import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

// The living-room TV project: a working rendering of the custom Fire TV home screen, photos of the real
// thing, and what it does. The launcher itself lives in ~/Gabriel/firetv (built on tv-vibehack, MIT); the
// art feed behind it is api/art.ts, api/submit.ts, api/version.ts and api/shown.ts.

type Art = { src: string; title: string; artist: string; local?: boolean };

const ART: Art[] = [
  { src: "/tv/art-sunflowers.webp", title: "Sunflowers", artist: "Vincent van Gogh" },
  { src: "/tv/art-pipe.webp", title: "This is not a website.", artist: "René Magritte" },
];

const DOCK = ["netflix", "prime video", "youtube", "disney+", "hulu", "max"];
const RECENT: [string, string][] = [
  ["youtube", "just now"],
  ["netflix", "2h ago"],
  ["spotify", "yesterday"],
  ["twitch", "3d ago"],
];
const ALL_APPS = ["settings", "files", "silk", "plex", "pbs kids", "tubi"];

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

function useClock() {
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
  return { time, date: `${date} · ${h < 12 ? "AM" : "PM"}` };
}

/** A picture whole over a dimmed, blurred copy of itself, the way the launcher draws non-16:9 art. */
function ArtLayer({ art, drift }: { art: Art; drift?: boolean }) {
  return (
    <div key={art.src} className="absolute inset-0 tv-fade">
      <img src={art.src} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl brightness-[0.55]" />
      <img
        src={art.src}
        alt={`${art.title}, ${art.artist}`}
        className={`absolute inset-[6%] h-[88%] w-[88%] object-contain drop-shadow-2xl ${drift ? "tv-drift" : ""}`}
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

function Tile({ label, focused, small }: { label: string; focused?: boolean; small?: boolean }) {
  return (
    <div
      className={`flex flex-1 items-center justify-center rounded-[0.8cqw] font-semibold transition-all duration-150 ${
        focused ? "bg-white text-black ring-[0.35cqw] ring-white scale-[1.06]" : "bg-white/15 text-white"
      }`}
      style={{ height: small ? "6cqw" : "8cqw", fontSize: small ? "1.5cqw" : "1.9cqw" }}
    >
      {label}
    </div>
  );
}

function TvScreen({
  art,
  mode,
  odds,
  focus,
  appsOpen,
  toast,
}: {
  art: Art;
  mode: "home" | "sleep";
  odds: boolean;
  focus: number;
  appsOpen: boolean;
  toast: string;
}) {
  const { time, date } = useClock();
  return (
    <div className="absolute inset-0 overflow-hidden bg-black font-sans" style={{ containerType: "inline-size" }}>
      <ArtLayer art={art} drift={mode === "sleep"} />

      <div className="pointer-events-none absolute inset-0 bg-black transition-opacity duration-300" style={{ opacity: mode === "home" && appsOpen ? 0.55 : 0 }} />
      {mode === "home" ? (
        <div className="absolute inset-0 transition-transform duration-300" style={{ transform: appsOpen ? "translateY(-40%)" : "none" }}>
          <div
            className="absolute left-[5%] top-[5%] flex items-center gap-[0.8cqw] rounded-full bg-sky-200/90 px-[1.6cqw] py-[0.7cqw] text-sky-900"
            style={{ fontSize: "1.5cqw" }}
          >
            <span aria-hidden>≡</span> Menu
          </div>
          <div className="absolute left-[6%] top-[45%] text-sky-100">
            <div
              className="font-mono font-black leading-none tracking-tight"
              style={{ fontSize: "9cqw", textShadow: "0.06em 0.06em 0 rgba(186,230,253,.35), 0 0 0.3em rgba(0,0,0,.4)" }}
            >
              {time}
            </div>
            <div className="mt-[0.8cqw] font-mono font-bold tracking-[0.2em]" style={{ fontSize: "1.5cqw" }}>
              {date}
            </div>
          </div>
          <div className="absolute right-[6%] top-[70%] text-white" style={{ fontSize: "1.5cqw", textShadow: "0 1px 3px rgba(0,0,0,.8)" }}>
            {art.artist}
          </div>
          <div className="absolute left-[5%] right-[5%] top-[76%] flex gap-[1cqw] rounded-[1.2cqw] border border-white/30 bg-sky-300/20 p-[0.8cqw] backdrop-blur-md">
            {DOCK.map((a, i) => (
              <Tile key={a} label={a} focused={!appsOpen && i === focus} />
            ))}
          </div>
          <div className="absolute left-[5%] right-[5%] top-[104%] text-white">
            <div className="mb-[0.8cqw]" style={{ fontSize: "1.5cqw" }}>
              Jump back in
            </div>
            <div className="flex gap-[1cqw]">
              {RECENT.map(([a, when], i) => (
                <div key={a} className="flex-1">
                  <Tile label={a} small focused={appsOpen && i === Math.min(focus, RECENT.length - 1)} />
                  <div className="mt-[0.4cqw] opacity-70" style={{ fontSize: "1.1cqw" }}>
                    {when}
                  </div>
                </div>
              ))}
            </div>
            <div className="mb-[0.8cqw] mt-[2cqw]" style={{ fontSize: "1.5cqw" }}>
              All apps
            </div>
            <div className="flex gap-[1cqw]">
              {ALL_APPS.map((a) => (
                <Tile key={a} label={a} small />
              ))}
            </div>
          </div>
        </div>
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
  const [focus, setFocus] = useState(0);
  const [appsOpen, setAppsOpen] = useState(false);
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

  const press = (key: "left" | "right" | "down" | "up" | "home" | "sleep" | "menu") => {
    if (key === "menu") {
      setOdds((o) => !o);
      return;
    }
    if (key === "sleep") {
      setMode("sleep");
      setAppsOpen(false);
      return;
    }
    if (mode === "sleep" || key === "home") {
      setMode("home");
      setAppsOpen(false);
      return;
    }
    if (key === "down") setAppsOpen(true);
    if (key === "up") setAppsOpen(false);
    if (key === "left") setFocus((f) => Math.max(0, f - 1));
    if (key === "right") setFocus((f) => Math.min(DOCK.length - 1, f + 1));
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const map: Record<string, Parameters<typeof press>[0]> = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowDown: "down",
      ArrowUp: "up",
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
      <style>{`
        @keyframes tvFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes tvDrift { 0% { transform: scale(1) translate(0,0) } 100% { transform: scale(1.06) translate(-1.5%, -1%) } }
        .tv-fade { animation: tvFade .9s ease both }
        .tv-drift { animation: tvDrift 9s ease-in-out both }
        @media (prefers-reduced-motion: reduce) { .tv-fade, .tv-drift { animation: none } }
      `}</style>

      <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
        <p className="max-w-3xl text-lg leading-relaxed md:text-xl">
          I replaced the home screen on my Toshiba Fire TV with my own. Below is a working rendering of it: use the
          remote, or click the TV and use your arrow keys.
        </p>

        {/* Rendering */}
        <div className="mt-6">
          <div
            tabIndex={0}
            onKeyDown={onKey}
            aria-label="Rendering of the TV home screen. Arrow keys move, Down shows all apps, S sleeps, M toggles the odds, Escape goes home."
            className="relative mx-auto aspect-video w-full rounded-[10px] border-[6px] border-neutral-900 bg-black shadow-2xl outline-none ring-sky-300 focus-visible:ring-4 md:border-[10px]"
          >
            <TvScreen art={current} mode={mode} odds={odds} focus={focus} appsOpen={appsOpen} toast={toast} />
          </div>
          <div className="mx-auto flex w-[70%] justify-between" aria-hidden>
            <div className="h-2 w-[7%] rounded-b bg-neutral-800 md:h-4" />
            <div className="h-2 w-[7%] rounded-b bg-neutral-800 md:h-4" />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 font-sans">
          <RemoteButton onClick={() => press("left")} label="Left">◀</RemoteButton>
          <RemoteButton onClick={() => press("right")} label="Right">▶</RemoteButton>
          <RemoteButton onClick={() => press(appsOpen ? "up" : "down")} label={appsOpen ? "Up" : "Down"}>
            {appsOpen ? "▲ back" : "▼ all apps"}
          </RemoteButton>
          <RemoteButton onClick={() => press("home")} label="Home">⌂ home</RemoteButton>
          <RemoteButton onClick={() => press("sleep")} label="Sleep">☾ sleep</RemoteButton>
          <RemoteButton onClick={() => press("menu")} label="Hold Menu">≡ odds {odds ? "off" : "on"}</RemoteButton>
          <RemoteButton onClick={() => nextArt(1)} label="Next picture">next picture</RemoteButton>
          <RemoteButton onClick={() => fileRef.current?.click()} label="Try your own picture">+ try your picture</RemoteButton>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => tryYours(e.target.files?.[0])} />
        </div>
        <p className="mt-2 text-center font-sans text-xs text-gray-500">
          "Try your picture" only shows it here and never uploads it. The odds in the rendering are sample numbers.
        </p>

        <div className="mt-6 flex justify-center">
          <a href="/submit" className="grad-btn inline-block px-6 py-2 text-lg">
            send art to the real tv →
          </a>
        </div>

        {/* Photos */}
        <h3 className="mt-14 text-3xl">the real thing</h3>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {PHOTOS.map((p) => (
            <figure key={p.src}>
              <img src={p.src} alt={p.caption} loading="lazy" decoding="async" className="w-full rounded-lg border border-gray-200 shadow-md" />
              <figcaption className="mt-2 font-sans text-sm leading-relaxed text-gray-600">{p.caption}</figcaption>
            </figure>
          ))}
        </div>

        {/* Features */}
        <h3 className="mt-14 text-3xl">what it does</h3>
        <div className="mt-5 grid gap-x-10 gap-y-7 md:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title}>
              <h4 className="text-xl">{f.title}</h4>
              <p className="mt-1.5 font-sans text-[15px] leading-relaxed text-gray-700">{f.body}</p>
            </div>
          ))}
        </div>

        {/* Privacy */}
        <div className="mt-14 rounded-lg border border-gray-200 bg-gray-50 p-5 md:p-8">
          <h3 className="text-3xl">privacy</h3>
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
