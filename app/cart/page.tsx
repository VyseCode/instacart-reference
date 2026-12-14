"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiDelete, apiPatch } from "@/lib/api-client";
import { formatPrice } from "@/lib/money";
import { useCart } from "@/components/CartContext";
import { Button, EmptyState, QtyStepper, Select, Skeleton } from "@/components/ui/primitives";
import { TrashIcon } from "@/components/icons";

export default function CartPage() {
  const router = useRouter();
  const { cart, refresh, patchItem, showToast } = useCart();
  const [loading, setLoading] = useState(true);
  const [budgetInput, setBudgetInput] = useState("");

  useEffect(() => { const t = setTimeout(() => { void refresh().finally(() => setLoading(false)); }, 0); return () => clearTimeout(t); }, [refresh]);

  async function removeItem(productId: string) {
    try { await apiDelete("/api/cart/items", ); } catch { /* fallback below */ }
    try {
      const res = await fetch("/api/cart/items", { method: "DELETE", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId }) });
      if (!res.ok) throw new Error("Could not remove item");
      await refresh(); showToast("Removed from cart");
    } catch (e) { showToast(e instanceof Error ? e.message : "Remove failed"); }
  }
  async function clearAll() {
    try { await fetch("/api/cart", { method: "DELETE", credentials: "include" }); await refresh(); showToast("Cart cleared"); }
    catch { showToast("Could not clear cart"); }
  }
  async function saveBudget() {
    try {
      const val = budgetInput.trim() === "" ? null : Math.round(parseFloat(budgetInput) * 100);
      await apiPatch("/api/cart/budget", { budgetCents: val });
      await refresh(); showToast("Budget updated");
    } catch (e) { showToast(e instanceof Error ? e.message : "Could not save budget"); }
  }

  if (loading) return (<div className="mx-auto max-w-4xl px-4 py-10"><Skeleton className="h-10 w-48" /><Skeleton className="mt-6 h-64 w-full" /></div>);
  const items = cart?.items ?? [];
  if (items.length === 0) {
    return (<div className="mx-auto max-w-4xl px-4 py-10"><h1 className="text-2xl font-bold">Your cart</h1><div className="mt-6"><EmptyState title="Your cart is empty" body="Browse stores and add items — carts are kept per store." action={<Button onClick={() => router.push("/")}>Browse stores</Button>} /></div></div>);
  }
  const budget = cart?.budgetCents ?? null;
  const remaining = budget === null ? null : budget - (cart?.subtotalCents ?? 0);
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-text-primary">Your cart</h1>{cart?.storeName ? <p className="text-sm text-text-secondary">From {cart.storeName}</p> : null}</div>
        <Button variant="ghost" size="sm" onClick={() => void clearAll()}>Clear cart</Button>
      </div>
      <div className="mt-6 rounded-[var(--radius-lg)] border border-border-subtle bg-bg-panel p-5">
        <p className="text-sm font-semibold">Budget tracker</p>
        {budget !== null ? (
          <div className="mt-2">
            <div className="h-2.5 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={Math.min(100, Math.round(((cart?.subtotalCents ?? 0) / Math.max(1, budget)) * 100))} aria-valuemin={0} aria-valuemax={100} aria-label="Budget used">
              <div className={`h-full ${remaining !== null && remaining < 0 ? "bg-danger" : "bg-accent"}`} style={{ width: `${Math.min(100, ((cart?.subtotalCents ?? 0) / Math.max(1, budget)) * 100)}%` }} />
            </div>
            <p className={`mt-1.5 text-xs ${remaining !== null && remaining < 0 ? "font-semibold text-danger" : "text-text-secondary"}`}>{remaining !== null && remaining < 0 ? `${formatPrice(-remaining)} over budget` : `${formatPrice(remaining ?? 0)} remaining of ${formatPrice(budget)}`}</p>
          </div>
        ) : <p className="mt-1 text-xs text-text-muted">No budget set for this order.</p>}
        <div className="mt-3 flex gap-2">
          <label className="sr-only" htmlFor="page-budget">Budget in dollars</label>
          <input id="page-budget" inputMode="decimal" placeholder="Budget in dollars (blank clears)" value={budgetInput} onChange={(e) => setBudgetInput(e.target.value)} className="h-10 w-full max-w-xs rounded-[var(--radius-md)] border border-border-subtle bg-white px-3 text-sm" />
          <Button size="sm" onClick={() => void saveBudget()}>Save budget</Button>
        </div>
      </div>
      <ul className="mt-6 divide-y divide-border-subtle rounded-[var(--radius-lg)] border border-border-subtle bg-white px-5">
        {items.map((it) => (
          <li key={it.productId} className="flex flex-wrap items-center gap-4 py-4">
            <div className="h-16 w-16 shrink-0 rounded-[var(--radius-md)]" style={{ background: `linear-gradient(135deg, hsl(${it.hue} 65% 84%), hsl(${it.hue2} 60% 70%))` }} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-text-primary">{it.name}</p>
              {it.brand ? <p className="text-xs text-text-muted">{it.brand}</p> : null}
              <p className="text-sm text-text-secondary">{formatPrice(it.unitPriceCents)} each</p>
              <label className="mt-2 block text-xs font-medium text-text-secondary" htmlFor={`page-sub-${it.productId}`}>If out of stock</label>
              <Select id={`page-sub-${it.productId}`} value={it.substitutionPref} onChange={(e) => { void patchItem(it.productId, { substitutionPref: e.target.value }).catch(() => showToast("Could not update")); }} className="mt-1 h-9 w-auto text-xs">
                <option value="replace">Replace with similar</option>
                <option value="refund">Refund this item</option>
                <option value="ask">Ask me (simulated)</option>
              </Select>
            </div>
            <QtyStepper quantity={it.quantity} max={it.stock} onChange={(q) => { void patchItem(it.productId, { quantity: q }).catch((e) => showToast(e instanceof Error ? e.message : "Update failed")); }} />
            <p className="w-20 text-right font-bold">{formatPrice(it.lineTotalCents)}</p>
            <button type="button" aria-label={`Remove ${it.name}`} onClick={() => void removeItem(it.productId)} className="rounded-full p-2 hover:bg-bg-hover cursor-pointer"><TrashIcon size={18} /></button>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5">
        <p className="text-lg">Subtotal <span className="font-bold">{formatPrice(cart?.subtotalCents ?? 0)}</span></p>
        <div className="flex gap-3">
          <Link href="/" className="inline-flex h-11 items-center rounded-[var(--radius-pill)] px-5 text-sm font-semibold text-accent hover:bg-accent-soft">Continue shopping</Link>
          <Button size="lg" onClick={() => router.push("/checkout")}>Go to checkout</Button>
        </div>
      </div>
    </div>
  );
}
