"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { apiGet } from "@/lib/api-client";
import { formatPrice } from "@/lib/money";
import type { ProductDTO, StoreDTO } from "@/lib/domain/types";
import { useCart } from "@/components/CartContext";
import ProductCard from "@/components/ProductCard";
import { Badge, Button, EmptyState, Input, Skeleton } from "@/components/ui/primitives";
import { ClockIcon, SearchIcon, StarIcon, TruckIcon } from "@/components/icons";

export default function StorefrontPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const { cart } = useCart();
  const [store, setStore] = useState<StoreDTO | null>(null);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [aisle, setAisle] = useState<string>("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (aisleVal: string, query: string) => {
    setLoading(true); setError("");
    try {
      const qs = new URLSearchParams({ limit: "100" });
      if (aisleVal !== "all") qs.set("aisle", aisleVal);
      if (query.trim().length >= 2) qs.set("q", query.trim());
      const res = await apiGet<ProductDTO[]>(`/api/stores/${slug}/products?${qs.toString()}`);
      setProducts(res);
      const metaStore = (res as unknown as { __store?: StoreDTO }).__store;
      void metaStore;
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load this store"); }
    finally { setLoading(false); }
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await apiGet<StoreDTO>(`/api/stores/${slug}`);
        if (!cancelled) setStore(s);
      } catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : "Store not found"); }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  useEffect(() => { const t = setTimeout(() => { void load(aisle, q); }, 250); return () => clearTimeout(t); }, [aisle, q, load]);

  const aisles = useMemo(() => store?.aisles ?? [], [store]);
  const cartQty = (id: string) => cart?.items.find((i) => i.productId === id)?.quantity ?? 0;
  const grouped = useMemo(() => {
    const map = new Map<string, ProductDTO[]>();
    for (const p of products) { const arr = map.get(p.aisle) ?? []; arr.push(p); map.set(p.aisle, arr); }
    return [...map.entries()];
  }, [products]);

  if (error && !store) {
    return (<div className="mx-auto max-w-3xl px-4 py-16"><EmptyState title="Store not found" body={error} action={<Button onClick={() => window.location.reload()}>Try again</Button>} /></div>);
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      {store ? (
        <section className="rounded-[var(--radius-lg)] px-6 py-7 text-white" style={{ background: `linear-gradient(120deg, hsl(${store.hue} 55% 38%), hsl(${store.hue2} 55% 52%))` }}>
          <p className="text-sm font-semibold uppercase tracking-wide text-white/85">{store.category}</p>
          <h1 className="mt-1 text-3xl font-bold">{store.name}</h1>
          {store.tagline ? <p className="mt-1 text-white/90">{store.tagline}</p> : null}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/90">
            <span className="flex items-center gap-1"><StarIcon size={14} filled /> {store.ratingAvg.toFixed(1)} ({store.ratingCount} ratings)</span>
            <span className="flex items-center gap-1"><TruckIcon size={14} /> {store.deliveryFeeCents === 0 ? "Free delivery" : `${formatPrice(store.deliveryFeeCents)} delivery`} · {formatPrice(store.minimumCents)} minimum</span>
            <span className="flex items-center gap-1"><ClockIcon size={14} /> {store.isOpen ? "Open now" : "Closed"} · {store.opensAtHour}:00–{store.closesAtHour}:00</span>
          </div>
        </section>
      ) : <Skeleton className="h-36 w-full" />}

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <aside className="lg:w-56 lg:shrink-0" aria-label="Store aisles">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"><SearchIcon size={16} /></span>
            <label className="sr-only" htmlFor="store-search">Search within {store?.name ?? "store"}</label>
            <Input id="store-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${store?.name ?? "store"}…`} className="pl-9" />
          </div>
          <nav className="no-scrollbar mt-4 flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible" aria-label="Aisles">
            <button type="button" onClick={() => setAisle("all")} aria-current={aisle === "all" ? "true" : undefined} className={`shrink-0 rounded-[var(--radius-pill)] px-4 py-2 text-left text-sm font-semibold cursor-pointer lg:rounded-[var(--radius-md)] ${aisle === "all" ? "bg-accent text-white" : "bg-bg-panel hover:bg-bg-hover"}`}>All products</button>
            {aisles.map((a) => (
              <button key={a} type="button" onClick={() => setAisle(a)} aria-current={aisle === a ? "true" : undefined} className={`shrink-0 rounded-[var(--radius-pill)] px-4 py-2 text-left text-sm font-medium cursor-pointer lg:rounded-[var(--radius-md)] ${aisle === a ? "bg-accent text-white" : "bg-bg-panel hover:bg-bg-hover"}`}>{a}</button>
            ))}
          </nav>
          {store && !store.isOpen ? <p className="mt-4"><Badge tone="soft">Currently closed — you can still browse</Badge></p> : null}
        </aside>

        <section className="min-w-0 flex-1" aria-label="Products">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4" aria-label="Loading products">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (<div key={i}><Skeleton className="h-36 w-full" /><Skeleton className="mt-3 h-4 w-3/4" /><Skeleton className="mt-2 h-9 w-full" /></div>))}
            </div>
          ) : error ? (
            <EmptyState title="Could not load products" body={error} action={<Button onClick={() => void load(aisle, q)}>Try again</Button>} />
          ) : products.length === 0 ? (
            <EmptyState title="No products found" body={q.trim().length >= 2 ? `Nothing matches “${q}” in this store. Try a different search.` : "This aisle is empty right now."} action={<Button variant="secondary" onClick={() => { setQ(""); setAisle("all"); }}>Clear filters</Button>} />
          ) : aisle !== "all" ? (
            <div>
              <h2 className="text-xl font-bold text-text-primary">{aisle}</h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {products.map((p) => (<ProductCard key={p.id} product={p} inCartQty={cartQty(p.id)} />))}
              </div>
            </div>
          ) : (
            grouped.map(([aisleName, items]) => (
              <div key={aisleName} className="mb-10">
                <h2 className="text-xl font-bold text-text-primary">{aisleName}</h2>
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                  {items.map((p) => (<ProductCard key={p.id} product={p} inCartQty={cartQty(p.id)} />))}
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
