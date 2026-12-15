// Quiet Home v2. On the TV, the launcher's WebView provides window.Tv (apps, recents, art, launch, action).
// Anywhere else (the samarei.com simulator) a stand-in with sample data takes its place.
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => Object.assign(document.createElement(tag), { className: cls || "", innerHTML: html || "" });

const APPS = [
  ["netflix", "Netflix", "#e50914"], ["youtube", "YouTube", "#ff3b3b"], ["disney", "Disney+", "#5b8cff"],
  ["hulu", "Hulu", "#1ce783"], ["max", "Max", "#7d8cff"], ["prime", "Prime Video", "#36b8f0"],
  ["yttv", "YouTube TV", "#ff3b3b"], ["spotify", "Spotify", "#1ed760"], ["twitch", "Twitch", "#a970ff"],
  ["plex", "Plex", "#ebaf00"], ["appletv", "Apple TV", "#ffffff"], ["peacock", "Peacock", "#ffffff"],
  ["silk", "Silk", "#7fc6ff"], ["settings", "Settings", "#ffffff"],
].map(([id, name, color]) => ({ id, name, color }));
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
const P = {
  mountain: "50 14 50 25 50 52 48 71 48 90 52 71 52 90 46 38 45 51 54 38 55 51",
  salute: "50 15 50 26 50 53 48 71 48 90 52 71 52 90 45 15 47 3 55 15 53 3",
  fold: "40 80 45 69 56 50 55 70 55 90 57 70 57 90 43 80 45 90 45 80 47 90",
  lift: "33 47 43 50 56 50 55 70 55 90 57 70 57 90 44 60 50 70 46 60 52 70",
  plank: "16 58 25 62 54 70 69 78 84 88 70 78 85 88 25 76 25 90 27 76 27 90",
  cobra: "29 51 36 61 60 86 74 88 88 90 75 88 89 90 40 76 36 90 42 76 38 90",
  dog: "31 77 37 67 56 38 66 63 76 90 68 63 78 90 29 78 22 90 31 78 24 90",
  child: "27 86 38 83 68 78 52 90 78 90 53 90 79 90 24 87 12 90 26 87 14 90",
  warrior: "52 15 52 26 52 54 32 70 28 90 67 72 80 90 36 27 20 27 68 27 84 27",
  tree: "50 14 50 25 50 52 50 71 50 90 63 64 52 67 45 12 50 2 55 12 50 2",
  seated: "50 40 50 51 50 82 34 86 56 90 66 86 44 90 40 66 36 80 60 66 64 80",
  table: "23 57 32 60 68 60 68 90 86 90 70 90 88 90 32 75 32 90 34 75 34 90",
  seatfold: "28 69 37 72 62 86 44 86 22 88 45 86 23 88 30 80 22 84 31 80 23 84",
  rest: "13 86 24 86 52 86 68 87 86 88 68 86 86 86 34 88 44 89 34 87 44 88",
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

const pts = (key, flip) => P[key].split(" ").map((v, i) => (flip && i % 2 === 0 ? 100 - v : +v));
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
  yoga = { s, i: -1, left: 0, paused: false };
  $("#yoga").hidden = false; $("#yoga").className = "";
  $("#segs").innerHTML = s.steps.map(() => "<i></i>").join("");
  goStep(0);
}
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
  if (!yoga.paused) yoga.left -= dt;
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
  const appTile = (a, sub) => ({ html: a.icon ? `<img src="${a.icon}" alt="">` : `<span class="name" style="color:${a.color}">${a.name}</span>`, sub: sub || a.name, go: () => tv.launch(a.id) });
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
    r.tiles.forEach((t) => box.append(t.el = el("div", `tile ${t.cls || ""}`, `${t.html}<span class="sub">${t.sub}</span>`)));
    row.append(box); $("#rows").append(row);
  }
}
function paintFocus() {
  document.querySelectorAll(".tile.on").forEach((t) => t.classList.remove("on"));
  const r = rows[state.r], c = state.col[state.r] = Math.min(state.col[state.r], r.tiles.length - 1);
  r.tiles[c].el.classList.add("on");
  r.el.style.transform = `translateX(${-Math.max(0, c - 5) * 286}px)`;
  const rowTop = r.el.parentElement.offsetTop;
  $("#rows").style.transform = `translateY(${state.r ? 300 - 768 - rowTop + 40 : 0}px)`;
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
function openMenu(i = 0) {
  state.menu = i; const m = $("#menu"); m.hidden = false;
  m.querySelector("ul").innerHTML = MENU().map(([t, v], k) => `<li class="${k === i ? "on" : ""}"><span>${t}</span><small>${v}</small></li>`).join("");
  m.querySelector("li.on span").classList.add("grad");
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
    if (k === "ok" || k === "play") { yoga.paused = !yoga.paused; return tickYoga(0); }
    if (k === "right") return goStep(yoga.i + 1);
    if (k === "left") return goStep(yoga.left < yoga.s.steps[yoga.i].secs - 3 ? yoga.i : yoga.i - 1);
    return;
  }
  if (state.menu !== null) {
    const n = MENU().length;
    if (k === "up" || k === "down") return openMenu((state.menu + (k === "up" ? n - 1 : 1)) % n);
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
    $("#greet").innerHTML = `${head.slice(0, a)}<span class="grad">${part.slice(0, b)}</span>${tail.slice(0, c)}`;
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
