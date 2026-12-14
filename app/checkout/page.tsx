"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiGet, apiPost } from "@/lib/api-client";
import { formatPrice, PRIORITY_FEE_CENTS, SERVICE_FEE_CENTS, taxCents } from "@/lib/money";
import type { OrderDTO, StoreDTO } from "@/lib/domain/types";
import { useCart } from "@/components/CartContext";
import { Badge, Button, EmptyState, Field, Input, Select, Skeleton } from "@/components/ui/primitives";
import { ShieldIcon, TruckIcon, ZapIcon } from "@/components/icons";

interface AddressLite { id: string; label: string; street: string; apt: string; city: string; state: string; zip: string; isDefault: boolean; }
interface WindowSlot { label: string; available: boolean; isPriority: boolean; }

const TEST_CARDS = [
  { last4: "4242", label: "Visa •••• 4242 (test)" },
  { last4: "1881", label: "Mastercard •••• 1881 (test)" },
  { last4: "0005", label: "Amex •••• 0005 (test)" },
];
const TIP_OPTIONS = [0, 200, 400, 600, 1000];

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, refresh, showToast } = useCart();
  const [addresses, setAddresses] = useState<AddressLite[]>([]);
  const [addressId, setAddressId] = useState("");
  const [windows, setWindows] = useState<WindowSlot[]>([]);
  const [windowLabel, setWindowLabel] = useState("");
  const [tip, setTip] = useState(400);
  const [customTip, setCustomTip] = useState("");
  const [isPriority, setIsPriority] = useState(false);
  const [card, setCard] = useState(TEST_CARDS[0].last4);
  const [store, setStore] = useState<StoreDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      await refresh();
      const addrs = await apiGet<AddressLite[]>("/api/addresses").catch(() => [] as AddressLite[]);
      setAddresses(addrs);
      const def = addrs.find((a) => a.isDefault) ?? addrs[0];
      if (def) setAddressId(def.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load checkout"); }
    finally { setLoading(false); }
  }, [refresh]);

  useEffect(() => { const t = setTimeout(() => { void load(); }, 0); return () => clearTimeout(t); }, [load]);

  useEffect(() => {
    if (!cart?.storeId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiGet<{ windows: WindowSlot[]; priorityFeeCents: number }>(`/api/checkout/windows?storeId=${cart.storeId}`);
        if (cancelled) return;
        setWindows(res.windows);
        const first = res.windows.find((w) => w.available);
        if (first) setWindowLabel(first.label);
        const s = await apiGet<StoreDTO>(`/api/stores/${cart.storeId}`).catch(() => null);
        if (!cancelled && s) setStore(s);
      } catch { /* windows load failure surfaces at place-order */ }
    })();
    return () => { cancelled = true; };
  }, [cart?.storeId]);

  const effectiveTip = customTip.trim() === "" ? tip : Math.max(0, Math.round(parseFloat(customTip || "0") * 100) || 0);
  const subtotal = cart?.subtotalCents ?? 0;
  const deliveryFee = store?.deliveryFeeCents ?? 0;
  const priorityFee = isPriority ? PRIORITY_FEE_CENTS : 0;
  const tax = taxCents(subtotal);
  const total = subtotal + deliveryFee + SERVICE_FEE_CENTS + priorityFee + tax + effectiveTip;
  const belowMin = store ? subtotal < store.minimumCents : false;
  const budget = cart?.budgetCents ?? null;

  const summary = useMemo(() => ({ subtotal, deliveryFee, priorityFee, tax, total }), [subtotal, deliveryFee, priorityFee, tax, total]);

  async function placeOrder() {
    setError("");
    if (!windowLabel) { setError("Please choose a delivery window."); return; }
    if (addresses.length > 0 && !addressId) { setError("Please choose a delivery address."); return; }
    setPlacing(true);
    try {
      const order = await apiPost<OrderDTO>("/api/orders", {
        addressId: addressId || undefined,
        deliveryWindow: windowLabel,
        tipCents: effectiveTip,
        isPriority,
        paymentLast4: card,
      });
      await refresh();
      showToast("Order placed (simulated)");
      router.push(`/orders/${order.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not place order");
    } finally { setPlacing(false); }
  }

  if (loading) return (<div className="mx-auto max-w-5xl px-4 py-10"><Skeleton className="h-10 w-56" /><Skeleton className="mt-6 h-96 w-full" /></div>);
  if (!cart || cart.items.length === 0) {
    return (<div className="mx-auto max-w-3xl px-4 py-10"><h1 className="text-2xl font-bold">Checkout</h1><div className="mt-6"><EmptyState title="Your cart is empty" body="Add items from a store before checking out." action={<Button onClick={() => router.push("/")}>Browse stores</Button>} /></div></div>);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-text-primary">Checkout</h1>
      <p className="mt-1 flex items-center gap-2 text-sm text-text-secondary"><ShieldIcon size={16} /> Simulated checkout — test cards only, no real charges.</p>
      {error ? <p role="alert" className="mt-4 rounded-[var(--radius-md)] bg-red-50 px-4 py-3 text-sm font-medium text-danger">{error}</p> : null}
      {belowMin && store ? <p role="alert" className="mt-4 rounded-[var(--radius-md)] bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">This store has a {formatPrice(store.minimumCents)} minimum. Your subtotal is {formatPrice(subtotal)} — add {formatPrice(store.minimumCents - subtotal)} more.</p> : null}
      {budget !== null && subtotal > budget ? <p role="alert" className="mt-4 rounded-[var(--radius-md)] bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">You are {formatPrice(subtotal - budget)} over your {formatPrice(budget)} budget for this order.</p> : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-6">
          <section className="rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5" aria-labelledby="addr-heading">
            <h2 id="addr-heading" className="font-bold">Delivery address</h2>
            {addresses.length === 0 ? (
              <p className="mt-2 text-sm text-text-secondary">No address saved yet. <Link href="/account/addresses" className="font-semibold text-accent hover:underline">Add an address</Link> — checkout will use it automatically.</p>
            ) : (
              <div className="mt-3">
                <Field label="Deliver to" htmlFor="checkout-address">
                  <Select id="checkout-address" value={addressId} onChange={(e) => setAddressId(e.target.value)}>
                    {addresses.map((a) => (<option key={a.id} value={a.id}>{a.label} — {a.street}{a.apt ? ` ${a.apt}` : ""}, {a.city}, {a.state} {a.zip}{a.isDefault ? " (default)" : ""}</option>))}
                  </Select>
                </Field>
                <Link href="/account/addresses" className="mt-2 inline-block text-sm font-medium text-accent hover:underline">Manage addresses</Link>
              </div>
            )}
          </section>

          <section className="rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5" aria-labelledby="window-heading">
            <h2 id="window-heading" className="flex items-center gap-2 font-bold"><TruckIcon size={18} /> Delivery window</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Delivery windows">
              {windows.map((w) => (
                <button key={w.label} type="button" role="radio" aria-checked={windowLabel === w.label} disabled={!w.available} onClick={() => setWindowLabel(w.label)} className={`rounded-[var(--radius-md)] border px-3 py-3 text-left text-sm cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${windowLabel === w.label ? "border-accent bg-accent-soft font-semibold" : "border-border-subtle hover:bg-bg-hover"}`}>
                  {w.label}
                  {w.isPriority ? <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-accent"><ZapIcon size={12} /> Priority available</span> : null}
                  {!w.available ? <span className="mt-1 block text-xs text-text-muted">Unavailable</span> : null}
                </button>
              ))}
            </div>
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-border-subtle bg-bg-panel p-4">
              <input type="checkbox" checked={isPriority} onChange={(e) => setIsPriority(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[#0aad0a]" />
              <span>
                <span className="flex items-center gap-2 text-sm font-bold"><ZapIcon size={16} /> Priority delivery <Badge tone="accent">+{formatPrice(PRIORITY_FEE_CENTS)}</Badge></span>
                <span className="mt-0.5 block text-xs text-text-secondary">Simulated upsell: your shopper starts right away and the order is flagged priority. Fee is added server-side.</span>
              </span>
            </label>
          </section>

          <section className="rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5" aria-labelledby="tip-heading">
            <h2 id="tip-heading" className="font-bold">Tip your shopper</h2>
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Tip amount">
              {TIP_OPTIONS.map((t) => (
                <button key={t} type="button" role="radio" aria-checked={effectiveTip === t && customTip.trim() === ""} onClick={() => { setTip(t); setCustomTip(""); }} className={`rounded-[var(--radius-pill)] px-4 py-2 text-sm font-semibold cursor-pointer ${effectiveTip === t && customTip.trim() === "" ? "bg-accent text-white" : "bg-bg-panel hover:bg-bg-hover"}`}>{t === 0 ? "No tip" : formatPrice(t)}</button>
              ))}
            </div>
            <div className="mt-3 max-w-xs">
              <Field label="Custom tip ($)" htmlFor="custom-tip" hint="Leave blank to use a preset above.">
                <Input id="custom-tip" inputMode="decimal" placeholder="e.g. 5.00" value={customTip} onChange={(e) => setCustomTip(e.target.value)} />
              </Field>
            </div>
          </section>

          <section className="rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5" aria-labelledby="pay-heading">
            <h2 id="pay-heading" className="flex items-center gap-2 font-bold"><ShieldIcon size={18} /> Payment <Badge tone="soft">Simulated — test cards only</Badge></h2>
            <div className="mt-3 max-w-sm">
              <Field label="Test card" htmlFor="test-card" hint="No real payment is processed. The last 4 digits are stored on the order.">
                <Select id="test-card" value={card} onChange={(e) => setCard(e.target.value)}>
                  {TEST_CARDS.map((c) => (<option key={c.last4} value={c.last4}>{c.label}</option>))}
                </Select>
              </Field>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5 lg:sticky lg:top-24" aria-label="Order summary">
          <h2 className="font-bold">Order summary</h2>
          {cart.storeName ? <p className="mt-0.5 text-sm text-text-secondary">From {cart.storeName}</p> : null}
          <ul className="mt-3 max-h-56 divide-y divide-border-subtle overflow-y-auto">
            {cart.items.map((it) => (
              <li key={it.productId} className="flex justify-between gap-3 py-2 text-sm">
                <span className="min-w-0"><span className="block truncate font-medium">{it.name}</span><span className="text-xs text-text-muted">Qty {it.quantity} · {it.substitutionPref === "replace" ? "Replace if out" : it.substitutionPref === "refund" ? "Refund if out" : "Ask if out"}</span></span>
                <span className="font-medium">{formatPrice(it.lineTotalCents)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-border-subtle pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-text-secondary">Subtotal</dt><dd>{formatPrice(summary.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-text-secondary">Delivery fee</dt><dd>{summary.deliveryFee === 0 ? "Free" : formatPrice(summary.deliveryFee)}</dd></div>
            <div className="flex justify-between"><dt className="text-text-secondary">Service fee</dt><dd>{formatPrice(SERVICE_FEE_CENTS)}</dd></div>
            {summary.priorityFee > 0 ? <div className="flex justify-between"><dt className="text-text-secondary">Priority delivery</dt><dd>{formatPrice(summary.priorityFee)}</dd></div> : null}
            <div className="flex justify-between"><dt className="text-text-secondary">Estimated tax</dt><dd>{formatPrice(summary.tax)}</dd></div>
            <div className="flex justify-between"><dt className="text-text-secondary">Tip</dt><dd>{formatPrice(effectiveTip)}</dd></div>
            <div className="flex justify-between border-t border-border-subtle pt-2 text-base font-bold"><dt>Total</dt><dd>{formatPrice(summary.total)}</dd></div>
          </dl>
          <Button className="mt-4 w-full" size="lg" loading={placing} disabled={belowMin} onClick={() => void placeOrder()}>Place order · {formatPrice(summary.total)}</Button>
          <p className="mt-2 text-center text-xs text-text-muted">Simulated payment — you will not be charged.</p>
        </aside>
      </div>
    </div>
  );
}
