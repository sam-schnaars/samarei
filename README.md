# samarei.com

Sam Schnaars' personal site. Vite + React, deployed on Vercel.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # client build + SSR build + prerender (scripts/prerender.mjs)
```

Performance notes:
- `/` and `/people` are prerendered to static HTML at build time and hydrated; every other route is served
  `spa.html` (see `vercel.json`) and renders client-side. Anything rendered on those pages must produce the same
  markup on the server and on first client render (no `window`/`localStorage` reads during render).
- Each tool in `src/Pages/toolsData.tsx` is its own lazy chunk, fetched on hover/focus/touch of its link and in the
  background once the page is idle.
- The main CSS is inlined into the HTML; the Google Fonts stylesheet is loaded non-blocking (only tools use those fonts).

- `src/Pages/toolsData.tsx`: the "fun tools" cards on the home page (each is a route, e.g. `/drone`).
- `src/Pages/DroneSim.tsx`: 3D sim of the AMETA S20 Lite work ([repo](https://github.com/sam-schnaars/ameta-s20-lite)).
- `src/Pages/TvHome.tsx`: the living-room TV project (`/tv`): a working rendering of the Fire TV home
  screen, photos (`public/tv/`), features and privacy. The launcher itself is in `~/Gabriel/firetv`.
- The synonym generator and Synillion use the site's own `OPENAI_API_KEY` (set in Vercel; optional
  `OPENAI_MODEL` overrides the model), with daily limits in `api/_lib/limits.ts`. Synillion's scoring (surprisal from wordfreq Zipf frequencies × embedding similarity) is in `api/_lib/depth.ts`; `api/_lib/zipf.ts` is generated from wordfreq.
- `api/`: Vercel functions (TV art feed, art submissions, synonyms, Synillion).
- `public/sammyword/`: static Sammy Word pages; `/mobile` proxies to the Sammy Word app.

Env vars (Vercel): `TV_ART_READ_TOKEN`, `TV_ART_WRITE_TOKEN`, `BLOB_READ_WRITE_TOKEN`. `GROQ_API_KEY` is optional
(only used when a visitor sends no key).
