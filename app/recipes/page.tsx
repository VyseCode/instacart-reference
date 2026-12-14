"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiPost } from "@/lib/api-client";
import { formatPrice } from "@/lib/money";
import { useCart } from "@/components/CartContext";
import { Badge, Button, EmptyState, GradientImage, Skeleton } from "@/components/ui/primitives";
import { BookIcon, ClockIcon } from "@/components/icons";

interface RecipeDTO { id: string; name: string; slug: string; description: string; minutes: number; servings: number; hue: number; hue2: number; ingredients: { id: string; name: string; brand: string; effectivePriceCents: number }[]; }

export default function RecipesPage() {
  const { showToast, setDrawerOpen, refresh } = useCart();
  const [recipes, setRecipes] = useState<RecipeDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try { const r = await apiGet<RecipeDTO[]>("/api/recipes"); if (!cancelled) setRecipes(r); }
      catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : "Could not load recipes"); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);

  async function addRecipe(id: string) {
    setBusyId(id);
    try {
      const res = await apiPost<{ added: number; skipped: number }>(`/api/recipes/${id}/add-to-cart`, {});
      await refresh();
      showToast(res.added > 0 ? `Added ${res.added} ingredient(s) to cart` : "Nothing added — ingredients may be from another store");
      if (res.added > 0) setDrawerOpen(true);
    } catch (e) { showToast(e instanceof Error ? e.message : "Log in to add ingredients"); }
    finally { setBusyId(null); }
  }

  if (loading) return (<div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6"><Skeleton className="h-10 w-56" /><Skeleton className="mt-6 h-64 w-full" /></div>);
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary"><BookIcon size={24} /> Recipes <Badge tone="accent">Recipe-to-cart</Badge></h1>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">Pick a recipe and add every ingredient to your cart in one tap. Ingredients come from a single store so checkout stays simple.</p>
      {error ? <div className="mt-6"><EmptyState title="Could not load recipes" body={error} action={<Button onClick={() => window.location.reload()}>Try again</Button>} /></div> : null}
      {!error && recipes.length === 0 ? <div className="mt-6"><EmptyState title="No recipes yet" body="Recipes are seeded with the demo data." /></div> : null}
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {recipes.map((r) => {
          const total = r.ingredients.reduce((s, i) => s + i.effectivePriceCents, 0);
          return (
            <article key={r.id} className="overflow-hidden rounded-[var(--radius-md)] border border-border-subtle bg-white">
              <GradientImage hue={r.hue} hue2={r.hue2} label={`${r.minutes} min · serves ${r.servings}`} className="w-full" />
              <div className="p-4">
                <h2 className="font-bold text-text-primary">{r.name}</h2>
                <p className="mt-1 text-sm text-text-secondary">{r.description}</p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-text-muted"><ClockIcon size={14} /> {r.minutes} minutes · {r.servings} servings · ingredients ≈ {formatPrice(total)}</p>
                <ul className="mt-3 flex flex-col gap-1">
                  {r.ingredients.map((ing) => (<li key={ing.id} className="flex justify-between text-sm"><span>{ing.name}{ing.brand ? <span className="text-text-muted"> · {ing.brand}</span> : null}</span><span className="text-text-secondary">{formatPrice(ing.effectivePriceCents)}</span></li>))}
                </ul>
                <Button className="mt-4 w-full" loading={busyId === r.id} onClick={() => void addRecipe(r.id)}>Add all ingredients to cart</Button>
              </div>
            </article>
          );
        })}
      </div>
      <p className="mt-6 text-sm text-text-secondary">Hungry for more? <Link href="/" className="font-semibold text-accent hover:underline">Browse stores</Link></p>
    </div>
  );
}
