"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/money";
import type { OrderDTO } from "@/lib/domain/types";
import { Badge, Button, EmptyState, Skeleton } from "@/components/ui/primitives";
import { ChevronRightIcon, TruckIcon } from "@/components/icons";

export function statusLabel(s: string): string {
  return s === "shopping" ? "Shopping" : s === "delivering" ? "Delivering" : s === "delivered" ? "Delivered" : "Cancelled";
}
export function statusTone(s: string): "accent" | "soft" | "dark" {
  return s === "delivered" ? "dark" : s === "shopping" || s === "delivering" ? "accent" : "soft";
}

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async (p: number) => {
    setLoading(true); setError("");
    try {
      const res = await fetch(`/api/orders?limit=20&page=${p}`, { credentials: "include" });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.ok) throw new Error(body?.error?.message ?? "Could not load orders");
      setOrders(body.data as OrderDTO[]);
      setTotal(Number(body.meta?.total ?? 0));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load orders"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { const t = setTimeout(() => { void load(page); }, 0); return () => clearTimeout(t); }, [page, load]);

  if (loading && orders.length === 0) return (<div className="mx-auto max-w-4xl px-4 py-10"><Skeleton className="h-10 w-48" /><Skeleton className="mt-6 h-40 w-full" /><Skeleton className="mt-4 h-40 w-full" /></div>);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary"><TruckIcon size={24} /> Your orders</h1>
      {error ? <div className="mt-6"><EmptyState title="Could not load orders" body={error} action={<Button onClick={() => void load(page)}>Try again</Button>} /></div> : null}
      {!error && orders.length === 0 ? (
        <div className="mt-6"><EmptyState title="No orders yet" body="When you place an order it will appear here with live (simulated) tracking." action={<Button onClick={() => router.push("/")}>Browse stores</Button>} /></div>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5 transition-shadow hover:shadow-md">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"><TruckIcon size={22} /></div>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-bold text-text-primary">{o.storeName} <Badge tone={statusTone(o.status)}>{statusLabel(o.status)}</Badge>{o.isPriority ? <Badge tone="accent">Priority</Badge> : null}</p>
                  <p className="mt-0.5 truncate text-sm text-text-secondary">{o.items.map((i) => i.name).join(", ")}</p>
                  <p className="mt-0.5 text-xs text-text-muted">{new Date(o.createdAt).toLocaleString()} · {o.deliveryWindow}</p>
                </div>
                <p className="font-bold">{formatPrice(o.totalCents)}</p>
                <ChevronRightIcon size={18} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {total > 20 ? (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
          <span className="text-sm text-text-secondary">Page {page}</span>
          <Button variant="secondary" size="sm" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      ) : null}
    </div>
  );
}
