"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiPatch } from "@/lib/api-client";
import { formatPrice } from "@/lib/money";
import { useCart } from "./CartContext";
import { Button, EmptyState, QtyStepper, Select } from "@/components/ui/primitives";
import { CartIcon, XIcon, ZapIcon } from "@/components/icons";

export default function CartDrawer() {
  const router = useRouter();
  const { cart, drawerOpen, setDrawerOpen, patchItem, refresh, showToast } = useCart();
  const [budgetInput, setBudgetInput] = useState("");
  const [savingBudget, setSavingBudget] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") setDrawerOpen(false); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen, setDrawerOpen]);

  if (!drawerOpen) return null;
  const items = cart?.items ?? [];
  const subtotal = cart?.subtotalCents ?? 0;
  const budget = cart?.budgetCents ?? null;
  const remaining = budget === null ? null : budget - subtotal;

  async function saveBudget() {
    setSavingBudget(true);
    try {
      const val = budgetInput.trim() === "" ? null : Math.round(parseFloat(budgetInput) * 100);
      if (val !== null && (Number.isNaN(val) || val < 0)) { showToast("Enter a valid budget amount"); return; }
      await apiPatch("/api/cart/budget", { budgetCents: val });
      await refresh();
      showToast(val === null ? "Budget cleared" : "Budget saved");
    } catch (e) { showToast(e instanceof Error ? e.message : "Could not save budget"); }
    finally { setSavingBudget(false); }
  }

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <button type="button" aria-label="Close cart" className="absolute inset-0 bg-black/40 cursor-pointer" onClick={() => setDrawerOpen(false)} />
      <aside className="animate-slide-in absolute right-0 top-0 flex h-full w-full max-w-[420px] flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-text-primary">Your cart</h2>
            {cart?.storeName ? <p className="text-sm text-text-secondary">{cart.storeName}</p> : <p className="text-sm text-text-muted">No store selected yet</p>}
          </div>
          <button type="button" aria-label="Close cart" onClick={() => setDrawerOpen(false)} className="rounded-full p-2 hover:bg-bg-hover cursor-pointer"><XIcon size={20} /></button>
        </div>
        {items.length === 0 ? (
          <div className="flex-1 overflow-y-auto p-5">
            <EmptyState title="Your cart is empty" body="Add items from any store and they will show up here. Carts are kept per store, just like the real thing." action={<Button onClick={() => { setDrawerOpen(false); router.push("/"); }}>Browse stores</Button>} />
          </div>
        ) : (
          <>
            <div className="border-b border-border-subtle px-5 py-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-text-primary"><ZapIcon size={16} /> Budget tracker</p>
              {budget !== null ? (
                <div className="mt-2">
                  <div className="h-2.5 overflow-hidden rounded-full bg-bg-hover" role="progressbar" aria-valuenow={Math.min(100, Math.round((subtotal / Math.max(1, budget)) * 100))} aria-valuemin={0} aria-valuemax={100} aria-label="Budget used">
                    <div className={`h-full rounded-full ${remaining !== null && remaining < 0 ? "bg-danger" : "bg-accent"}`} style={{ width: `${Math.min(100, (subtotal / Math.max(1, budget)) * 100)}%` }} />
                  </div>
                  <p className={`mt-1.5 text-xs ${remaining !== null && remaining < 0 ? "font-semibold text-danger" : "text-text-secondary"}`}>
                    {remaining !== null && remaining < 0 ? `${formatPrice(-remaining)} over your ${formatPrice(budget)} budget` : `${formatPrice(remaining ?? 0)} left of your ${formatPrice(budget)} budget`}
                  </p>
                </div>
              ) : <p className="mt-1 text-xs text-text-muted">Set a budget to track spending on this order.</p>}
              <div className="mt-2 flex gap-2">
                <label className="sr-only" htmlFor="cart-budget">Budget in dollars</label>
                <input id="cart-budget" inputMode="decimal" placeholder="e.g. 60" value={budgetInput} onChange={(e) => setBudgetInput(e.target.value)} className="h-9 w-full rounded-[var(--radius-md)] border border-border-subtle bg-bg-input px-3 text-sm" />
                <Button size="sm" loading={savingBudget} onClick={saveBudget}>Save</Button>
              </div>
            </div>
            <ul className="flex-1 divide-y divide-border-subtle overflow-y-auto px-5">
              {items.map((it) => (
                <li key={it.productId} className="flex gap-3 py-4">
                  <div className="h-16 w-16 shrink-0 rounded-[var(--radius-md)]" style={{ background: `linear-gradient(135deg, hsl(${it.hue} 65% 84%), hsl(${it.hue2} 60% 70%))` }} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-text-primary">{it.name}</p>
                    {it.brand ? <p className="text-xs text-text-muted">{it.brand}</p> : null}
                    <p className="mt-0.5 text-sm text-text-secondary">{formatPrice(it.unitPriceCents)} each</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <QtyStepper small quantity={it.quantity} max={it.stock} onChange={(q) => { void patchItem(it.productId, { quantity: q }).catch((e) => showToast(e instanceof Error ? e.message : "Update failed")); }} />
                      <label className="sr-only" htmlFor={`sub-${it.productId}`}>Substitution preference for {it.name}</label>
                      <Select id={`sub-${it.productId}`} value={it.substitutionPref} onChange={(e) => { void patchItem(it.productId, { substitutionPref: e.target.value }).catch(() => showToast("Could not update preference")); }} className="h-9 w-auto text-xs">
                        <option value="replace">Replace if out</option>
                        <option value="refund">Refund if out</option>
                        <option value="ask">Ask me (simulated)</option>
                      </Select>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-text-primary">{formatPrice(it.lineTotalCents)}</p>
                </li>
              ))}
            </ul>
            <div className="border-t border-border-subtle px-5 py-4">
              <div className="flex items-center justify-between text-sm"><span className="text-text-secondary">Subtotal</span><span className="font-bold text-text-primary">{formatPrice(subtotal)}</span></div>
              <p className="mt-1 text-xs text-text-muted">Delivery fee, service fee, tax and tip calculated at checkout.</p>
              <Button className="mt-3 w-full" size="lg" onClick={() => { setDrawerOpen(false); router.push("/checkout"); }}>
                <CartIcon size={18} /> Go to checkout
              </Button>
              <Link href="/cart" onClick={() => setDrawerOpen(false)} className="mt-2 block text-center text-sm font-medium text-accent hover:underline">View full cart page</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
