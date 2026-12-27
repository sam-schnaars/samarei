# samarei.com: notes for agents

## Shipping

Sam likes seeing changes in prod, and anything can be corrected afterwards.
- **Small changes:** commit and push straight to `main` as soon as they're done, without asking. Examples are copy tweaks, style changes, small fixes and doc updates like this file.
- **Big or private changes:** ask before pushing. That means large features, anything risky to the live site, or anything that exposes private info (keys, personal data, unreleased work he hasn't shown yet).
- **Bump the version on every push to `main`.** `SITE_VERSION` in `siteData.ts` shows in the footer, so Sam can tell when a deploy has landed. Add 1 to the last number for ordinary pushes (2.3.30 → 2.3.31), and bump more for genuinely big releases.
- If the current branch has other uncommitted work, ship only the small change. Commit it onto `main` (for example from a worktree) and don't sweep in unrelated edits.

## Sam's design taste

This section is a living record of Sam's design preferences.

**Keep it current.** Whenever you learn something new about Sam's design taste, update this section in the same session without waiting to be asked. That includes a choice between previewed options, a correction ("no, make it…"), something he says he likes or dislikes, or a pattern across his decisions. Add new points, edit ones that changed, and remove ones he has reversed. Keep each point short and concrete, and name the file or CSS class where it lives.

### Alignment and polish
- Always align things and make them beautiful: line up edges and baselines, keep spacing even, and check the result in a screenshot at phone and desktop width before pushing. Example: the footer version sits on the same baseline as the email, right-aligned (`src/Layout/AnimatedFooter.tsx`).
- A refresh always starts at the top of the page; never jump the visitor down (`src/main.jsx`, `src/Pages/Projects.tsx`).

### Speed is a design rule
- Latency is not an option. Everything must be beautiful **and** extremely fast.
- Animations never delay what the user asked for. Clicks, navigation, opening a tool and submitting a form happen instantly, and any effect plays alongside or after, never before.
- Keep motion on `transform` and `opacity`, avoid layout thrash, and don't add blocking network calls, heavy libraries or large images to the first paint. If something has to load, show it instantly and stream the rest in.
- `/` and `/people` are prerendered to HTML at build time and hydrated (`scripts/prerender.mjs`). Anything they render must give the same markup at build time and on the first client render: no `window`, `localStorage`, `Date` or `Math.random` output during render (read them in an effect, or see `useIsClient` in `src/Pages/TvHome.tsx`). Other routes render client-side from `spa.html`.
- Tools load as their own chunks (`src/Pages/toolsData.tsx`); add new tools with `lazyTool(() => import(...))` so they never weigh down the home page.

- AI answers stream in: the synonym generator shows each synonym and quote the moment its line arrives, with soft placeholders for what's still coming (`streamText` in `api/_lib/openai.ts`, `src/Pages/SynonymPage.tsx`). Prefer streaming for any new AI feature.

### How Sam likes to work
- He often works from his phone, so check every design at phone width as well as desktop.
- He wants visual previews of a few options before he chooses. Show him two or three variants (for example, short-named options like Mist / Scatter / Rise) instead of picking one yourself.

### Forms and checkout
- Keep checkout to one short screen. Optional settings live in a dropdown that starts closed and reads "Recommended settings", with a Reset link once changed (print settings in `src/Pages/Flyers.tsx`).

### Social links
- Under the hero: GitHub, X, LinkedIn, in that order, all in the same #aaa gray at 30px (`src/Pages/HomePage.tsx`, `public/icons/`).

### Voice and copy
- Hero headline: "I'm Sam Schnaars, a creative technologist; scroll down to learn more about me." (`siteData.ts`). It types, erases and types again, capitalized both times (`src/components/HeroHeadline.tsx`). Sam tried a lowercase second pass and reverted it.

### Type
- Sam isn't a fan of huge text. Keep type modest: body around `text-base`/`text-lg`, section headings around `text-2xl`, and don't reach for big display sizes to make something feel important (the TV panel, `src/Pages/TvHome.tsx`, follows this).
- The hero uses the Newsreader serif with a typewriter reveal (`src/components/HeroHeadline.tsx`). Only the dot of the "i" in "creative" floats; the stem stays put (`.creative-tittle`, drawn over a dotless ı). The dot drifts in a tiny loop through all four directions, 0.035em each way (`@keyframes tittle-float`, `src/index.css`); Sam found a 0.14em up-down bob far too big. After a click burst (and the intro burst) settles, the dot gets a small toss: up ~0.6em, lands on the stem with a squash, two little bounces, then back to the float (`.creative-tittle.tossing`, `@keyframes tittle-toss`).

### Color and the "creative" gradient
- The signature gradient runs green → teal → lavender and drifts every 6s (`.creative-gradient`, `src/index.css`).
- In the hero, "creative" is drawn letter by letter with the colors drifting through them (`.creative-letter`). Hovering nudges the letters apart a little and clicking or tapping blows them further, then they settle back. Sam wants both to stay calm, with the click a bit bigger than the hover. Right after "creative" is typed it plays by itself: the hover break on the first typing pass, the click explosion (with the dot toss) on the second.
- The flyer page's signed note uses the signature colors: a top-to-bottom green → teal → lavender bar and "— Sam" in `.grad-text` (`src/Pages/Flyers.tsx`). Sam calls this his "signature samarei color".
- Its CSS variables are `--creative-gradient`, `--creative-gradient-light` (the pastel version) and `--creative-speed`. Reuse them instead of adding new accent colors.

### Projects list
- Only the three headline projects get the big alternating layout, in this order: drone sim, living-room TV, Sammy Word. Everything else is a small card in a grid (two across on phones, three on desktop), hardest to easiest (`FEATURED` in `src/Pages/Projects.tsx`).
- Sammy Word is live on the App Store: its featured card shows Apple's official black "Download on the App Store" badge (hotlinked from Apple's marketing toolbox, unmodified, as Apple's guidelines ask) linking to the product page, with "available on the App Store" beside it (`appStore` in `src/Pages/Projects.tsx`).
- The Sammy Word card's main button is "play online" (opens `/mobile`, the web version, in a new tab), with the App Store badge and "or download it for iMessage" beside a small speech-bubble glyph (our own drawing, not Apple's Messages icon). Clicking either pops a little pixel Sammy and a ring of the app's 8x8 game icons (`public/sammyword/burst.js`, `bursts.json` copied from sammy-word; loaded on idle, never blocks the click).
- `/sammyword` (and its support and privacy pages) use the samarei look, not the old dark pixel one: white, Newsreader, the gradient, super round cards, the S app icon (`public/sammyword/style.css`). Sam's app icon is his site's Times New Roman "S", black on white.
- Every portrait visual uses the one shared phone frame (`PHONE` in `src/Pages/Projects.tsx`): 9:16, same bezel, radius and shadow, picture filling the screen. Sam noticed when the drone and Sammy Word phones didn't match.

