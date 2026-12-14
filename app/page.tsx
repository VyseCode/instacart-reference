"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiPost } from "@/lib/api-client";
import { formatPrice } from "@/lib/money";
import type { ProductDTO, StoreDTO } from "@/lib/domain/types";
import { useCart } from "@/components/CartContext";
import ProductCard from "@/components/ProductCard";
import { Badge, Button, EmptyState, GradientImage, Skeleton } from "@/components/ui/primitives";
import { ClockIcon, HeartIcon, StarIcon, TagIcon, TruckIcon, ZapIcon } from "@/components/icons";

const CATEGORIES = [
  { id: "all", label: "All stores" },
  { id: "grocery", label: "Grocery" },
  { id: "pharmacy", label: "Pharmacy" },
  { id: "pet", label: "Pet supplies" },
  { id: "convenience", label: "Convenience" },
];

interface Suggestion { productId: string; name: string; brand: string; timesOrdered: number; lastOrderedAt: string; }

export default function HomePage() {
  const { cart, showToast } = useCart();
  const [stores, setStores] = useState<StoreDTO[]>([]);
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [suggestionProducts, setSuggestionProducts] = useState<ProductDTO[]>([]);
  const [favStores, setFavStores] = useState<Set<string>>(new Set());

  const loadStores = useCallback(async (cat: string) => {
    setLoading(true); setError("");
    try {
      const path = cat === "all" ? "/api/stores?limit=50" : `/api/stores?limit=50&category=${encodeURIComponent(cat)}`;
      setStores(await apiGet<StoreDTO[]>(path));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load stores"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { const t = setTimeout(() => { void loadStores(category); }, 0); return () => clearTimeout(t); }, [category, loadStores]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await apiGet<Suggestion[]>("/api/reorder-suggestions?limit=8");
        if (cancelled || !s.length) return;
        setSuggestions(s);
        const prods = await Promise.all(s.map((x) => apiGet<ProductDTO>(`/api/products/${x.productId}`).catch(() => null)));
        if (!cancelled) setSuggestionProducts(prods.filter((p): p is ProductDTO => Boolean(p)));
      } catch { /* guests have no suggestions */ }
    })();
    return () => { cancelled = true; };
  }, []);

  async function toggleStoreFav(store: StoreDTO) {
    try {
      if (favStores.has(store.id)) {
        await fetch(`/api/favorites?kind=store&targetId=${store.id}`, { method: "DELETE", credentials: "include" });
        setFavStores((prev) => { const n = new Set(prev); n.delete(store.id); return n; });
      } else {
        await apiPost("/api/favorites", { kind: "store", targetId: store.id });
        setFavStores((prev) => new Set(prev).add(store.id));
        showToast("Store saved to favorites");
      }
    } catch (e) { showToast(e instanceof Error ? e.message : "Log in to save favorites"); }
  }

  const cartQty = (id: string) => cart?.items.find((i) => i.productId === id)?.quantity ?? 0;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      <section className="overflow-hidden rounded-[var(--radius-lg)] bg-accent text-white">
        <div className="flex flex-col gap-4 px-6 py-8 sm:px-10 sm:py-10 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-white/85"><TruckIcon size={16} /> Delivery in as little as 2 hours</p>
            <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">Groceries from stores near you, delivered fast</h1>
            <p className="mt-2 text-white/90">Shop grocery, pharmacy, pet and convenience stores. Simulated checkout with test cards — no real charges.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/deals" className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-white px-6 text-sm font-semibold text-accent hover:bg-accent-soft"><TagIcon size={16} /> Shop deals</Link>
            <Link href="/recipes" className="inline-flex h-11 items-center rounded-[var(--radius-pill)] border border-white/60 px-6 text-sm font-semibold text-white hover:bg-white/10">Recipe-to-cart</Link>
          </div>
        </div>
      </section>

      {suggestionProducts.length > 0 ? (
        <section className="mt-10" aria-labelledby="smart-reorder-heading">
          <div className="flex items-center gap-2">
            <ZapIcon size={20} />
            <h2 id="smart-reorder-heading" className="text-xl font-bold text-text-primary">Smart reorder for you</h2>
            <Badge tone="accent">From your history</Badge>
          </div>
          <p className="mt-1 text-sm text-text-secondary">Items you order often, ranked by how frequently they appear in your past orders.</p>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {suggestionProducts.map((p) => (
              <div key={p.id}>
                <ProductCard product={p} inCartQty={cartQty(p.id)} />
                {suggestions.find((s) => s.productId === p.id) ? <p className="mt-1 text-center text-xs text-text-muted">Ordered {suggestions.find((s) => s.productId === p.id)?.timesOrdered}× before</p> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-10" aria-labelledby="stores-heading">
        <h2 id="stores-heading" className="text-2xl font-bold text-text-primary">Stores near you</h2>
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Store categories">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={category === c.id} onClick={() => setCategory(c.id)} className={`shrink-0 rounded-[var(--radius-pill)] px-4 py-2 text-sm font-semibold cursor-pointer ${category === c.id ? "bg-text-primary text-white" : "bg-bg-panel text-text-primary hover:bg-bg-hover"}`}>{c.label}</button>
          ))}
        </div>
        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label="Loading stores">
            {[1, 2, 3, 4, 5, 6].map((i) => (<div key={i}><Skeleton className="h-36 w-full" /><Skeleton className="mt-3 h-5 w-2/3" /><Skeleton className="mt-2 h-4 w-1/2" /></div>))}
          </div>
        ) : error ? (
          <div className="mt-6"><EmptyState title="Could not load stores" body={error} action={<Button onClick={() => void loadStores(category)}>Try again</Button>} /></div>
        ) : stores.length === 0 ? (
          <div className="mt-6"><EmptyState title="No stores here yet" body="Try a different category." /></div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {stores.map((s) => (
              <article key={s.id} className="overflow-hidden rounded-[var(--radius-md)] border border-border-subtle bg-white transition-shadow hover:shadow-md">
                <Link href={`/store/${s.slug}`} className="block" aria-label={`Shop at ${s.name}`}>
                  <GradientImage hue={s.hue} hue2={s.hue2} label={s.category} className="w-full" />
                </Link>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/store/${s.slug}`} className="font-bold text-text-primary hover:underline">{s.name}</Link>
                    <button type="button" onClick={() => void toggleStoreFav(s)} aria-label={favStores.has(s.id) ? `Remove ${s.name} from favorites` : `Save ${s.name} to favorites`} aria-pressed={favStores.has(s.id)} className="rounded-full p-1 hover:bg-bg-hover cursor-pointer">
                      <HeartIcon size={18} filled={favStores.has(s.id)} />
                    </button>
                  </div>
                  {s.tagline ? <p className="mt-0.5 text-sm text-text-secondary">{s.tagline}</p> : null}
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
                    <span className="flex items-center gap-1"><StarIcon size={12} filled /> {s.ratingAvg.toFixed(1)} ({s.ratingCount})</span>
                    <span className="flex items-center gap-1"><TruckIcon size={12} /> {s.deliveryFeeCents === 0 ? "Free delivery" : `${formatPrice(s.deliveryFeeCents)} delivery`}</span>
                    <span>{formatPrice(s.minimumCents)} min</span>
                    <span className="flex items-center gap-1"><ClockIcon size={12} /> {s.isOpen ? "Open now" : "Closed"} · {s.opensAtHour}:00–{s.closesAtHour}:00</span>
                  </div>
                  {!s.isOpen ? <p className="mt-2"><Badge tone="soft">Opens at {s.opensAtHour}:00</Badge></p> : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
