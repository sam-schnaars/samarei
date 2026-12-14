// Clicking any .grad-btn blows its letters apart like dust while its border fades, then the button
// drifts back in. This runs on a copy laid over the button, so the click itself (opening a tool,
// following a link, submitting a form) happens straight away and nothing waits on the animation.

const COLORS = ["#6fb98a", "#36a3a0", "#9b8cf2", "#6fb98a"];
const DURATION = 1600;

function hexToRgb(h: string): number[] {
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** The gradient's color at 0..1 across the button, so each letter keeps the color it had. */
function colorAt(t: number): string {
  const x = Math.min(0.999, Math.max(0, t)) * (COLORS.length - 1);
  const i = Math.floor(x);
  const a = hexToRgb(COLORS[i]);
  const b = hexToRgb(COLORS[i + 1]);
  const f = x - i;
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`;
}

function scatter(btn: HTMLElement) {
  if (btn.dataset.scattering) return;
  const rect = btn.getBoundingClientRect();
  if (!rect.width) return;
  const style = getComputedStyle(btn);
  btn.dataset.scattering = "1";

  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    position: "fixed",
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    pointerEvents: "none",
    zIndex: "9999",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    font: style.font,
    letterSpacing: style.letterSpacing,
    whiteSpace: "pre",
  });

  // The border, fading and swelling slightly as the letters leave.
  const frame = document.createElement("div");
  Object.assign(frame.style, {
    position: "absolute",
    inset: "0",
    borderRadius: style.borderRadius,
    border: "1.5px solid transparent",
    backgroundImage: `linear-gradient(#fff, #fff), linear-gradient(100deg, ${COLORS.join(", ")})`,
    backgroundOrigin: "border-box",
    backgroundClip: "padding-box, border-box",
    transition: `opacity ${DURATION * 0.6}ms ease-out, transform ${DURATION * 0.6}ms ease-out`,
  });
  layer.appendChild(frame);

  const text = (btn.textContent ?? "").replace(/\s+/g, " ").trim();
  const row = document.createElement("span");
  row.style.position = "relative";
  const letters = [...text].map((ch) => {
    const s = document.createElement("span");
    s.textContent = ch;
    Object.assign(s.style, {
      display: "inline-block",
      transition: `transform ${DURATION}ms cubic-bezier(.16,.8,.3,1), opacity ${DURATION}ms ease-in, filter ${DURATION}ms ease-in`,
    });
    row.appendChild(s);
    return s;
  });
  layer.appendChild(row);
  document.body.appendChild(layer);

  const rowRect = row.getBoundingClientRect();
  letters.forEach((s) => {
    const r = s.getBoundingClientRect();
    s.style.color = colorAt((r.left + r.width / 2 - rowRect.left) / Math.max(1, rowRect.width));
  });

  btn.style.transition = "none";
  btn.style.opacity = "0";

  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      frame.style.opacity = "0";
      frame.style.transform = "scale(1.08)";
      letters.forEach((s) => {
        const angle = Math.random() * Math.PI * 2;
        const dist = 40 + Math.random() * 70;
        s.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist * 0.7 - 25}px) rotate(${(Math.random() - 0.5) * 120}deg) scale(${0.6 + Math.random() * 0.6})`;
        s.style.opacity = "0";
        s.style.filter = "blur(2px)";
      });
    }),
  );

  window.setTimeout(() => {
    layer.remove();
    btn.style.transition = "opacity 600ms ease";
    btn.style.opacity = "1";
    window.setTimeout(() => {
      btn.style.transition = "";
      btn.style.opacity = "";
      delete btn.dataset.scattering;
    }, 650);
  }, DURATION);
}

/** For a plain link that leaves the page in this tab: let the letters fly for a moment before going. */
const LEAVE_AFTER = 700;

export function installScatter() {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // Runs after React's own handlers, so links that open a tool in place (which call preventDefault)
  // are left alone.
  window.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element | null)?.closest?.("a.grad-btn");
    if (!(link instanceof HTMLAnchorElement) || !link.href || (link.target && link.target !== "_self")) return;
    e.preventDefault();
    const href = link.href;
    window.setTimeout(() => window.location.assign(href), LEAVE_AFTER);
  });
  document.addEventListener(
    "click",
    (e) => {
      const btn = (e.target as Element | null)?.closest?.(".grad-btn");
      if (btn instanceof HTMLElement) scatter(btn);
    },
    true,
  );
}
