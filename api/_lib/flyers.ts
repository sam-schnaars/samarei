// Flyer orders (samarei.com/flyers). Each order is one JSON file in the tv-art Blob store at
// flyers/<id>.json; the id carries 8 random bytes so the public blob URL can't be guessed.
import { list, put } from "@vercel/blob";
import { randomBytes } from "node:crypto";

export const CITIES = ["Berkeley", "San Francisco", "Stanford", "San José"] as const;
export const STATUSES = ["unpaid", "paid", "printed", "posted", "cancelled"] as const;
export type Status = (typeof STATUSES)[number];

/** Whop checkout links, made once with the Whop API. Each returns the buyer to samarei.com/flyers?paid=1. */
export const CHECKOUT = {
  plain: { price: 100, url: "https://whop.com/checkout/ch_CfgWkerqrygkCEs/" },
  recycle: { price: 100.5, url: "https://whop.com/checkout/ch_qGiM95YLN5LqXB0/" },
};

export type Order = {
  id: string;
  createdAt: string;
  status: Status;
  city: (typeof CITIES)[number];
  place: string;
  finish: string;
  ink: string;
  edge: string;
  orientation: string;
  recycle: "none" | "front" | "back";
  price: number;
  design: string;
  name: string;
  email: string;
  ipHash: string;
  paidAt?: string;
  paymentId?: string;
  updatedAt?: string;
};

export function newId(): string {
  return `${Date.now().toString(36)}-${randomBytes(8).toString("hex")}`;
}

export function validOrderId(id: string): boolean {
  return /^[a-z0-9]+-[a-f0-9]{16}$/.test(id);
}

export async function saveOrder(order: Order): Promise<void> {
  await put(`flyers/${order.id}.json`, JSON.stringify(order), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

export async function allOrders(): Promise<Order[]> {
  const blobs = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: "flyers/", cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const orders = await Promise.all(
    blobs.map(async (b) => {
      const res = await fetch(`${b.url}?v=${Date.parse(b.uploadedAt.toString()) || Date.now()}`, { cache: "no-store" });
      return res.ok ? ((await res.json()) as Order) : null;
    }),
  );
  return orders.filter((o): o is Order => o !== null).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
