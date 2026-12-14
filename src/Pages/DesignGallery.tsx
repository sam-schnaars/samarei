import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

const images =  [
  {
    title: "Edward Hopper",
    description: "Edward Hopper",
    category: "Art",
    subcategory: "Cool pics",
    src: "https://uploads6.wikiart.org/images/edward-hopper/nighthawks.jpg",
    index: 0,
  },
  {
    title: "Lucian Freud",
    description: "Lucian Freud",
    category: "Art",
    subcategory: "Cool pics",
    src: "https://cdn.sanity.io/images/z2aip6ei/production/515ee4745f8494a74ae6606d6c21cb259d3cdc63-1550x1035.jpg",
    index: 1,
  },
  {
    title: "George Condo",
    description: "George Condo",
    category: "Art",
    subcategory: "Cool pics",
    src: "https://d7hftxdivxxvm.cloudfront.net/?height=800&quality=50&resize_to=fit&src=https%3A%2F%2Fd32dm0rphc51dk.cloudfront.net%2FK4TgoRqKR_Fw2Kwa770oOQ%2Fnormalized.jpg&width=699",
    index: 2,
  },
  {
    title: "De Chirico",
    description: "De Chirico",
    category: "Art",
    subcategory: "Cool pics",
    src: "https://uploads5.wikiart.org/images/giorgio-de-chirico/mystery-and-melancholy-of-a-street-1914.jpg",
    index: 3,
  },
  {
    title: "Death of Socrates",
    description: "Jacques-Louis David",
    category: "Art",
    subcategory: "Cool pics",
    src: "https://images.metmuseum.org/CRDImages/ep/original/DP-13139-001.jpg",
    index: 4,
  },
  {
    title: "Surrealism",
    description: "René Magritte",
    category: "Art",
    subcategory: "Cool pics",
    src: "https://d7hftxdivxxvm.cloudfront.net/?height=618&quality=80&resize_to=fit&src=https%3A%2F%2Fd32dm0rphc51dk.cloudfront.net%2FKyKZxZ8gYfINnj3QkfedrA%2Flarger.jpg&width=445",
    index: 5,
  },
  {
    title: "Magritte",
    description: "This is not a website.",
    category: "Art",
    subcategory: "Cool pics",
    src: "https://d7hftxdivxxvm.cloudfront.net/?height=545&quality=50&resize_to=fit&src=https%3A%2F%2Fd32dm0rphc51dk.cloudfront.net%2FWcwkioRzhy4FxLqkyJJmkw%2Fmain.jpg&width=800",
    index: 6,
  },
  {
    title: "Van Gogh",
    description: "Van Gogh sunflower fakes",
    category: "Art",
    subcategory: "Cool pics",
    src: "https://upload.wikimedia.org/wikipedia/commons/4/46/Vincent_Willem_van_Gogh_127.jpg",
    index: 7,
  },
  {
    title: "Francis Bacon",
    description: "Francis Bacon",
    category: "Art",
    subcategory: "Cool pics",
    src: "https://sothebys-com.brightspotcdn.com/dims4/default/964f09d/2147483647/strip/true/crop/1459x2000+0+0/resize/684x938!/quality/90/?url=http%3A%2F%2Fsothebys-brightspot.s3.amazonaws.com%2Fdotcom%2F47%2F41%2Fc2c6bd924274ac3ed265c702fdf9%2F959n10069-b5mt5-comp.jpg",
    index: 8,
  },
  {
    title: "Kanye Art",
    description: "Diego Velázquez",
    category: "Art",
    subcategory: "Cool pics",
    src: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/Retrato_del_Papa_Inocencio_X._Roma%2C_by_Diego_Vel%C3%A1zquez.jpg/960px-Retrato_del_Papa_Inocencio_X._Roma%2C_by_Diego_Vel%C3%A1zquez.jpg",
    index: 9,
  },
  {
    title: "Guy Buffet",
    description: "Guy Buffet martini",
    category: "Art",
    subcategory: "Cool pics",
    src: "https://i.redd.it/xkxrfo4cqys41.png",
    index: 10,
  },
  {
    title: "M.C. Escher",
    description: "M.C Escher",
    category: "Goats",
    subcategory: "",
    src: "https://upload.wikimedia.org/wikipedia/en/6/66/Hand_with_Reflecting_Sphere.jpg",
    index: 15,
  }
];