### Art gallery
- `/art` opens on Velázquez's Pope Innocent X, then Francis Bacon, then the rest shuffled on every visit (`FIRST` in `src/Pages/DesignGallery.tsx`).
- Each change of picture uses a different soothing transition, cycling through fade, bloom, mist, drift, curtain, iris and settle (`ART_STYLES`). Nothing waits on them: the old picture stays underneath until the new one is ready.
- Pictures load through Vercel's image optimizer (`/_vercel/image`, hosts allowed in `vercel.json` `images.remotePatterns`), sized to the screen, and the neighbors are preloaded. Add a new host there when adding art from a new site.

### Living-room TV card
- The card starts on the real photo (`/tv/real-odds.webp`, Sam's photo of the odds card over Monday Night Football) and fades to the drawn, working TV only when a visitor really stops on it. Sam loves the small pill tags: "the real one" on the photo, "the sim" on the rendering. Sam wants the real photo to show much more than the sim: "stopped" means the card is well on screen (70% phones, 80% desktop) and the page has barely moved for about 2.4s on phones and 3.2s on desktop, ignoring tiny jitter from momentum scrolling and the address bar. Any real scroll (more than ~24px) or the card leaving view brings the photo straight back; hovering shows the sim and moving the pointer away brings the photo back (`TvPreview`, `src/Pages/TvHome.tsx`).

### Footer S
- The floating S in the footer is the signature lavender (#9b8cf2), as is the speed slider (`src/Layout/AnimatedFooter.tsx`). It's a toy: grab and throw it, tap it to make it spin and dart off, tap the box to send a ripple that pushes it away, and the cursor nudges it on desktop. It squashes a little on wall hits. The loop writes transforms directly, with no React renders per frame.

### Games
- Be generous with answers. Sam found it annoying when "pleasured" didn't count for "happy". Accept other word forms, near-synonyms and small misspellings; only reject opposites and clearly different meanings (Synillion: `variants()` in `src/Pages/Synillion.tsx`, the judge prompt in `api/synillion.ts`).

### Buttons
- `.grad-btn` (`src/index.css`) has a gradient border. On hover, press or focus it fills with the light pastel gradient, which drifts. It's used on the project CTAs (`src/Pages/Projects.tsx`) and in the word tools (Synonyms, Synillion).
- Button labels use the same drifting gradient (`.grad-text`, `src/index.css`; wrap the label in `<span className="grad-text">`).
- On click, every `.grad-btn` blows apart into dust (Sam picked "Scatter" and asked for it slower: 1.6s), then the button drifts back in (`src/components/scatter.ts`, installed in `src/main.jsx`). The dust sits in the page, not fixed to the screen, so it scrolls with the site.
