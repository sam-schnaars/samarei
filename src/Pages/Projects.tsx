import { Suspense, useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getToolBySlug, prefetchToolsWhenIdle } from "./toolsData";
import { TvPreview } from "./TvHome";

type Visual =
  | { kind: "image"; src: string; alt: string; portrait?: boolean; bg?: string }
  | { kind: "video"; src: string; poster: string; bg: string }
  | { kind: "text"; label: string }
  | { kind: "tv" };

type Project = {
  title: string;
  blurb: string;
  details: string[];
  cta: string;
  visual: Visual;
  // Either an outside link, or the slug of a tool that opens in place.
  href?: string;
  tool?: string;
  // App Store product page; shows Apple's official "Download on the App Store" badge under the CTA.
  appStore?: string;
};

const APP_STORE_BADGE = "https://toolbox.marketingtools.apple.com/api/v2/badges/download-on-the-app-store/black/en-us";

// The first three (drone, TV, Sammy Word) get the big layout; the rest are compact cards, hardest to easiest.
const FEATURED = 3;
const projects: Project[] = [
  {
    title: "drone sim",
    blurb: "I reverse-engineered a $40 drone so I can fly it from Python, then built a 3D sim that speaks its real protocol.",
    details: [
      "Live video decoding, YOLO and AI vision missions, and a 3D-printed latch that drops payloads over ESP-NOW.",
      "The sim has the full write-up underneath.",
    ],
    cta: "fly the sim",
    tool: "drone",
    visual: { kind: "video", src: "/drone/payload_drop.mp4", poster: "/drone/payload_drop_poster.webp", bg: "#e9e5dc" },
  },
  {
    title: "living-room tv",
    blurb: "I replaced my Fire TV's home screen with my own: full-screen art, a pixel clock and live Polymarket odds.",
    details: [
      "Anyone can send a picture to samarei.com/submit and it's on my TV within seconds. So can my Claude agents.",
      "Open it for a working rendering of the home screen, every feature, and how submissions stay private.",
    ],
    cta: "see the tv",
    tool: "tv",
    visual: { kind: "tv" },
  },
  {
    title: "sammy word",
    blurb: "A game of the day for your group chat, inside iMessage.",
    details: [
      "Ten daily games: Word Hunt, Flag Match, Space Facts, Synillion, Random Cafe, Book Club, Screenplay and more, with streaks to keep with friends.",
      "Play right in Messages, where your score drops into the chat for friends to beat, or play online.",
    ],
    cta: "play online",
    href: "/mobile",
    appStore: "https://apps.apple.com/us/app/sammy-word/id6785103180",
    visual: {
      kind: "image",
      src: "/projects/sammyword.webp",
      alt: "Sammy Word's home screen: today's game of the day, Word Hunt, then Flag Match, Caption the Art, Space Facts, Book Club and Screenplay",
      portrait: true,
      bg: "#ffffff",
    },
  },
  {
    title: "muselist",
    blurb: "A classifieds board where every post is a task somebody's AI agent is running for them.",
    details: [
      "Browse what other people have their muse doing, ask questions about any task, and clone one onto your own.",
      "AI drafts listings from plain English and searches by intent, and falls back to plain search if the model is down.",
    ],
    cta: "visit the board",
    href: "https://muselist.vercel.app",
    visual: {
      kind: "image",
      src: "/projects/muselist.webp",
      alt: "The muselist board: a dense list of agent tasks with categories, budgets and run counts",
    },
  },
  {
    title: "plant synth",
    blurb: "A Raspberry Pi that turns a houseplant's tiny electrical changes into music, always in key.",
    details: [],
    cta: "hear how",
    tool: "plant-synth",
    visual: {
      kind: "image",
      src: "/projects/plantsynth/studio.webp",
      alt: "Plant Synth Studio showing the plant's live signal and the chord it's playing",
    },
  },
  {
    title: "computer vision for denim",
    blurb: "A model that tells bootcut from straight-leg jeans, trained on 122 scraped photos.",
    details: ["EfficientNet with an attention layer, 80% test accuracy, and Grad-CAM maps showing it looks at the hem."],
    cta: "see the model",
    tool: "denim-cv",
    visual: {
      kind: "image",
      src: "/projects/denim-cv.webp",
      alt: "Model diagram next to a pair of jeans and its Grad-CAM heatmap",
    },
  },
  {
    title: "fake text meme generator",
    blurb: "Build fake group-chat screenshots in seconds.",
    details: ["Pick names and colors, write the thread, and download or share the image."],
    cta: "make one",
    tool: "fake-text-meme",
    visual: {
      kind: "image",
      src: "/projects/fake-text-meme.webp",
      alt: "The meme generator's message editor next to a chat preview",
    },
  },
  {
    title: "3d vector visualizer",
    blurb: "Interactive linear algebra in the browser with three.js.",
    details: ["Add vectors, edit their coordinates, and orbit around them."],
    cta: "play with vectors",
    tool: "3d-vectors",
    visual: {
      kind: "image",
      src: "/projects/3d-vectors.webp",
      alt: "A vector drawn on 3D axes with a coordinate editor",
    },
  },
  {
    title: "synillion",
    blurb: "Krillion, but synonyms: seven words a day, and the rarer your answer, the deeper you sink.",
    details: ["One hidden answer per word is the Synillion. New words at midnight Pacific, written by OpenAI once a day."],
    cta: "start diving",
    tool: "synillion",
    visual: { kind: "text", label: "how deep can you go?" },
  },
  {
    title: "synonym generator",
    blurb: "Ten synonyms and three lines about any word, from OpenAI.",
    details: ["Click a synonym to keep going down the rabbit hole."],
    cta: "find synonyms",
    tool: "synonyms",
    visual: { kind: "text", label: "words for words" },
  },
];