// Original images from the previous component
const originalImages = [
  {
    title: "Favorite designs",
    description: "This is the fourth image in the gallery.",
    src: "https://artsandcraftshomes.com/.image/ar_16:9%2Cc_fill%2Ccs_srgb%2Cfl_progressive%2Cq_auto:good%2Cw_1200/MTc5NDg2NzE3NjU5NTg4NTQ4/oct18_i_segue3_sp05-088bookssu99vertikoff_gn.jpg",
    category: "Design Theories",
    subcategory: "",
    index: 17,
  },
  {
    title: "Favorite designs",
    description: "This is the first image in the gallery.",
    src: "https://www.arcade-museum.com/images-game/18/star-trek--for-play-18810.jpg",
    category: "Design Theories",
    subcategory: "",
    index: 18,
  },
  {
    title: "Favorite designs",
    description: "This is the second image in the gallery.",
    src: "https://archive.computerhistory.org/resources/text/Apple/Apple.II.1977.102637933.fc.lg.jpg",
    category: "Design Theories",
    subcategory: "",
    index: 19,
  },
  {
    title: "Favorite designs",
    description: "This is the third image in the gallery.",
    src: "https://derivativo.library.columbia.edu/iiif/2/ldpd:481526/full/1200,/0/default.jpg",
    category: "Design Theories",
    subcategory: "",
    index: 20,
  },
];
type Piece = (typeof images)[number];

// Velázquez's Pope Innocent X first, then Francis Bacon's study after it, then the rest shuffled fresh
// on every visit.
const FIRST = ["Kanye Art", "Francis Bacon"];

function shuffled<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Pictures come through Vercel's image optimizer: resized for the screen, AVIF or WebP, cached at the
// edge, instead of multi-megabyte originals from a dozen slow hosts. Locally (vite dev) the optimizer
// doesn't exist, so the original loads; if the optimizer ever fails, the original is the fallback.
const WIDTHS = [640, 960, 1280, 1920];
function optimized(src: string): string {
  if (import.meta.env.DEV) return src;
  const want = Math.min(1920, (typeof window === "undefined" ? 1280 : window.innerWidth) * Math.min(2, window.devicePixelRatio || 1));
  const w = WIDTHS.find((x) => x >= want) ?? 1920;
  return `/_vercel/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;
}

// A different soothing move for each change of picture, cycling through all of them.
const TRANSITIONS = ["fade", "bloom", "mist", "drift", "curtain", "iris", "settle"] as const;
type Transition = (typeof TRANSITIONS)[number];

const loaded = new Set<string>();
function preload(src: string) {
  if (loaded.has(src)) return;
  const img = new Image();
  img.decoding = "async";
  img.onload = () => loaded.add(src);
  img.onerror = () => loaded.add(src);
  img.src = src;
}

type Layer = { id: number; piece: Piece; transition: Transition; ready: boolean };

const ImageGalleryComponent = () => {
  const order = useMemo<Piece[]>(() => {
    const first = FIRST.map((t) => images.find((p) => p.title === t)).filter(Boolean) as Piece[];
    return [...first, ...shuffled(images.filter((p) => !FIRST.includes(p.title)))];
  }, []);
  const [shownIndex, setIndex] = useState(0);
  const step = useRef(0);
  const [layers, setLayers] = useState<Layer[]>(() => [{ id: 0, piece: order[0], transition: "fade", ready: false }]);

  // Warm the cache for the pictures on either side, so the next click shows at once.
  useEffect(() => {
    const n = order.length;
    [1, -1, 2].forEach((d) => preload(optimized(order[(shownIndex + d + n) % n].src)));
  }, [shownIndex, order]);

  const go = (next: number) => {
    const n = order.length;
    const idx = (next + n) % n;
    if (idx === shownIndex) return;
    setIndex(idx);
    step.current += 1;
    const transition = TRANSITIONS[step.current % TRANSITIONS.length];
    // Keep only the picture on screen underneath the new one.
    setLayers((ls) => [...ls.filter((l) => l.ready).slice(-1), { id: step.current, piece: order[idx], transition, ready: false }]);
  };

  const markReady = (id: number) => setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, ready: true } : l)));
  const settle = (id: number) => setLayers((ls) => (ls[ls.length - 1]?.id === id ? ls.filter((l) => l.id === id) : ls));

  const top = layers[layers.length - 1];
  const nothingYet = layers.every((l) => !l.ready);

  return (
    <div className="relative w-full">
      <style>{ART_STYLES}</style>
      <div className="flex flex-col items-center justify-center relative">
        <div className="w-full shadow-lg">
          <div className="relative w-full h-[70vh] bg-white overflow-hidden">
            {layers.map((l, i) => (
              <ArtLayer key={l.id} layer={l} animate={i > 0 || l.id > 0} onReady={markReady} onSettled={settle} eager={l.id === 0} />
            ))}
            {nothingYet && (
              <span aria-hidden="true" className="absolute inset-0 m-auto w-10 h-10 border-2 border-gray-300 border-t-gray-800 rounded-full animate-spin" />
            )}
          </div>
          <div className="w-full h-32 bg-white flex items-center justify-center">
            <h1 key={top.id} className="art-caption text-3xl italic font-serif mt-2 text-center">
              {top.piece.description}
            </h1>
          </div>
        </div>

        {/* Navigation buttons positioned within the component */}
        <div className="absolute z-10 left-4 top-[35vh] transform -translate-y-1/2">
          <button
            className="font-serif text-2xl bg-white py-3 px-5 rounded-full shadow-md hover:shadow-xl transition-shadow"
            onClick={() => go(shownIndex - 1)}
            aria-label="Previous image"
          >
            ←
          </button>
        </div>

        <div className="absolute z-10 right-4 top-[35vh] transform -translate-y-1/2">
          <button
            className="font-serif text-2xl bg-white py-3 px-5 rounded-full shadow-md hover:shadow-xl transition-shadow"
            onClick={() => go(shownIndex + 1)}
            aria-label="Next image"
          >
            →
          </button>
        </div>

        {/* Image counter/indicator */}
        <div className="absolute z-10 top-[calc(70vh-2.5rem)] left-0 right-0">
          <div className="flex justify-center gap-2">
            {order.map((_, idx) => (
              <button
                key={idx}
                onClick={() => go(idx)}
                className={`w-2 h-2 rounded-full transition-colors ${idx === shownIndex ? "bg-black" : "bg-gray-400"}`}
                aria-label={`Go to image ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
      <p className="text-center font-serif text-lg py-6">
        <Link to="/submit" className="underline">Send a picture to my TV →</Link>
      </p>
    </div>
  );
};

