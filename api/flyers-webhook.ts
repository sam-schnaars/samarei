// Whop calls this when a flyer checkout is paid (event payment.succeeded), so orders mark themselves paid.
//
// Set up once in Whop (Developer → Webhooks): URL https://samarei.com/api/flyers-webhook, event
// payment.succeeded. Put the webhook secret it shows (ws_…) in Vercel as WHOP_WEBHOOK_SECRET.
//
// Whop signs Standard-Webhooks style: HMAC-SHA256 over "<webhook-id>.<webhook-timestamp>.<raw body>",
// keyed with the whole ws_ secret as UTF-8, base64, sent as "v1,<sig>" in webhook-signature.
// The payment is matched to the newest unpaid order with the same email and price.
import { createHmac, timingSafeEqual } from "node:crypto";
import { json } from "./_lib/art.js";
import { allOrders, saveOrder } from "./_lib/flyers.js";

const TOLERANCE_S = 5 * 60;

function verified(request: Request, raw: string): boolean {
  const secret = process.env.WHOP_WEBHOOK_SECRET;
  const id = request.headers.get("webhook-id");
  const ts = request.headers.get("webhook-timestamp");
  const sigHeader = request.headers.get("webhook-signature");
  if (!secret || !id || !ts || !sigHeader) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > TOLERANCE_S) return false;
  const expected = Buffer.from(createHmac("sha256", Buffer.from(secret, "utf8")).update(`${id}.${ts}.${raw}`).digest("base64"));
  return sigHeader.split(" ").some((part) => {
    const sig = Buffer.from(part.startsWith("v1,") ? part.slice(3) : "");
    return sig.length === expected.length && timingSafeEqual(sig, expected);
  });
}

type Payment = {
  id?: string;
  total?: number;
  subtotal?: number;
  final_amount?: number;
  email?: string;
  user?: { email?: string };
  member?: { email?: string };
  billing_address?: { email?: string };
};

export async function POST(request: Request): Promise<Response> {
  const raw = await request.text();
  if (!verified(request, raw)) return json({ error: "bad signature" }, 401);

  let event: { type?: string; data?: Payment };
  try {
    event = JSON.parse(raw);
  } catch {
    return json({ error: "bad body" }, 400);
  }
  if (event.type !== "payment.succeeded" || !event.data) return json({ ok: true, ignored: event.type });

  const p = event.data;
  const email = (p.user?.email ?? p.email ?? p.member?.email ?? p.billing_address?.email ?? "").toLowerCase();
  const amount = p.total ?? p.final_amount ?? p.subtotal;
  const orders = await allOrders();
  if (p.id && orders.some((o) => o.paymentId === p.id)) return json({ ok: true, duplicate: true });

  const match = orders.find(
    (o) => o.status === "unpaid" && o.email === email && (amount === undefined || Math.abs(o.price - amount) < 0.01),
  );
  if (!match) return json({ ok: true, matched: false });

  const now = new Date().toISOString();
  await saveOrder({ ...match, status: "paid", paidAt: now, updatedAt: now, paymentId: p.id });
  return json({ ok: true, matched: match.id });
}
