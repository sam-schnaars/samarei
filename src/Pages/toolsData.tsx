import React, { lazy, useState } from "react";
import TvHome from "./TvHome";

export interface Tool {
  slug: string;
  title: string;
  description: string;
  component: React.ComponentType;
  /** Starts downloading the tool's code (safe to call repeatedly). */
  preload: () => Promise<unknown>;
}

// Each tool lives in its own chunk (three.js and friends are heavy), so the
// home page only downloads a tool when someone is about to open it.
type ToolModule = { default: React.ComponentType };
const lazyTool = (load: () => Promise<ToolModule>) => {
  let promise: Promise<ToolModule> | undefined;
  let loaded: React.ComponentType | undefined;
  const preload = () =>
    (promise ??= load().then((m) => {
      loaded = m.default;
      return m;
    }));
  const Lazy = lazy(preload);
  // If the chunk is already here (prefetched), render it directly: going through
  // lazy() would still suspend once, and React holds back a suspended reveal ~300ms.
  // The choice is made once per mount so the tool never remounts and loses state.
  function ToolComponent() {
    const [Component] = useState<React.ComponentType>(() => loaded ?? Lazy);
    return <Component />;
  }
  return { component: ToolComponent, preload };
};

export const tools: Tool[] = [
  {
    slug: "drone",
    title: "drone sim",
    description: "fly the $40 drone i reverse-engineered, in 3d, with its real control protocol",
    ...lazyTool(() => import("./DroneSim")),
  },
  {
    slug: "tv",
    title: "living-room tv",
    description: "my fire tv's custom home screen: art anyone can send, a pixel clock and live polymarket odds",
    // Already in the main bundle: the home page's project card renders its preview.
    component: TvHome,
    preload: () => Promise.resolve(),
  },
  {
    slug: "plant-synth",
    title: "plant synth",
    description: "a raspberry pi that turns a plant's tiny electrical changes into music on a midi keyboard",
    ...lazyTool(() => import("./PlantSynth")),
  },
  {
    slug: "fake-text-meme",
    title: "fake text meme generator",
    description: "build fake group-chat screenshots in seconds",
    ...lazyTool(() => import("./FakeTextMeme")),
  },
  {
    slug: "3d-vectors",
    title: "3d vector visualizer",
    description: "interactive linear algebra in the browser with three.js",
    ...lazyTool(() => import("./3dVectors")),
  },
  {
    slug: "denim-cv",
    title: "computer vision for denim",
    description: "gradcam visualizations on used 505 jeans",
    ...lazyTool(() => import("./JeanModelVisual")),
  },
  {
    slug: "synonyms",
    title: "synonym generator",
    description: "ten synonyms and three lines about any word",
    ...lazyTool(() => import("./SynonymPage")),
  },
  {
    slug: "synillion",
    title: "synillion",
    description: "a daily synonym game: rarer answers sink you deeper",
    ...lazyTool(() => import("./Synillion")),
  },
];

export const getToolBySlug = (slug: string): Tool | undefined =>
  tools.find((t) => t.slug === slug);

// Once the page is loaded and idle, fetch the tools in the background so opening one
// is instant even without a hover (e.g. a tap on a phone). Skipped on data-saver/2g.
export function prefetchToolsWhenIdle() {
  if (typeof window === "undefined") return;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
    .connection;
  if (conn?.saveData || /2g/.test(conn?.effectiveType ?? "")) return;
  const idle = (cb: () => void) =>
    "requestIdleCallback" in window ? window.requestIdleCallback(cb, { timeout: 4000 }) : setTimeout(cb, 1500);
  const start = () =>
    idle(() => {
      // One at a time, so the background work never piles up.
      tools.reduce<Promise<unknown>>((chain, t) => chain.then(() => t.preload().catch(() => {})), Promise.resolve());
    });
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
