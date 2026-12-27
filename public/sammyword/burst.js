// Sammy Word's pixel burst for samarei.com: click a Sammy Word button and a
// little pixel Sammy pops out with a handful of the app's 8x8 game icons
// (the same icons as the app, /sammyword/bursts.json). It never delays the
// click: the link opens right away and the burst plays alongside. The pixels
// sit in the page, like the .grad-btn dust, so they scroll with it.
let data, loading
const urls = new Map()
export function preload() {
  loading ||= fetch('/sammyword/bursts.json').then((r) => r.json()).then((d) => (data = d)).catch(() => {})
  return loading
}
function url(icon) {
  if (urls.has(icon.name)) return urls.get(icon.name)
  let r = ''
  icon.rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '.') r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${data.palette[c]}"/>`
  }))
  const u = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges">${r}</svg>`)}`
  urls.set(icon.name, u)
  return u
}
function spawn(src, x, y, size) {
  const img = document.createElement('img')
  img.src = src
  img.alt = ''
  img.setAttribute('aria-hidden', 'true')
  Object.assign(img.style, {
    position: 'absolute', left: `${x - size / 2}px`, top: `${y - size / 2}px`, width: `${size}px`, height: `${size}px`,
    imageRendering: 'pixelated', pointerEvents: 'none', zIndex: 60, willChange: 'transform, opacity',
  })
  document.body.appendChild(img)
  return img
}
export async function burst(from, { count = 6 } = {}) {
  if (!data) await preload()
  if (!data) return
  const r = from.getBoundingClientRect()
  const x = r.left + r.width / 2 + window.scrollX
  const y = r.top + r.height / 2 + window.scrollY
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  try { navigator.vibrate?.(8) } catch {}
  // Sammy himself: hops up out of the button, waves, falls away.
  const me = spawn(url(data.icons.find((i) => i.name === 'sammy')), x, y, 34)
  me.animate(reduce
    ? [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }]
    : [
        { transform: 'translateY(0) scale(.3)', opacity: 0 },
        { transform: 'translateY(-70px) scale(1.15) rotate(-8deg)', opacity: 1, offset: 0.3 },
        { transform: 'translateY(-78px) scale(1) rotate(8deg)', opacity: 1, offset: 0.55 },
        { transform: 'translateY(-40px) scale(.9) rotate(0deg)', opacity: 0 },
      ], { duration: reduce ? 700 : 1300, easing: 'cubic-bezier(.2,.7,.35,1)' }).onfinish = () => me.remove()
  if (reduce) return
  // A ring of game icons around him.
  const pool = data.icons.filter((i) => i.name !== 'sammy')
  const picks = []
  while (picks.length < count) {
    const p = pool[Math.floor(Math.random() * pool.length)]
    if (!picks.includes(p)) picks.push(p)
  }
  picks.forEach((icon, i) => {
    const img = spawn(url(icon), x, y, 24)
    const a = ((-90 + (i - (count - 1) / 2) * (150 / (count - 1)) + (Math.random() - 0.5) * 16) * Math.PI) / 180
    const d = 60 + Math.random() * 40
    const dx = Math.cos(a) * d, dy = Math.sin(a) * d, rot = (Math.random() - 0.5) * 60
    img.animate([
      { transform: 'translate(0,0) scale(.3)', opacity: 0 },
      { transform: `translate(${dx * 0.6}px,${dy * 0.6}px) scale(1.1) rotate(${rot * 0.4}deg)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${dx * 0.92}px,${dy * 0.92 + 10}px) rotate(${rot * 0.8}deg)`, opacity: 1, offset: 0.65 },
      { transform: `translate(${dx}px,${dy + 30}px) scale(.9) rotate(${rot}deg)`, opacity: 0 },
    ], { duration: 800 + Math.random() * 300, delay: 40 + i * 24, easing: 'cubic-bezier(.2,.7,.35,1)', fill: 'both' }).onfinish = () => img.remove()
  })
}
// Any element with data-sammy-burst bursts on click.
export function install(root = document) {
  root.addEventListener('pointerover', (e) => e.target.closest?.('[data-sammy-burst]') && preload(), { passive: true })
  root.addEventListener('click', (e) => {
    const el = e.target.closest?.('[data-sammy-burst]')
    if (el) burst(el)
  })
}
