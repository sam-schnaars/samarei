// Flyer orders from samarei.com/flyers, for people and AI agents alike.
//
//   GET     /api/flyers                       public: what the service is, every field, prices, an example
//   GET     /api/flyers  (Bearer write token) every order, newest first
//   POST    /api/flyers                       { city, place, design, email, name?, finish?, ink?, edge?,
//                                              orientation?, recycle? } -> 201 { id, price, checkoutUrl, ... }
//   PATCH   /api/flyers  (Bearer write token) { id, status }  status: unpaid | paid | printed | posted | cancelled
//   OPTIONS /api/flyers                       CORS preflight (any origin may call GET and POST)
//
// An order is saved as unpaid, and the buyer (or the agent's person) pays at checkoutUrl on Whop.
// /api/flyers-webhook marks it paid; Sam moves it to printed and posted from samarei.com/flyer-orders.
// The web form also sends a hidden honeypot and the time it was opened; requests without them (API
// callers) skip that check and rely on the per-person rate limit.
import { auth, clean, ipHash, json } from "./_lib/art.js";
import { CHECKOUT, CITIES, STATUSES, allOrders, newId, saveOrder, validOrderId, type Order, type Status } from "./_lib/flyers.js";

const PER_PERSON_PER_HOUR = 10;
const MIN_FORM_MS = 3_000;

const CHOICES = {
  finish: ["uncoated", "satin"],
  ink: ["color", "mono"],
  edge: ["bleed", "margin"],
  orientation: ["portrait", "landscape"],
  recycle: ["none", "front", "back"],
} as const;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

function reply(body: unknown, status = 200): Response {
  const res = json(body, status);
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
}

const fail = (field: string, error: string, status = 400) => reply({ error, field }, status);

const CATALOG = {
  service: "Samarei Flyer Service",
  description:
    "We print your flyer on 100% recycled cover stock and post 15 copies by hand at the place you choose in Berkeley, San Francisco, Stanford or San José.",
  price: { amount: CHECKOUT.plain.price, currency: "USD", posters: 15, recycleMarkAddOn: CHECKOUT.recycle.price - CHECKOUT.plain.price },
  paper: "Neenah Environment PC 100, 100 lb cover, 12 x 18 in, 100% recycled",
  howToOrder: [
    "POST this URL with JSON (fields below).",
    "The response has checkoutUrl. A person pays there (Whop checkout). The order is not placed until it is paid.",
    "After paying, the buyer gets emails when the posters are printed and when they are up.",
  ],
  fields: {
    city: { required: true, oneOf: CITIES },
    place: { required: true, type: "string", max: 120, example: "Sproul Plaza" },
    design: { required: true, type: "https URL to the flyer file (PDF, image, Google Drive or Figma link)", max: 500 },
    email: { required: true, type: "email", note: "Where order updates go; use the same email at checkout." },
    name: { required: false, type: "string", max: 60 },
    finish: { required: false, oneOf: CHOICES.finish, default: "uncoated" },
    ink: { required: false, oneOf: CHOICES.ink, default: "color" },
    edge: { required: false, oneOf: CHOICES.edge, default: "bleed" },
    orientation: { required: false, oneOf: CHOICES.orientation, default: "portrait" },
    recycle: { required: false, oneOf: CHOICES.recycle, default: "none", note: "Adds a small 'Recycle me after' mark for $0.50." },
  },
  example: {
    request: { city: "Berkeley", place: "Sproul Plaza", design: "https://example.com/flyer.pdf", email: "you@example.com" },
    response: { id: "m5x2k9-1a2b3c4d5e6f7a8b", status: "unpaid", price: 100, checkoutUrl: CHECKOUT.plain.url },
  },
  designStandard:
    "Sam won't hang poorly designed flyers, especially poorly generated AI ones, and can connect you with local artists and designers. Email the contact address for an introduction.",
  errors: "4xx responses are { error, field } where field names the input to fix.",
  contact: "samschnaars@berkeley.edu",
  page: "https://www.samarei.com/flyers",
};

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: CORS });
}

