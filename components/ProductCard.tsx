"use client";
import { useState } from "react";
import { apiDelete, apiPost } from "@/lib/api-client";
import { formatPrice } from "@/lib/money";
import type { ProductDTO } from "@/lib/domain/types";
import { useCart } from "./CartContext";
import { Badge, GradientImage } from "@/components/ui/primitives";
import { HeartIcon, PlusIcon } from "@/components/icons";

export default function ProductCard({ product, inCartQty = 0 }: { product: ProductDTO; inCartQty?: number }) {
  const { add, patchItem, showToast, refresh } = useCart();
  const [fav, setFav] = useState(false);
  const [busy, setBusy] = useState(false);
  const out = product.stock <= 0;
  async function toggleFav() {
    try {
      if (fav) { await apiDelete(`/api/favorites?kind=product&targetId=${product.id}`); setFav(false); }
      else { await apiPost("/api/favorites", { kind: "product", targetId: product.id }); setFav(true); showToast("Saved to favorites"); }
    } catch (e) { showToast(e instanceof Error ? e.message : "Could not update favorites"); }
  }
  async function handleAdd() {
    setBusy(true);
    try { await add(product.id, 1); await refresh(); }
    catch (e) { showToast(e instanceof Error ? e.message : "Could not add to cart"); }
    finally { setBusy(false); }
  }
  async function handleQty(q: number) {
    try { await patchItem(product.id, { quantity: q }); }
    catch (e) { showToast(e instanceof Error ? e.message : "Update failed"); }
  }
  return (
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius-md)] border border-border-subtle bg-white transition-shadow hover:shadow-md">
      <div className="relative">
        <GradientImage hue={product.hue} hue2={product.hue2} label={product.brand || undefined} className="w-full" />
        {product.discountPercent > 0 ? <span className="absolute left-2 top-2"><Badge tone="danger">{product.discountPercent}% off</Badge></span> : null}
        <button type="button" onClick={toggleFav} aria-label={fav ? `Remove ${product.name} from favorites` : `Save ${product.name} to favorites`} aria-pressed={fav} className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm hover:bg-white cursor-pointer">
          <HeartIcon size={18} filled={fav} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <div className="flex items-baseline gap-2">
          <p className="text-base font-bold text-text-primary">{formatPrice(product.effectivePriceCents)}</p>
          {product.salePriceCents !== null && product.salePriceCents < product.priceCents ? <p className="text-sm text-text-muted line-through">{formatPrice(product.priceCents)}</p> : null}
        </div>
        {product.unitLabel && product.unitPriceCents > 0 ? <p className="text-xs text-text-muted">{formatPrice(product.unitPriceCents)} / {product.unitLabel}</p> : null}
        <h3 className="text-sm font-medium leading-snug text-text-primary">{product.name}</h3>
        {product.brand ? <p className="text-xs text-text-muted">{product.brand}</p> : null}
        <p className="text-xs text-text-muted">{product.aisle}</p>
        <div className="mt-auto pt-2">
          {out ? (
            <p className="rounded-[var(--radius-pill)] bg-bg-panel py-2 text-center text-sm font-medium text-text-muted">Out of stock</p>
          ) : inCartQty > 0 ? (
            <div className="flex items-center justify-between rounded-[var(--radius-pill)] bg-accent text-white">
              <button type="button" aria-label={`Decrease ${product.name}`} onClick={() => void handleQty(inCartQty - 1)} className="flex h-10 w-10 items-center justify-center rounded-full text-lg cursor-pointer">−</button>
              <span className="text-sm font-bold" aria-live="polite">{inCartQty} in cart</span>
              <button type="button" aria-label={`Increase ${product.name}`} onClick={() => void handleQty(inCartQty + 1)} disabled={inCartQty >= product.stock} className="flex h-10 w-10 items-center justify-center rounded-full text-lg cursor-pointer disabled:opacity-40">+</button>
            </div>
          ) : (
            <button type="button" onClick={() => void handleAdd()} disabled={busy} className="flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-pill)] bg-accent py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50 cursor-pointer">
              <PlusIcon size={16} /> Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