function ArtLayer({
  layer,
  animate,
  eager,
  onReady,
  onSettled,
}: {
  layer: Layer;
  animate: boolean;
  eager: boolean;
  onReady: (id: number) => void;
  onSettled: (id: number) => void;
}) {
  const [src, setSrc] = useState(() => optimized(layer.piece.src));
  const show = layer.ready;
  return (
    <div
      className={`absolute inset-0 bg-white flex justify-center items-center p-4 ${show && animate ? `art-in art-${layer.transition}` : ""}`}
      style={{ opacity: show ? undefined : 0 }}
      onAnimationEnd={(e) => e.target === e.currentTarget && onSettled(layer.id)}
    >
      <img
        src={src}
        alt={layer.piece.title}
        decoding="async"
        loading="eager"
        fetchPriority={eager ? "high" : "auto"}
        referrerPolicy="no-referrer"
        className="max-h-full max-w-full rounded-lg shadow-lg object-contain"
        onLoad={() => {
          loaded.add(src);
          onReady(layer.id);
          if (!animate) onSettled(layer.id);
        }}
        onError={() => {
          // The optimizer couldn't fetch this one: fall back to the original.
          if (src !== layer.piece.src) setSrc(layer.piece.src);
          else onReady(layer.id);
        }}
      />
    </div>
  );
}

const ART_STYLES = `
  .art-in { animation-duration: 1.1s; animation-fill-mode: both; animation-timing-function: cubic-bezier(.22,1,.36,1); }
  .art-fade { animation-name: artFade; }
  .art-bloom { animation-name: artBloom; animation-duration: 1.4s; }
  .art-mist { animation-name: artMist; animation-duration: 1.3s; }
  .art-drift { animation-name: artDrift; }
  .art-curtain { animation-name: artCurtain; animation-duration: 1.3s; animation-timing-function: cubic-bezier(.65,0,.35,1); }
  .art-iris { animation-name: artIris; animation-duration: 1.4s; animation-timing-function: cubic-bezier(.65,0,.35,1); }
  .art-settle { animation-name: artSettle; }
  @keyframes artFade { from { opacity: 0 } to { opacity: 1 } }
  @keyframes artBloom { from { opacity: 0; transform: scale(1.05) } to { opacity: 1; transform: scale(1) } }
  @keyframes artMist { from { opacity: 0; filter: blur(14px) } to { opacity: 1; filter: blur(0) } }
  @keyframes artDrift { from { opacity: 0; transform: translateX(3%) } to { opacity: 1; transform: translateX(0) } }
  @keyframes artCurtain { from { clip-path: inset(0 50% 0 50%); opacity: .4 } to { clip-path: inset(0 0 0 0); opacity: 1 } }
  @keyframes artIris { from { clip-path: circle(0% at 50% 50%) } to { clip-path: circle(75% at 50% 50%) } }
  @keyframes artSettle { from { opacity: 0; transform: translateY(-2.5%) } to { opacity: 1; transform: translateY(0) } }
  .art-caption { animation: artFade .8s ease both; }
  @media (prefers-reduced-motion: reduce) { .art-in { animation-name: artFade !important; animation-duration: .3s !important } }
`;

export default ImageGalleryComponent;
