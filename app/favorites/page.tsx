"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/api-client";
import { formatPrice } from "@/lib/money";
import type { ProductDTO, StoreDTO } from "@/lib/domain/types";
import { useCart } from "@/components/CartContext";
import ProductCard from "@/components/ProductCard";
import { EmptyState, GradientImage, Skeleton } from "@/components/ui/primitives";
import { HeartIcon } from "@/components/icons";

export default function FavoritesPage() {
  const { cart } = useCart();
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [stores, setStores] = useState<StoreDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try { const res = await apiGet<{ products: ProductDTO[]; stores: StoreDTO[] }>("/api/favorites"); if (!cancelled) { setProducts(res.products); setStores(res.stores); } }
      catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : "Log in to see favorites"); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);
  const cartQty = (id: string) => cart?.items.find((i) => i.productId === id)?.quantity ?? 0;
  if (loading) return (<div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6"><Skeleton className="h-10 w-56" /><Skeleton className="mt-6 h-64 w-full" /></div>);
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary"><HeartIcon size={24} /> Favorites</h1>
      {error ? <div className="mt-6"><EmptyState title="Favorites need an account" body={error} action={<Link href="/login" className="inline-flex h-11 items-center rounded-[var(--radius-pill)] bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover">Log in</Link>} /></div> : null}
      {!error && products.length === 0 && stores.length === 0 ? (
        <div className="mt-6"><EmptyState title="Nothing saved yet" body="Tap the heart on any product or store to save it here." action={<Link href="/" className="inline-flex h-11 items-center rounded-[var(--radius-pill)] bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover">Browse stores</Link>} /></div>
      ) : null}
      {stores.length > 0 ? (
        <section className="mt-8" aria-label="Favorite stores">
          <h2 className="text-lg font-bold">Favorite stores</h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((s) => (
              <Link key={s.id} href={`/store/${s.slug}`} className="flex items-center gap-4 rounded-[var(--radius-md)] border border-border-subtle bg-white p-3 hover:shadow-md">
                <GradientImage hue={s.hue} hue2={s.hue2} className="h-16 w-24 shrink-0 rounded-[var(--radius-md)]" />
                <span><span className="block font-bold">{s.name}</span><span className="text-sm text-text-secondary">{formatPrice(s.deliveryFeeCents)} delivery · {formatPrice(s.minimumCents)} min</span></span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      {products.length > 0 ? (
        <section className="mt-8" aria-label="Favorite products">
          <h2 className="text-lg font-bold">Favorite products</h2>
          <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {products.map((p) => (<ProductCard key={p.id} product={p} inCartQty={cartQty(p.id)} />))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
