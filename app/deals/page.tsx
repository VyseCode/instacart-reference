"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/api-client";
import type { ProductDTO } from "@/lib/domain/types";
import { useCart } from "@/components/CartContext";
import ProductCard from "@/components/ProductCard";
import { Button, EmptyState, Skeleton } from "@/components/ui/primitives";
import { TagIcon } from "@/components/icons";

export default function DealsPage() {
  const { cart } = useCart();
  const [deals, setDeals] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try { const d = await apiGet<ProductDTO[]>("/api/deals?limit=60"); if (!cancelled) setDeals(d); }
      catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : "Could not load deals"); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);
  const cartQty = (id: string) => cart?.items.find((i) => i.productId === id)?.quantity ?? 0;
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary"><TagIcon size={24} /> Deals near you</h1>
      <p className="mt-1 text-sm text-text-secondary">Sale prices across all stores. Note: carts are per-store, so add deals from one store at a time.</p>
      {loading ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" aria-label="Loading deals">{[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (<div key={i}><Skeleton className="h-36 w-full" /><Skeleton className="mt-3 h-4 w-3/4" /><Skeleton className="mt-2 h-9 w-full" /></div>))}</div>
      ) : error ? (
        <div className="mt-6"><EmptyState title="Could not load deals" body={error} action={<Button onClick={() => window.location.reload()}>Try again</Button>} /></div>
      ) : deals.length === 0 ? (
        <div className="mt-6"><EmptyState title="No deals right now" body="Check back soon — new sales are added regularly." action={<Link href="/" className="inline-flex h-11 items-center rounded-[var(--radius-pill)] bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover">Browse stores</Link>} /></div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {deals.map((p) => (<ProductCard key={p.id} product={p} inCartQty={cartQty(p.id)} />))}
        </div>
      )}
    </div>
  );
}
