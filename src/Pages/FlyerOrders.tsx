import React, { useCallback, useEffect, useState } from "react";

// Private orders page (samarei.com/flyer-orders, not linked anywhere). Unlocked with the same write key
// as /tv-art. Orders arrive unpaid, turn paid when Whop reports the payment, and Sam moves them along.

type Order = {
  id: string;
  createdAt: string;
  status: "unpaid" | "paid" | "printed" | "posted" | "cancelled";
  city: string;
  place: string;
  finish: string;
  ink: string;
  edge: string;
  orientation: string;
  recycle: string;
  price: number;
  design: string;
  name: string;
  email: string;
};

const KEY_STORE = "tvArtKey";
const NEXT: Record<Order["status"], Order["status"] | null> = {
  unpaid: "paid",
  paid: "printed",
  printed: "posted",
  posted: null,
  cancelled: null,
};
const eyebrow = "text-[11px] uppercase tracking-[0.28em] text-gray-500 font-sans";

function readKey(): string {
  try {
    return localStorage.getItem(KEY_STORE) ?? "";
  } catch {
    return "";
  }
}

export default function FlyerOrders() {
  const [key, setKey] = useState(readKey());
  const [draft, setDraft] = useState("");
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Flyer orders — samarei.com";
  }, []);

  const load = useCallback(async () => {
    if (!key) return;
    setError("");
    const res = await fetch("/api/flyers", { headers: { Authorization: `Bearer ${key}` } });
    if (res.status === 401) {
      setError("That key didn't work.");
      setKey("");
      return;
    }
    setOrders((await res.json()).orders);
  }, [key]);

  useEffect(() => {
    load();
  }, [load]);

  const move = async (id: string, status: Order["status"]) => {
    const res = await fetch("/api/flyers", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? "Couldn't update that order.");
    setOrders((os) => os?.map((o) => (o.id === id ? { ...o, status } : o)) ?? null);
  };

  if (!key) {
    return (
      <form
        className="max-w-md mx-auto px-4 py-24 font-serif"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            localStorage.setItem(KEY_STORE, draft.trim());
          } catch {
            // private window
          }
          setKey(draft.trim());
        }}
      >
        <h1 className="text-4xl italic">Flyer orders</h1>
        <input
          type="password"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write key"
          className="mt-8 w-full border-b border-gray-300 py-2 text-lg focus:outline-none focus:border-black"
        />
        {error && <p className="mt-4 text-red-700">{error}</p>}
        <button className="mt-8 bg-black text-white py-3 px-8 rounded-full">Open</button>
      </form>
    );
  }

  const shown = (orders ?? []).filter((o) => showDone || !["posted", "cancelled"].includes(o.status));
  const counts = (orders ?? []).reduce<Record<string, number>>((m, o) => ((m[o.status] = (m[o.status] ?? 0) + 1), m), {});

  return (
    <div className="max-w-5xl mx-auto px-[5vw] py-16 font-serif text-black">
      <p className={eyebrow}>Samarei · Flyer Service</p>
      <h1 className="mt-4 text-5xl italic">Orders</h1>
      <p className="mt-4 text-gray-600 font-sans text-sm">
        {["unpaid", "paid", "printed", "posted"].map((s) => `${counts[s] ?? 0} ${s}`).join(" · ")}
      </p>
      <label className="mt-6 flex gap-2 items-center text-sm font-sans text-gray-600">
        <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show posted and cancelled
      </label>
      {error && <p className="mt-4 text-red-700">{error}</p>}
      {orders === null && <p className="mt-10 text-gray-500">Loading…</p>}
      {orders && shown.length === 0 && <p className="mt-10 text-gray-500">No open orders.</p>}

      <ul className="mt-10 border-t border-black">
        {shown.map((o) => {
          const next = NEXT[o.status];
          return (
            <li key={o.id} className="py-8 border-b border-gray-200 grid md:grid-cols-[1fr_auto] gap-6">
              <div>
                <p className={eyebrow}>
                  {o.status} · ${o.price} · {new Date(o.createdAt).toLocaleString()}
                </p>
                <p className="mt-2 text-2xl italic">
                  {o.city} · {o.place}
                </p>
                <p className="mt-2 text-sm text-gray-600 font-sans">
                  {o.finish} · {o.ink} · {o.edge} · {o.orientation}
                  {o.recycle !== "none" ? ` · recycle mark on ${o.recycle}` : ""}
                </p>
                <p className="mt-2 text-sm font-sans">
                  <a className="underline" href={o.design} target="_blank" rel="noreferrer">
                    Design
                  </a>{" "}
                  · {o.name || "No name"} ·{" "}
                  <a className="underline" href={`mailto:${o.email}?subject=${encodeURIComponent(`Your flyers in ${o.city}`)}`}>
                    {o.email}
                  </a>
                </p>
              </div>
              <div className="flex md:flex-col gap-3 items-start md:items-end">
                {next && (
                  <button onClick={() => move(o.id, next)} className="bg-black text-white py-2 px-6 rounded-full">
                    Mark {next}
                  </button>
                )}
                {o.status !== "cancelled" && o.status !== "posted" && (
                  <button onClick={() => move(o.id, "cancelled")} className="text-sm text-gray-500 underline font-sans">
                    Cancel
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
