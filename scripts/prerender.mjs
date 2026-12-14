// Runs after `vite build` (client) and `vite build --ssr` (server):
//  - prerenders static routes into HTML so the page paints before any JS runs,
//  - inlines the main stylesheet (saves a render-blocking request),
//  - makes the Google Fonts stylesheet non-blocking (the home page doesn't use those fonts;
//    only some tools do, and they load long after it arrives).
// Routes that aren't prerendered are served dist/spa.html (see vercel.json), which renders client-side.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const { render } = await import(pathToFileURL(path.join(root, 'dist-server/entry-server.js')).href)

let template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')

template = template.replace(
  /<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/g,
  (_, href) => `<style>${fs.readFileSync(path.join(dist, href), 'utf8')}</style>`,
)

template = template.replace(
  /<link\s+href="(https:\/\/fonts\.googleapis\.com\/[^"]+)"\s+rel="stylesheet"\s*\/>/,
  (_, href) =>
    `<link rel="stylesheet" href="${href}" media="print" onload="this.media='all'" />` +
    `<noscript><link rel="stylesheet" href="${href}" /></noscript>`,
)
if (!template.includes(`media="print" onload="this.media='all'"`)) {
  throw new Error('prerender: Google Fonts link not rewritten; update scripts/prerender.mjs')
}

fs.writeFileSync(path.join(dist, 'spa.html'), template)

const pages = { '/': 'index.html', '/people': 'people.html' }
for (const [url, file] of Object.entries(pages)) {
  const html = render(url)
  if (!html) throw new Error(`prerender: ${url} rendered nothing`)
  fs.writeFileSync(
    path.join(dist, file),
    template.replace('<div id="root"></div>', `<div id="root">${html}</div>`),
  )
  console.log(`prerendered ${url} -> dist/${file} (${html.length} chars)`)
}
