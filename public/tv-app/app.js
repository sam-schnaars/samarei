// Quiet Home v2. On the TV, the launcher's WebView provides window.Tv (apps, recents, art, launch, action).
// Anywhere else (the samarei.com simulator) a stand-in with sample data takes its place.
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => Object.assign(document.createElement(tag), { className: cls || "", innerHTML: html || "" });

// Stand-in marks: the name in its brand color, set in one of four voices (caps, lowercase, serif, plain),
// with an optional small second line after "|". The real TV passes each app's icon instead.
const APPS = [
  ["netflix", "Netflix", "#e50914", "caps NETFLIX"], ["youtube", "YouTube", "#ff3b3b", "YouTube"], ["disney", "Disney+", "#6f9bff", "serif Disney+"],
  ["hulu", "Hulu", "#1ce783", "low hulu"], ["max", "Max", "#8e9bff", "caps MAX"], ["prime", "Prime Video", "#36b8f0", "low prime|video"],
  ["yttv", "YouTube TV", "#ff3b3b", "YouTube|TV"], ["spotify", "Spotify", "#1ed760", "Spotify"], ["twitch", "Twitch", "#a970ff", "low twitch"],
  ["plex", "Plex", "#ebaf00", "caps PLEX"], ["appletv", "Apple TV", "#f2f2f2", "Apple TV"], ["peacock", "Peacock", "#f2f2f2", "low peacock"],
  ["silk", "Silk", "#7fc6ff", "serif Silk"], ["settings", "Settings", "#c8c8c8", "Settings"],
].map(([id, name, color, mark]) => ({ id, name, color, mark }));
// Short words set larger and long ones smaller, but only partway, so every mark carries about the same weight.
const WIDTH = { caps: .78, low: .56, serif: .47, plain: .6 };
function markHtml(a) {
  const [voice, text] = /^(caps|low|serif) /.test(a.mark) ? a.mark.split(/ (.*)/) : ["plain", a.mark || a.name];
  const [main, sub] = text.split("|"), size = Math.round(Math.min(36, Math.max(24, 30 * (150 / (main.length * WIDTH[voice] * 30)) ** .4)));
  return `<span class="mark ${voice}" style="color:${a.color};font-size:${size}px">${main}${sub ? `<small>${sub}</small>` : ""}</span>`;
}
const ART = [
  ["https://commons.wikimedia.org/wiki/Special:FilePath/Tsunami_by_hokusai_19th_century.jpg?width=1920", "The Great Wave off Kanagawa", "Hokusai · sent by Rudra"],
  ["https://uploads6.wikiart.org/images/edward-hopper/nighthawks.jpg", "Nighthawks", "Edward Hopper, 1942"],
  ["https://uploads5.wikiart.org/images/giorgio-de-chirico/mystery-and-melancholy-of-a-street-1914.jpg", "Mystery and Melancholy of a Street", "Giorgio de Chirico, 1914"],
  ["https://commons.wikimedia.org/wiki/Special:FilePath/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg?width=1920", "The Starry Night", "Vincent van Gogh · sent by a friend"],
  ["/tv/art-alley-oop.webp", "Wade to LeBron, 2010", "Morry Gash / AP"],
].map(([src, title, by]) => ({ src, title, by }));
const json = (f, d) => { try { return JSON.parse(f()); } catch { return d; } };
const tv = window.Tv
  ? { apps: () => json(() => Tv.apps(), []), recents: () => json(() => Tv.recents(), []), art: () => json(() => Tv.art(), []),
      launch: (id) => Tv.launch(id), action: (a) => Tv.action(a) }
  : { apps: () => APPS, art: () => ART, launch: (id) => toast(`Opening ${APPS.find((a) => a.id === id)?.name}…`),
      recents: () => [["yttv", "12 min ago"], ["netflix", "2 hr ago"], ["spotify", "yesterday"], ["youtube", "yesterday"], ["plex", "3 days ago"]]
        .map(([id, ago]) => ({ ...APPS.find((a) => a.id === id), ago })),
      action: (a) => toast({ inputs: "Inputs: HDMI 1, HDMI 2, Live TV", wifi: "Wi-Fi: Schnaars 5G, connected", settings: "Opening Fire TV settings…", lame: "Lame mode on. Hold Home to come back." }[a]) };

