// Flyer orders from samarei.com/flyers.
//
//   POST  /api/flyers                       public: { city, place, finish, ink, edge, orientation, recycle,
//                                            design, name, email, website, startedAt } -> { id, checkoutUrl }
//   GET   /api/flyers  (Bearer write token)  every order, newest first
//   PATCH /api/flyers  (Bearer write token)  { id, status }  status: unpaid | paid | printed | posted | cancelled
//
// An order is saved as unpaid, then the buyer is sent to Whop checkout. /api/flyers-webhook marks it paid
// when Whop reports the payment; Sam moves it to printed and posted from samarei.com/flyer-orders.
import { auth, clean, ipHash, json } from "./_lib/art.js";
import { CHECKOUT, CITIES, STATUSES, allOrders, newId, saveOrder, validOrderId, type Order, type Status } from "./_lib/flyers.js";

const PER_PERSON_PER_HOUR = 10;
const MIN_FORM_MS = 3_000;
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;

export async function POST(request: Request): Promise<Response> {
  let b: Record<string, unknown>;
  try {
    b = await request.json();
  } catch {
    return json({ error: "Something went wrong sending that. Try again." }, 400);
  }

  const recycle = pick(b.recycle, ["none", "front", "back"] as const, "none");
  const checkout = recycle === "none" ? CHECKOUT.plain : CHECKOUT.recycle;

  // Bots fill the hidden field or post instantly: send them to checkout without saving anything.
  if (b.website || typeof b.startedAt !== "number" || Date.now() - b.startedAt < MIN_FORM_MS) {
    return json({ id: "", checkoutUrl: checkout.url }, 201);
  }

  const city = CITIES.find((c) => c === b.city);
  if (!city) return json({ error: "We post in Berkeley, San Francisco, Stanford and San José only." }, 400);
  const place = clean(b.place, 120);
  if (!place) return json({ error: `Tell us where in ${city} you want them.` }, 400);
  const design = clean(b.design, 500);
  if (!/^https?:\/\/\S+$/i.test(design)) return json({ error: "Add a link to your flyer design (starting with https://)." }, 400);
  const email = clean(b.email, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Add a valid email so we can confirm the order." }, 400);

  const who = ipHash(request);
  const now = Date.now();
  const recent = (await allOrders()).filter((o) => o.ipHash === who && now - Date.parse(o.createdAt) < 3_600_000);
  if (recent.length >= PER_PERSON_PER_HOUR) return json({ error: "That's a lot of orders this hour. Try again soon." }, 429);

  const order: Order = {
    id: newId(),
    createdAt: new Date().toISOString(),
    status: "unpaid",
    city,
    place,
    finish: pick(b.finish, ["uncoated", "satin"] as const, "uncoated"),
    ink: pick(b.ink, ["color", "mono"] as const, "color"),
    edge: pick(b.edge, ["bleed", "margin"] as const, "bleed"),
    orientation: pick(b.orientation, ["portrait", "landscape"] as const, "portrait"),
    recycle,
    price: checkout.price,
    design,
    name: clean(b.name, 60),
    email: email.toLowerCase(),
    ipHash: who,
  };
  await saveOrder(order);
  return json({ id: order.id, checkoutUrl: checkout.url }, 201);
}

export async function GET(request: Request): Promise<Response> {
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