// A small speech bubble beside "download it for iMessage" (our own glyph, not Apple's Messages icon).
function MessageBubble() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      <path d="M8 2C4.1 2 1 4.5 1 7.6c0 1.8 1 3.3 2.6 4.3L3 14.5l3-1.6c.6.1 1.3.2 2 .2 3.9 0 7-2.5 7-5.5S11.9 2 8 2z" fill="#36a3a0" />
    </svg>
  );
}

// Sammy Word's buttons pop a little pixel Sammy and some game icons on click (/sammyword/burst.js,
// loaded after the page is idle so it never touches first paint).
const SAMMY_BURST_URL = "/sammyword/burst.js"; // served from public/, so the bundler leaves it alone
let sammyBurst = false;
function useSammyBurst() {
  useEffect(() => {
    if (sammyBurst) return;
    sammyBurst = true;
    const load = () => import(/* @vite-ignore */ SAMMY_BURST_URL).then((m) => m.install()).catch(() => (sammyBurst = false));
    const idle = (window as Window & { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback;
    if (idle) idle(load);
    else setTimeout(load, 1200);
  }, []);
}

// One phone frame for every portrait visual (the drone video, Sammy Word), so they match exactly:
// same 9:16 shape, bezel, corner radius and shadow, with the picture filling the screen.
const PHONE =
  "h-[420px] md:h-[480px] w-auto aspect-[9/16] object-cover rounded-[28px] border-[5px] border-neutral-900 bg-black shadow-xl ring-1 ring-black/10";

// The poster shows right away; the (multi-MB) video itself starts downloading once the
// page has finished loading and the player is within a screen of the viewport, so it
// never competes with the code and images the page needs first.
function useDeferredSrc(src: string) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let observer: IntersectionObserver | undefined;
    const watch = () => {
      if (typeof IntersectionObserver === "undefined") return setActive(true);
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            setActive(true);
            observer?.disconnect();
          }
        },
        { rootMargin: "100% 0px" },
      );
      observer.observe(el);
    };
    if (document.readyState === "complete") watch();
    else window.addEventListener("load", watch, { once: true });
    return () => {
      window.removeEventListener("load", watch);
      observer?.disconnect();
    };
  }, []);

  return { ref, src: active ? src : undefined };
}

function DeferredVideo({ v }: { v: Extract<Visual, { kind: "video" }> }) {
  const { ref, src } = useDeferredSrc(v.src);
  return (
    <video
      ref={ref}
      src={src}
      poster={v.poster}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-label="Real footage of the drone taking off, flying and dropping its payload"
      className={PHONE}
    />
  );
}

