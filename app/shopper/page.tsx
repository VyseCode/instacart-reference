"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiPatch } from "@/lib/api-client";
import { formatPrice } from "@/lib/money";
import type { OrderDTO } from "@/lib/domain/types";
import { useCart } from "@/components/CartContext";
import { Badge, Button, EmptyState, Skeleton } from "@/components/ui/primitives";
import { TruckIcon } from "@/components/icons";
import { statusLabel, statusTone } from "../orders/page";

export default function ShopperPage() {
  const { showToast } = useCart();
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setOrders(await apiGet<OrderDTO[]>("/api/shopper/orders?limit=30")); }
    catch (e) { setError(e instanceof Error ? e.message : "Shopper access required"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const t = setTimeout(() => { void load(); }, 0); return () => clearTimeout(t); }, [load]);

  async function advance(order: OrderDTO) {
    const next = order.status === "shopping" ? "delivering" : "delivered";
    setBusyId(order.id);
    try { await apiPatch(`/api/shopper/orders/${order.id}`, { status: next }); await load(); showToast(`Order moved to ${statusLabel(next)}`); }
    catch (e) { showToast(e instanceof Error ? e.message : "Could not advance order"); }
    finally { setBusyId(null); }
  }

  if (loading) return (<div className="mx-auto max-w-4xl px-4 py-10"><Skeleton className="h-10 w-64" /><Skeleton className="mt-6 h-64 w-full" /></div>);
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><TruckIcon size={24} /> Shopper queue <Badge tone="soft">Simulated</Badge></h1>
      <p className="mt-1 text-sm text-text-secondary">Active orders across stores. Advance each order as you shop and deliver (simulated — no real shoppers).</p>
      {error ? <div className="mt-6"><EmptyState title="Shopper access required" body={error} action={<Link href="/login" className="inline-flex h-11 items-center rounded-[var(--radius-pill)] bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover">Log in as shopper</Link>} /></div> : null}
      {!error && orders.length === 0 ? <div className="mt-6"><EmptyState title="Queue is clear" body="No active orders right now. Place an order as a customer to see it here." /></div> : null}
      <ul className="mt-6 flex flex-col gap-4">
        {orders.map((o) => (
          <li key={o.id} className="rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex flex-wrap items-center gap-2 font-bold">{o.storeName} <Badge tone={statusTone(o.status)}>{statusLabel(o.status)}</Badge>{o.isPriority ? <Badge tone="accent">Priority</Badge> : null}</p>
              <p className="font-bold">{formatPrice(o.totalCents)}</p>
            </div>
            <p className="mt-1 text-sm text-text-secondary">{o.deliveryWindow} · {o.addressLabel}</p>
            <ul className="mt-2 text-sm text-text-secondary">
              {o.items.map((it, i) => (<li key={i}>{it.name} ×{it.quantity} <span className="text-text-muted">(if out: {it.substitutionPref})</span></li>))}
            </ul>
            <div className="mt-3 flex gap-2">
              <Button size="sm" loading={busyId === o.id} onClick={() => void advance(o)}>{o.status === "shopping" ? "Start delivering" : "Mark delivered"}</Button>
              <Link href={`/orders/${o.id}`} className="inline-flex h-9 items-center rounded-[var(--radius-pill)] px-4 text-sm font-semibold text-accent hover:bg-accent-soft">View order</Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
