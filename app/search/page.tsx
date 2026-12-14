"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiGet } from "@/lib/api-client";
import { formatPrice } from "@/lib/money";
import type { ProductDTO, StoreDTO } from "@/lib/domain/types";
import { useCart } from "@/components/CartContext";
import ProductCard from "@/components/ProductCard";
import { Button, EmptyState, GradientImage, Input, Skeleton } from "@/components/ui/primitives";
import { SearchIcon } from "@/components/icons";

function SearchInner() {
  const params = useSearchParams();
  const initial = params.get("q") ?? "";
  const { cart } = useCart();
  const [q, setQ] = useState(initial);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [stores, setStores] = useState<StoreDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => { const t = setTimeout(() => setQ(initial), 0); return () => clearTimeout(t); }, [initial]);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      setLoading(true); setError("");
      try {
        const res = await apiGet<{ products: ProductDTO[]; stores: StoreDTO[] }>(`/api/search?q=${encodeURIComponent(q.trim())}&limit=30`);
        if (cancelled) return;
        setProducts(res.products); setStores(res.stores);
      } catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : "Search failed"); }
      finally { if (!cancelled) setLoading(false); }
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [q]);

  const cartQty = (id: string) => cart?.items.find((i) => i.productId === id)?.quantity ?? 0;
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-text-primary">Search Cartly</h1>
      <form onSubmit={(e) => e.preventDefault()} className="relative mt-4 max-w-xl" role="search">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"><SearchIcon size={18} /></span>
        <label className="sr-only" htmlFor="search-page-q">Search products and stores</label>
        <Input id="search-page-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try “milk”, “dog food”, “vitamin”…" className="pl-10" />
      </form>
      {q.trim().length < 2 ? (
        <p className="mt-4 text-sm text-text-secondary">Type at least 2 characters to search products and stores.</p>
      ) : loading ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-label="Searching">{[1, 2, 3, 4].map((i) => (<div key={i}><Skeleton className="h-36 w-full" /><Skeleton className="mt-3 h-4 w-3/4" /></div>))}</div>
      ) : error ? (
        <div className="mt-6"><EmptyState title="Search failed" body={error} action={<Button onClick={() => window.location.reload()}>Try again</Button>} /></div>
      ) : products.length === 0 && stores.length === 0 ? (
        <div className="mt-6"><EmptyState title={`No results for “${q.trim()}”`} body="Try a different spelling or browse stores from the home page." /></div>
      ) : (
        <>
          {stores.length > 0 ? (
            <section className="mt-8" aria-label="Stores">
              <h2 className="text-lg font-bold">Stores</h2>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {stores.map((s) => (
                  <Link key={s.id} href={`/store/${s.slug}`} className="flex items-center gap-4 rounded-[var(--radius-md)] border border-border-subtle bg-white p-3 hover:shadow-md">
                    <GradientImage hue={s.hue} hue2={s.hue2} className="h-16 w-24 shrink-0 rounded-[var(--radius-md)]" />
                    <span><span className="block font-bold">{s.name}</span><span className="text-sm text-text-secondary">{s.deliveryFeeCents === 0 ? "Free delivery" : `${formatPrice(s.deliveryFeeCents)} delivery`} · {formatPrice(s.minimumCents)} min</span></span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
          {products.length > 0 ? (
            <section className="mt-8" aria-label="Products">
              <h2 className="text-lg font-bold">Products</h2>
              <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {products.map((p) => (<ProductCard key={p.id} product={p} inCartQty={cartQty(p.id)} />))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (<Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-10"><Skeleton className="h-10 w-64" /><Skeleton className="mt-6 h-64 w-full" /></div>}><SearchInner /></Suspense>);
}