// ---------- Yoga: poses are 11 joints in a 100x100 box, drawn as one gradient line ----------
// head, neck, hip, left knee, left foot, right knee, right foot, left elbow, left hand, right elbow, right hand
// Side views face left. One body throughout: head 11 above the shoulders, torso 27, thigh and shin 19,
// upper arm and forearm 13, feet on the ground at y=90.
const P = {
  mountain: "50 14 50 25 50 52 48 71 48 90 52 71 52 90 46 38 45 51 54 38 55 51",
  salute: "50 14 50 25 50 52 48 71 48 90 52 71 52 90 42 15 45 3 58 15 55 3",
  fold: "44 82 47 72 58 52 54 71 56 90 56 71 58 90 51 81 55 89 53 81 57 89",
  lift: "26 64 36 62 58 52 57 71 57 90 59 71 59 90 44 72 55 77 46 72 57 77",
  plank: "16 57 26 62 50 74 67 82 84 90 68 81 85 89 26 76 26 90 28 76 28 90",
  cobra: "30 57 35 68 55 87 71 88 88 89 72 87 89 88 42 79 36 89 44 79 38 89",
  dog: "37 83 40 72 60 54 65 72 71 90 67 72 73 90 30 81 21 90 32 81 23 90",
  child: "31 83 40 82 64 80 48 88 67 89 50 88 69 89 28 88 15 89 30 88 17 89",
  warrior: "52 22 52 33 52 60 40 75 29 90 69 70 70 90 39 33 26 33 65 33 78 33",
  tree: "50 14 50 25 50 52 50 71 50 90 65 66 51 62 42 15 49 3 58 15 51 3",
  seated: "50 44 50 55 50 82 33 85 56 89 67 85 44 89 41 66 35 80 59 66 65 80",
  table: "21 62 31 66 58 68 58 88 77 89 60 88 79 89 31 78 31 90 33 78 33 90",
  seatfold: "39 75 48 72 68 86 49 87 30 88 49 88 30 89 42 82 32 87 44 82 34 87",
  rest: "14 85 25 87 52 87 70 87 88 88 70 88 88 89 37 88 49 89 37 89 49 89",
};
const POSE = {
  mountain: ["Mountain", "Tadasana", "Feet hip-width. Let the crown of your head float up and your shoulders fall away from your ears."],
  salute: ["Upward Salute", "Urdhva Hastasana", "Sweep the arms overhead on the inhale. Keep the ribs soft."],
  fold: ["Forward Fold", "Uttanasana", "Bend the knees as much as you like. Let the head hang heavy."],
  lift: ["Halfway Lift", "Ardha Uttanasana", "Hands to the shins, lengthen the spine forward. Long neck."],
  plank: ["Plank", "Phalakasana", "Shoulders over wrists, one straight line from head to heels. Breathe."],
  cobra: ["Cobra", "Bhujangasana", "Press the tops of the feet down and peel the chest forward and up."],
  dog: ["Downward Dog", "Adho Mukha Svanasana", "Hips up and back. Pedal the feet. Let the head be loose."],
  child: ["Child's Pose", "Balasana", "Knees wide, forehead down, arms long. Breathe into your back."],
  warrior: ["Warrior II", "Virabhadrasana II", "Front knee over the ankle, arms long, gaze past the front hand."],
  tree: ["Tree", "Vrksasana", "Foot to the inner calf or thigh, never the knee. Find one still point to look at."],
  seated: ["Easy Seat", "Sukhasana", "Sit tall and close the eyes. Follow the circle: in as it grows, out as it shrinks."],
  table: ["Cat and Cow", "Marjaryasana", "Inhale, drop the belly and look up. Exhale, round the back. Slowly."],
  seatfold: ["Seated Fold", "Paschimottanasana", "Legs long, fold from the hips. Reach for wherever your hands land."],
  rest: ["Rest", "Savasana", "Let everything go heavy. Nothing to do now."],
};
const SESSIONS = [
  ["Morning flow", "mountain 40 salute 30 fold 40 lift 20 plank 30 cobra 40 dog 60 fold 30 salute 30 warrior 60 warrior* 60 tree 45 tree* 45 seated 60"],
  ["Desk unwind", "seated 60 table 60 child 60 dog 60 fold 60 seatfold 60 rest 90"],
  ["Wind down", "seated 90 table 60 child 90 seatfold 90 cobra 45 child 60 rest 180"],
  ["Just breathe", "seated 300"],
].map(([name, s]) => {
  const t = s.split(" "), steps = [];
  for (let i = 0; i < t.length; i += 2) steps.push({ key: t[i].replace("*", ""), flip: t[i].endsWith("*"), secs: +t[i + 1] });
  return { name, steps, min: Math.round(steps.reduce((a, s) => a + s.secs, 0) / 60) };
});