export async function POST(request: Request): Promise<Response> {
  let b: Record<string, unknown>;
  try {
    b = await request.json();
  } catch {
    return fail("body", "Send JSON. GET /api/flyers describes every field.");
  }
  if (!b || typeof b !== "object") return fail("body", "Send a JSON object.");

  for (const [k, allowed] of Object.entries(CHOICES)) {
    if (b[k] !== undefined && !(allowed as readonly string[]).includes(b[k] as string)) {
      return fail(k, `${k} must be one of: ${allowed.join(", ")}.`);
    }
  }
  const opt = <K extends keyof typeof CHOICES>(k: K) => (b[k] ?? CHOICES[k][0]) as (typeof CHOICES)[K][number];
  const recycle = opt("recycle");
  const checkout = recycle === "none" ? CHECKOUT.plain : CHECKOUT.recycle;

  // The web form sends these two. Bots that fill the hidden field or post instantly get a checkout link
  // and nothing is saved.
  const fromForm = b.startedAt !== undefined || b.website !== undefined;
  if (fromForm && (b.website || typeof b.startedAt !== "number" || Date.now() - b.startedAt < MIN_FORM_MS)) {
    return reply({ id: "", checkoutUrl: checkout.url }, 201);
  }

  const city = CITIES.find((c) => c.toLowerCase() === String(b.city ?? "").trim().toLowerCase().replace("san jose", "san josé"));
  if (!city) return fail("city", "We post in Berkeley, San Francisco, Stanford and San José only.");
  const place = clean(b.place, 120);
  if (!place) return fail("place", `Where in ${city}? For example a street, plaza or campus spot.`);
  const design = clean(b.design, 500);
  if (!/^https?:\/\/\S+$/i.test(design)) return fail("design", "Add a link to the flyer design, starting with https://.");
  const email = clean(b.email, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("email", "Add a valid email so we can confirm the order.");

  const who = ipHash(request);
  const now = Date.now();
  const recent = (await allOrders()).filter((o) => o.ipHash === who && now - Date.parse(o.createdAt) < 3_600_000);
  if (recent.length >= PER_PERSON_PER_HOUR) return fail("rate", "That's a lot of orders this hour. Try again soon.", 429);

  const order: Order = {
    id: newId(),
    createdAt: new Date().toISOString(),
    status: "unpaid",
    city,
    place,
    finish: opt("finish"),
    ink: opt("ink"),
    edge: opt("edge"),
    orientation: opt("orientation"),
    recycle,
    price: checkout.price,
    design,
    name: clean(b.name, 60),
    email: email.toLowerCase(),
    ipHash: who,
  };
  await saveOrder(order);
  return reply(
    {
      id: order.id,
      status: order.status,
      price: order.price,
      currency: "USD",
      checkoutUrl: checkout.url,
      next: "Open checkoutUrl to pay. Use the same email at checkout so the payment is matched to this order.",
    },
    201,
  );
}

export async function GET(request: Request): Promise<Response> {
  if (!request.headers.get("authorization")) return reply(CATALOG);
  if (!auth(request, true)) return json({ error: "unauthorized" }, 401);
  const orders = (await allOrders()).map(({ ipHash: _ip, ...rest }) => rest);
  return json({ count: orders.length, orders });
}

export async function PATCH(request: Request): Promise<Response> {
  if (!auth(request, true)) return json({ error: "unauthorized" }, 401);
  let b: { id?: string; status?: string };
  try {
    b = await request.json();
  } catch {
    return json({ error: "send JSON: { id, status }" }, 400);
  }
  if (!b.id || !validOrderId(b.id)) return json({ error: "unknown order" }, 404);
  if (!STATUSES.includes(b.status as Status)) return json({ error: `status must be one of ${STATUSES.join(", ")}` }, 400);
  const order = (await allOrders()).find((o) => o.id === b.id);
  if (!order) return json({ error: "unknown order" }, 404);
  const updated: Order = { ...order, status: b.status as Status, updatedAt: new Date().toISOString() };
  if (updated.status === "paid" && !updated.paidAt) updated.paidAt = updated.updatedAt;
  await saveOrder(updated);
  const { ipHash: _ip, ...rest } = updated;
  return json(rest);
}
