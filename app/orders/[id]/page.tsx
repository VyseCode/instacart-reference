"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiGet, apiPost } from "@/lib/api-client";
import { formatPrice } from "@/lib/money";
import type { OrderDTO } from "@/lib/domain/types";
import { useCart } from "@/components/CartContext";
import { Badge, Button, EmptyState, Skeleton, Stars, Textarea } from "@/components/ui/primitives";
import { CheckIcon, ClockIcon, StarIcon, TruckIcon } from "@/components/icons";
import { statusLabel, statusTone } from "../page";

const STEPS = ["shopping", "delivering", "delivered"] as const;

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast, setDrawerOpen } = useCart();
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [ratingBusy, setRatingBusy] = useState(false);
  const [reorderBusy, setReorderBusy] = useState(false);

  const load = useCallback(async () => {
    try { setOrder(await apiGet<OrderDTO>(`/api/orders/${params.id}`)); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Order not found"); }
    finally { setLoading(false); }
  }, [params.id]);

  useEffect(() => { const t = setTimeout(() => { void load(); }, 0); return () => clearTimeout(t); }, [load]);

  useEffect(() => {
    if (!order || order.status === "delivered" || order.status === "cancelled") return;
    const t = setInterval(() => { void load(); }, 15000);
    return () => clearInterval(t);
  }, [order?.status, load, order]);

  async function doReorder() {
    if (!order) return;
    setReorderBusy(true);
    try {
      const res = await apiPost<{ added: number; skipped: number }>(`/api/orders/${order.id}/reorder`, {});
      showToast(res.added > 0 ? `Added ${res.added} item(s) to your cart` : "Nothing could be added — items may be out of stock");
      if (res.added > 0) setDrawerOpen(true);
    } catch (e) { showToast(e instanceof Error ? e.message : "Reorder failed"); }
    finally { setReorderBusy(false); }
  }

  async function submitRating() {
    if (!order || rating === 0) { showToast("Pick a star rating first"); return; }
    setRatingBusy(true);
    try {
      const updated = await apiPost<OrderDTO>(`/api/orders/${order.id}/rate`, { rating, comment });
      setOrder(updated);
      showToast("Thanks for rating your order");
    } catch (e) { showToast(e instanceof Error ? e.message : "Could not save rating"); }
    finally { setRatingBusy(false); }
  }

  if (loading) return (<div className="mx-auto max-w-4xl px-4 py-10"><Skeleton className="h-10 w-64" /><Skeleton className="mt-6 h-72 w-full" /></div>);
  if (error || !order) return (<div className="mx-auto max-w-3xl px-4 py-10"><EmptyState title="Order not found" body={error || "This order does not exist or is not yours."} action={<Button onClick={() => router.push("/orders")}>Back to orders</Button>} /></div>);

  const stepIdx = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/orders" className="text-sm font-medium text-accent hover:underline">← All orders</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-text-primary">{order.storeName}</h1>
        <Badge tone={statusTone(order.status)}>{statusLabel(order.status)}</Badge>
        {order.isPriority ? <Badge tone="accent">Priority delivery</Badge> : null}
      </div>
      <p className="mt-1 text-sm text-text-secondary">{new Date(order.createdAt).toLocaleString()} · {order.deliveryWindow} · {order.addressLabel}</p>

      <section className="mt-6 rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5" aria-label="Delivery progress">
        <h2 className="flex items-center gap-2 font-bold"><TruckIcon size={18} /> Tracking (simulated)</h2>
        <ol className="mt-4 flex items-center">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 items-center last:flex-none">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${stepIdx >= i ? "bg-accent text-white" : "bg-bg-panel text-text-muted"}`} aria-current={order.status === s ? "step" : undefined}>
                {stepIdx > i ? <CheckIcon size={16} /> : i + 1}
              </span>
              <span className={`ml-2 text-sm font-medium ${stepIdx >= i ? "text-text-primary" : "text-text-muted"}`}>{statusLabel(s)}</span>
              {i < STEPS.length - 1 ? <span className={`mx-3 h-0.5 flex-1 ${stepIdx > i ? "bg-accent" : "bg-border-subtle"}`} aria-hidden /> : null}
            </li>
          ))}
        </ol>
        <p className="mt-3 flex items-center gap-2 text-sm text-text-secondary"><ClockIcon size={16} /> {order.status === "delivered" ? "Delivered — enjoy!" : order.status === "delivering" ? "Your shopper is on the way (simulated)." : "Your shopper is picking items (simulated). This page refreshes automatically."}</p>
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
        <section className="rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5" aria-label="Order items">
          <h2 className="font-bold">Items</h2>
          <ul className="mt-3 divide-y divide-border-subtle">
            {order.items.map((it, idx) => (
              <li key={`${it.productId ?? it.name}-${idx}`} className="flex justify-between gap-3 py-3 text-sm">
                <span><span className="font-medium">{it.name}</span>{it.brand ? <span className="text-text-muted"> · {it.brand}</span> : null}<span className="block text-xs text-text-muted">Qty {it.quantity} × {formatPrice(it.unitPriceCents)} · If out: {it.substitutionPref}</span></span>
                <span className="font-medium">{formatPrice(it.lineTotalCents)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button loading={reorderBusy} onClick={() => void doReorder()}>Reorder items</Button>
            <Link href="/" className="inline-flex h-11 items-center rounded-[var(--radius-pill)] px-5 text-sm font-semibold text-accent hover:bg-accent-soft">Continue shopping</Link>
          </div>
        </section>

        <aside className="h-fit rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5" aria-label="Order totals">
          <h2 className="font-bold">Summary</h2>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-text-secondary">Subtotal</dt><dd>{formatPrice(order.subtotalCents)}</dd></div>
            <div className="flex justify-between"><dt className="text-text-secondary">Delivery fee</dt><dd>{order.deliveryFeeCents === 0 ? "Free" : formatPrice(order.deliveryFeeCents)}</dd></div>
            <div className="flex justify-between"><dt className="text-text-secondary">Service fee</dt><dd>{formatPrice(order.serviceFeeCents)}</dd></div>
            {order.priorityFeeCents > 0 ? <div className="flex justify-between"><dt className="text-text-secondary">Priority</dt><dd>{formatPrice(order.priorityFeeCents)}</dd></div> : null}
            <div className="flex justify-between"><dt className="text-text-secondary">Tax</dt><dd>{formatPrice(order.taxCents)}</dd></div>
            <div className="flex justify-between"><dt className="text-text-secondary">Tip</dt><dd>{formatPrice(order.tipCents)}</dd></div>
            <div className="flex justify-between border-t border-border-subtle pt-2 font-bold"><dt>Total</dt><dd>{formatPrice(order.totalCents)}</dd></div>
            <p className="pt-1 text-xs text-text-muted">Paid (simulated) with test card •••• {order.paymentLast4}</p>
          </dl>
          <div className="mt-5 border-t border-border-subtle pt-4">
            <h3 className="text-sm font-bold">Rate this order</h3>
            {order.rating !== null ? (
              <div className="mt-2"><Stars value={order.rating} size={18} /><p className="mt-1 text-sm text-text-secondary">{order.ratingComment || "No comment."}</p></div>
            ) : (
              <div className="mt-2">
                <div className="flex gap-1" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="rounded-full p-1 hover:bg-bg-hover cursor-pointer text-star"><StarIcon size={26} filled={rating >= n} /></button>
                  ))}
                </div>
                <label className="sr-only" htmlFor="rating-comment">Rating comment</label>
                <Textarea id="rating-comment" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was your delivery? (optional)" className="mt-2" rows={2} />
                <Button size="sm" className="mt-2" loading={ratingBusy} onClick={() => void submitRating()}>Submit rating</Button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