function VisualBlock({ v, compact }: { v: Visual; compact?: boolean }) {
  if (v.kind === "tv") return <TvPreview />;
  if (compact && v.kind === "image") {
    return (
      <img
        src={v.src}
        alt={v.alt}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover object-top transition-transform duration-300 hover:scale-[1.03]"
      />
    );
  }
  if (v.kind === "video") {
    return (
      <div className="flex justify-center rounded-lg py-8" style={{ background: v.bg }}>
        <DeferredVideo v={v} />
      </div>
    );
  }
  if (v.kind === "text") {
    return (
      <div className="aspect-[16/9] w-full flex items-center justify-center rounded-lg border border-gray-200 bg-gray-50 transition-colors hover:bg-gray-100">
        <span className="font-serif text-3xl md:text-4xl text-gray-500 italic">{v.label}</span>
      </div>
    );
  }
  if (v.portrait) {
    return (
      <div className="flex justify-center rounded-lg py-8" style={{ background: v.bg }}>
        <img
          src={v.src}
          alt={v.alt}
          loading="lazy"
          decoding="async"
          className={PHONE}
        />
      </div>
    );
  }
  return (
    <img
      src={v.src}
      alt={v.alt}
      loading="lazy"
      decoding="async"
      className="w-full h-auto rounded-lg border border-gray-200 shadow-md transition-shadow hover:shadow-lg"
    />
  );
}