// A pose's points, mirrored if asked, then moved so its bounding box (head included) sits in the middle of the circle.
function pts(key, flip) {
  const p = P[key].split(" ").map((v, i) => (flip && i % 2 === 0 ? 100 - v : +v));
  const xs = p.filter((_, i) => i % 2 === 0), ys = p.filter((_, i) => i % 2);
  const dx = 50 - (Math.min(...xs, p[0] - 5.2) + Math.max(...xs, p[0] + 5.2)) / 2, dy = 50 - (Math.min(...ys, p[1] - 5.2) + Math.max(...ys)) / 2;
  return p.map((v, i) => v + (i % 2 ? dy : dx));
}
function drawFigure(p) {
  const j = (i) => `${p[i * 2]} ${p[i * 2 + 1]}`;
  $("#figure path").setAttribute("d", `M${j(1)}L${j(2)}M${j(3)}L${j(2)}L${j(5)}M${j(4)}L${j(3)}M${j(6)}L${j(5)}M${j(8)}L${j(7)}L${j(1)}L${j(9)}L${j(10)}`);
  $("#figure circle").setAttribute("cx", p[0]); $("#figure circle").setAttribute("cy", p[1]);
}
let figNow = pts("seated"), figAnim = 0;
function morphTo(next) {
  const from = figNow.slice(), t0 = performance.now(), id = ++figAnim;
  const step = (t) => {
    if (id !== figAnim) return;
    const k = Math.min(1, (t - t0) / 900), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    figNow = from.map((v, i) => v + (next[i] - v) * e); drawFigure(figNow);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

let yoga = null; // { s: session, i: step index, left: seconds left in step, paused }
function startYoga(s) {
  const y = yoga = { s, i: -1, left: 0, paused: false, lead: true };
  $("#yoga").hidden = false; $("#yoga").className = "lead";
  $("#segs").innerHTML = s.steps.map(() => "<i></i>").join("");
  goStep(0);
  // 3, 2, 1 in the circle while the figure settles into the first pose; OK or ▶ starts right away.
  const count = (n) => {
    if (yoga !== y || !y.lead) return;
    if (!n) return startNow();
    $("#count").replaceChildren(el("span", "", n));
    setTimeout(() => count(n - 1), 1000);
  };
  count(3);
}
function startNow() { yoga.lead = false; $("#yoga").classList.remove("lead"); $("#count").replaceChildren(); tickYoga(0); }
function goStep(i) {
  const s = yoga.s;
  if (i >= s.steps.length) return endYoga();
  yoga.i = Math.max(0, i); const st = s.steps[yoga.i];
  yoga.left = st.secs;
  [...$("#segs").children].forEach((b, k) => { b.className = k < yoga.i ? "done" : ""; b.style.setProperty("--p", 0); });
  const [name, sk, cue] = POSE[st.key];
  $("#pose").classList.add("swap");
  setTimeout(() => {
    $("#pose small").textContent = `${s.name}  ·  ${yoga.i + 1} of ${s.steps.length}`;
    $("#pose h1").textContent = name + (st.key === "warrior" || st.key === "tree" ? (st.flip ? ", left" : ", right") : "");
    $("#pose em").textContent = sk; $("#pose p").textContent = cue;
    tickYoga(0); $("#pose").classList.remove("swap");
  }, 300);
  morphTo(pts(st.key, st.flip));
}
function tickYoga(dt) {
  if (!yoga || yoga.done) return;
  if (!yoga.paused && !yoga.lead) yoga.left -= dt;
  if (yoga.left <= 0) return goStep(yoga.i + 1);
  const st = yoga.s.steps[yoga.i], l = Math.ceil(yoga.left);
  $("#left").textContent = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, "0")}`;
  $("#left").classList.toggle("paused", yoga.paused);
  $("#segs").children[yoga.i]?.style.setProperty("--p", 1 - yoga.left / st.secs);
}
function endYoga() {
  yoga.done = true; $("#yoga").className = "end";
  const days = new Set(JSON.parse(localStorage.yogaDays || "[]")); days.add(new Date().toDateString());
  localStorage.yogaDays = JSON.stringify([...days]);
  let streak = 0; for (let d = new Date(); days.has(d.toDateString()); d.setDate(d.getDate() - 1)) streak++;
  $("#pose small").textContent = yoga.s.name;
  $("#pose h1").innerHTML = 'Nicely <span class="grad">done</span>.';
  $("#pose em").textContent = "Namaste";
  $("#pose p").textContent = `${yoga.s.min} minutes, ${yoga.s.steps.length} poses. ${streak > 1 ? `${streak} days in a row.` : "See you tomorrow."}`;
  $("#left").textContent = "";
}
function stopYoga() { yoga = null; $("#yoga").hidden = true; }
// Breath pacer: 4 seconds in, 6 out, always running while yoga is open.
(function breathe() {
  const b = $("#breath"), w = $("#breathword"), inhale = !b.classList.contains("in");
  b.className = inhale ? "in" : "out"; w.textContent = inhale ? "breathe in" : "breathe out";
  setTimeout(breathe, inhale ? 4000 : 6000);
})();

// ---------- Home ----------
const state = { r: 0, col: [0, 0, 0, 0], menu: null, odds: false, layout: localStorage.layout || "editorial" };
let rows = [];
function buildRows() {
  const apps = tv.apps(), byId = Object.fromEntries(apps.map((a) => [a.id, a]));
  const appTile = (a, sub) => ({ cls: "app", style: `--c:${a.color || "#fff"}`, html: a.icon ? `<img src="${a.icon}" alt="">` : markHtml(a), sub: sub || a.name, go: () => tv.launch(a.id) });
  rows = [
    { title: "", tiles: ["netflix", "yttv", "youtube", "disney", "hulu", "max"].map((id) => byId[id]).filter(Boolean).map((a) => appTile(a)) },
    { title: "Jump back in", tiles: tv.recents().map((a) => appTile(a, `${a.name} · ${a.ago}`)) },
    { title: "Practice", tiles: SESSIONS.map((s) => ({ cls: "yoga", html: `<span class="name">${s.name}</span><span class="min">${s.min} min</span>`, sub: `${s.steps.length} poses`, go: () => startYoga(s) })) },
    { title: "All apps", tiles: apps.map((a) => appTile(a)) },
  ].filter((r) => r.tiles.length);
  $("#rows").innerHTML = "";
  for (const r of rows) {
    const row = el("section", "row", `<h3>${r.title}</h3>`), box = el("div", "tiles");
    r.el = box;
    for (const t of r.tiles) {
      box.append(t.el = el("div", `tile ${t.cls || ""}`, `${t.html}<span class="sub">${t.sub}</span>`));
      if (t.style) t.el.style.cssText = t.style;
    }
    row.append(box); $("#rows").append(row);
  }
  rows.forEach((r) => (r.top = r.el.parentElement.offsetTop));
}
const ring = Object.assign(el("b", "", "<i></i>"), { id: "ring" }), ringT0 = performance.now();
let focused = null;
function paintFocus() {
  const r = rows[state.r], c = state.col[state.r] = Math.min(state.col[state.r], r.tiles.length - 1), t = r.tiles[c].el;
  if (t !== focused) {
    focused?.classList.remove("on"); t.classList.add("on"); t.append(ring); focused = t;
    ring.firstChild.style.animationDelay = `${-((performance.now() - ringT0) % 12000)}ms`; // keeps the drift where it was
  }
  r.el.style.transform = `translateX(${-Math.max(0, c - 5) * 286}px)`;
  $("#rows").style.transform = `translateY(${state.r ? 300 - 768 - r.top + 40 : 0}px)`;
  document.body.classList.toggle("deep", state.r > 0);
}

// Menu
const MENU = () => [
  ["Practice yoga", "", () => { closeMenu(); state.r = rows.findIndex((r) => r.title === "Practice"); paintFocus(); }],
  ["Gallery", "", () => { closeMenu(); document.body.classList.add("gallery"); }],
  ["Polymarket", state.odds ? "On" : "Off", () => { setOdds(!state.odds); openMenu(state.menu); }],
  ["Layout", state.layout, () => { setLayout(LAYOUTS[(LAYOUTS.indexOf(state.layout) + 1) % 3]); openMenu(state.menu); }],
  ["Inputs", "", () => tv.action("inputs")], ["Wi-Fi", "", () => tv.action("wifi")],
  ["Settings", "", () => tv.action("settings")], ["Lame mode", "", () => { closeMenu(); tv.action("lame"); }],
];
function openMenu(i = 0, rebuild = true) {
  state.menu = i; const m = $("#menu"); m.hidden = false;
  if (rebuild) m.querySelector("ul").innerHTML = MENU().map(([t, v]) => `<li><span>${t}</span><small>${v}</small></li>`).join("");
  m.querySelector("li.on")?.classList.remove("on"); m.querySelector("li .grad")?.classList.remove("grad");
  const li = m.querySelectorAll("li")[i]; li.classList.add("on"); li.firstChild.classList.add("grad");
}
function closeMenu() { state.menu = null; $("#menu").hidden = true; }

const LAYOUTS = ["editorial", "corner", "center"];
function setLayout(l) { state.layout = localStorage.layout = l; document.body.classList.remove(...LAYOUTS); document.body.classList.add(l); }

// Polymarket: sample numbers in the simulator; on the TV the native overlay draws the real thing.
function setOdds(on) {
  state.odds = on; $("#odds").hidden = !on;
  if (window.Tv) return tv.action(on ? "odds-on" : "odds-off");
  const p = [50, 48, 53, 57, 55, 61, 58, 64, 62, 66, 63, 62], y = (v) => 80 - v;
  $("#odds").innerHTML = `<div class="t"><span>Commanders <b>62%</b></span><span><b>38%</b> 49ers</span></div>
    <svg viewBox="0 0 100 40" preserveAspectRatio="none"><line x1="0" x2="100" y1="30" y2="30" stroke="#fff" stroke-opacity=".45" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>
    <polyline points="${p.map((v, i) => `${(i / 11) * 100},${y(v)}`).join(" ")}" fill="none" stroke="#fff" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><small>30 seconds behind, to match the stream</small>`;
}

// ---------- Input ----------
const KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", Enter: "ok", " ": "play", MediaPlayPause: "play",
  Escape: "back", Backspace: "back", BrowserBack: "back", h: "home", Home: "home", m: "menu", ContextMenu: "menu", o: "menuhold" };
function press(k) {
  const t0 = performance.now();
  handle(k);
  requestAnimationFrame(() => requestAnimationFrame(() => parent.postMessage({ latency: performance.now() - t0, key: k }, "*")));
}
window.press = press;
addEventListener("keydown", (e) => { if (KEYS[e.key]) { e.preventDefault(); press(KEYS[e.key]); } });

function handle(k) {
  if (k === "home") { stopYoga(); closeMenu(); document.body.classList.remove("gallery"); state.r = 0; return paintFocus(); }
  if (k === "menuhold") return setOdds(!state.odds);
  if (document.body.classList.contains("gallery")) return document.body.classList.remove("gallery");
  if (yoga) {
    if (k === "back") return stopYoga();
    if (yoga.done) return k === "ok" && stopYoga();
    if (yoga.lead) return (k === "ok" || k === "play" || k === "right") && startNow();
    if (k === "ok" || k === "play") { yoga.paused = !yoga.paused; return tickYoga(0); }
    if (k === "right") return goStep(yoga.i + 1);
    if (k === "left") return goStep(yoga.left < yoga.s.steps[yoga.i].secs - 3 ? yoga.i : yoga.i - 1);
    return;
  }
  if (state.menu !== null) {
    const n = MENU().length;
    if (k === "up" || k === "down") return openMenu((state.menu + (k === "up" ? n - 1 : 1)) % n, false);
    if (k === "ok") return MENU()[state.menu][2]();
    if (k === "back" || k === "menu") return closeMenu();
    return;
  }
  if (k === "menu") return openMenu(0);
  if (k === "back") { state.r = 0; return paintFocus(); }
  if (k === "up") state.r = Math.max(0, state.r - 1);
  if (k === "down") state.r = Math.min(rows.length - 1, state.r + 1);
  if (k === "left") state.col[state.r] = Math.max(0, state.col[state.r] - 1);
  if (k === "right") state.col[state.r] = Math.min(rows[state.r].tiles.length - 1, state.col[state.r] + 1);
  if (k === "ok") return rows[state.r].tiles[state.col[state.r]].go();
  paintFocus();
}

// ---------- Clock, greeting, art, toast ----------
function clock() {
  const d = new Date(), h = d.getHours();
  $("#clock").textContent = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
  $("#date").textContent = d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  setTimeout(clock, 60000 - (Date.now() % 60000));
}
function greet() {
  const h = new Date().getHours(), part = h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 22 ? "evening" : "night";
  const head = "Good ", tail = ", Sam";
  let n = 0; const total = head.length + part.length + tail.length;
  const type = () => {
    const a = Math.min(n, head.length), b = Math.min(Math.max(n - head.length, 0), part.length), c = Math.max(n - head.length - part.length, 0);
    const w = part.slice(0, b);
    $("#greet").innerHTML = `${head.slice(0, a)}<span class="xgrad"><span>${w}</span><span>${w}</span></span>${tail.slice(0, c)}`;
    if (n++ < total) setTimeout(type, 45);
  };
  type();
}
let art = [], artI = -1;
function nextArt() {
  if (!art.length) return;
  artI = (artI + 1) % art.length;
  const a = art[artI], [x, y] = document.querySelectorAll("#art .layer"), [show, hide] = x.classList.contains("on") ? [y, x] : [x, y];
  const img = new Image(); img.src = a.src;
  img.decode().catch(() => {}).then(() => {
    show.src = a.src; show.classList.add("on"); hide.classList.remove("on");
    $("#caption i").textContent = a.title; $("#caption span").textContent = a.by;
  });
}
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600); }

function fit() { const s = Math.min(innerWidth / 1920, innerHeight / 1080); $("#stage").style.transform = `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`; }
addEventListener("resize", fit); fit();
addEventListener("message", (e) => { if (e.data?.press) press(e.data.press); if (e.data?.layout) setLayout(e.data.layout); });
setLayout(state.layout); buildRows(); paintFocus(); clock(); greet();
art = tv.art(); nextArt(); setInterval(nextArt, 60000);
let last = performance.now();
setInterval(() => { const t = performance.now(); tickYoga((t - last) / 1000); last = t; }, 250);