export default function Projects() {
  useSammyBurst();
  const { toolSlug } = useParams<{ toolSlug: string }>();
  const navigate = useNavigate();
  const openSlug = toolSlug && getToolBySlug(toolSlug) ? toolSlug : null;
  const openRef = useRef<HTMLDivElement | null>(null);

  const close = useCallback(() => navigate("/", { preventScrollReset: true }), [navigate]);

  useEffect(prefetchToolsWhenIdle, []);

  useEffect(() => {
    if (!openSlug) return;
    const tool = getToolBySlug(openSlug);
    const previous = document.title;
    if (tool) document.title = `${tool.title} — samarei.com`;
    // Scroll to a tool when it's opened, but not when the page is refreshed on its link.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const reloaded = nav?.type === "reload" && performance.now() < 3000;
    const id = reloaded
      ? undefined
      : window.setTimeout(() => openRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.title = previous;
      if (id !== undefined) window.clearTimeout(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [openSlug, close]);

  const linkFor = (p: Project) => {
    const isOpen = !!p.tool && openSlug === p.tool;
    const external = !!p.href?.startsWith("http");
    const preload = p.tool ? getToolBySlug(p.tool)?.preload : undefined;
    return p.tool
      ? {
          href: `/${p.tool}`,
          // Fetch the tool's code as soon as someone shows intent to open it.
          onPointerEnter: preload,
          onFocus: preload,
          onTouchStart: preload,
          onClick: (e: MouseEvent) => {
            e.preventDefault();
            if (isOpen) close();
            else navigate(`/${p.tool}`, { preventScrollReset: true });
          },
          "aria-expanded": isOpen,
        }
      : { href: p.href, target: external ? "_blank" : undefined, rel: external ? "noreferrer" : undefined };
  };

  // A plain function, not a component, so an open tool keeps its state when this re-renders.
  const openPanel = (p: Project) => {
    const Tool = p.tool ? getToolBySlug(p.tool)?.component : undefined;
    if (!Tool) return null;
    return (
      <div
        ref={openRef}
        className="tool-reveal mt-10 rounded-lg border border-gray-300 shadow-lg overflow-hidden bg-white scroll-mt-24"
      >
        <button
          onClick={close}
          className="w-full flex items-baseline justify-between px-4 md:px-6 py-3 border-b border-gray-200 text-left hover:bg-gray-50"
        >
          <span className="text-xl font-serif">{p.title}</span>
          <span className="font-sans text-sm text-gray-500">close ×</span>
        </button>
        <div className="w-full h-[75vh]">
          <Suspense fallback={null}>
            <Tool />
          </Suspense>
        </div>
      </div>
    );
  };

  return (
    <section className="w-full flex flex-col items-center px-[5vw] py-16 font-serif text-black">
      <h2 className="text-4xl font-thin mb-14 md:mb-20">things i've made</h2>
      <div className="w-full max-w-6xl flex flex-col gap-20 md:gap-28">
        {projects.slice(0, FEATURED).map((p, i) => {
          const isOpen = !!p.tool && openSlug === p.tool;
          const link = linkFor(p);
          return (
            <div key={p.title}>
              <article
                className={`flex flex-col gap-8 md:gap-14 md:items-center ${
                  i % 2 === 1 ? "md:flex-row-reverse" : "md:flex-row"
                }`}
              >
                <a {...link} className="block md:w-3/5" aria-label={`${p.cta}: ${p.title}`}>
                  <VisualBlock v={p.visual} />
                </a>
                <div className="md:w-2/5">
                  <h3 className="text-3xl md:text-4xl">{p.title}</h3>
                  <p className="mt-3 text-xl leading-relaxed">{p.blurb}</p>
                  {p.details.map((d) => (
                    <p key={d} className="mt-3 font-sans text-[15px] leading-relaxed text-gray-700">
                      {d}
                    </p>
                  ))}
                  <a
                    {...link}
                    {...(p.appStore ? { target: "_blank", rel: "noreferrer", "data-sammy-burst": "" } : {})}
                    className="grad-btn inline-block mt-6 px-6 py-2 text-lg"
                  >
                    <span className="grad-text">
                      {isOpen ? "close" : p.cta} {isOpen ? "×" : p.tool ? "↓" : "→"}
                    </span>
                  </a>
                  {p.appStore && (
                    <div className="mt-4 flex items-center gap-3">
                      <a href={p.appStore} target="_blank" rel="noreferrer" className="inline-block" data-sammy-burst="">
                        <img
                          src={APP_STORE_BADGE}
                          alt="Download on the App Store"
                          width={120}
                          height={40}
                          loading="lazy"
                          decoding="async"
                          className="block h-10 w-[120px] object-contain"
                        />
                      </a>
                      <span className="font-sans text-sm text-gray-500 inline-flex items-center gap-1.5">
                        <MessageBubble /> or download it for iMessage
                      </span>
                    </div>
                  )}
                </div>
              </article>
              {isOpen && openPanel(p)}
            </div>
          );
        })}

        <div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-3">
            {projects.slice(FEATURED).map((p) => {
              const isOpen = !!p.tool && openSlug === p.tool;
              const link = linkFor(p);
              return (
                <article key={p.title} className="flex flex-col">
                  <a {...link} className="block" aria-label={`${p.cta}: ${p.title}`}>
                    {p.visual.kind === "text" ? (
                      <div className="aspect-[16/9] w-full flex items-center justify-center rounded-lg border border-gray-200 bg-gray-50 transition-colors hover:bg-gray-100">
                        <span className="px-2 text-center font-serif text-sm text-gray-500 italic sm:text-lg">{p.visual.label}</span>
                      </div>
                    ) : (
                      <div className="aspect-[16/9] w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                        <VisualBlock v={p.visual} compact />
                      </div>
                    )}
                  </a>
                  <h3 className="mt-3 text-base leading-snug sm:mt-4 sm:text-xl">{p.title}</h3>
                  <p className="mt-1 font-sans text-[13px] leading-snug text-gray-700 sm:mt-1.5 sm:text-sm sm:leading-relaxed">{p.blurb}</p>
                  <a {...link} className="grad-btn mt-3 self-start px-2.5 py-1 text-xs sm:px-3 sm:text-sm">
                    <span className="grad-text">
                      {isOpen ? "close" : p.cta} {isOpen ? "×" : p.tool ? "↓" : "→"}
                    </span>
                  </a>
                </article>
              );
            })}
          </div>
          {projects.slice(FEATURED).map((p) => (p.tool && openSlug === p.tool ? <div key={p.title}>{openPanel(p)}</div> : null))}
        </div>
      </div>
    </section>
  );
}
