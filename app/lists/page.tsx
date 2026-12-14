"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiDelete, apiGet, apiPost } from "@/lib/api-client";
import { formatPrice } from "@/lib/money";
import { useCart } from "@/components/CartContext";
import { Button, EmptyState, Field, GradientImage, Input, Skeleton } from "@/components/ui/primitives";
import { ListIcon, TrashIcon } from "@/components/icons";

interface ListDTO { id: string; name: string; description: string; items: { productId: string; quantity: number; name: string; brand: string; priceCents: number }[]; itemCount: number; }

export default function ListsPage() {
  const { showToast, setDrawerOpen, refresh } = useCart();
  const [lists, setLists] = useState<ListDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setLists(await apiGet<ListDTO[]>("/api/lists")); }
    catch (e) { setError(e instanceof Error ? e.message : "Log in to see your lists"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const t = setTimeout(() => { void load(); }, 0); return () => clearTimeout(t); }, [load]);

  async function createList() {
    if (!name.trim()) { showToast("Give your list a name"); return; }
    setCreating(true);
    try { await apiPost("/api/lists", { name: name.trim(), description: "" }); setName(""); await load(); showToast("List created"); }
    catch (e) { showToast(e instanceof Error ? e.message : "Could not create list"); }
    finally { setCreating(false); }
  }
  async function deleteList(id: string) {
    try { await apiDelete(`/api/lists/${id}`); await load(); showToast("List deleted"); }
    catch (e) { showToast(e instanceof Error ? e.message : "Could not delete list"); }
  }
  async function addAllToCart(id: string) {
    try {
      const res = await apiPost<{ added: number; skipped: number }>(`/api/lists/${id}`, { action: "add-to-cart" });
      await refresh();
      showToast(res.added > 0 ? `Added ${res.added} item(s) to cart` : "Nothing added — check store/stock");
      if (res.added > 0) setDrawerOpen(true);
    } catch (e) { showToast(e instanceof Error ? e.message : "Could not add list to cart"); }
  }

  if (loading) return (<div className="mx-auto max-w-4xl px-4 py-10"><Skeleton className="h-10 w-48" /><Skeleton className="mt-6 h-64 w-full" /></div>);
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary"><ListIcon size={24} /> Your lists</h1>
      <p className="mt-1 text-sm text-text-secondary">Save products for later and add a whole list to your cart in one tap. Add items from any product card via Favorites, or open a list to manage it.</p>
      {error ? <div className="mt-6"><EmptyState title="Lists need an account" body={error} action={<Link href="/login" className="inline-flex h-11 items-center rounded-[var(--radius-pill)] bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover">Log in</Link>} /></div> : null}
      {!error ? (
        <>
          <div className="mt-6 flex flex-wrap items-end gap-3 rounded-[var(--radius-lg)] border border-border-subtle bg-bg-panel p-5">
            <div className="min-w-56 flex-1"><Field label="New list name" htmlFor="new-list-name"><Input id="new-list-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weekly essentials" /></Field></div>
            <Button loading={creating} onClick={() => void createList()}>Create list</Button>
          </div>
          {lists.length === 0 ? (
            <div className="mt-6"><EmptyState title="No lists yet" body="Create your first list above, then add products to it." /></div>
          ) : (
            <ul className="mt-6 flex flex-col gap-4">
              {lists.map((l) => (
                <li key={l.id} className="rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-text-primary">{l.name}</h2>
                      {l.description ? <p className="text-sm text-text-secondary">{l.description}</p> : null}
                      <p className="mt-0.5 text-xs text-text-muted">{l.itemCount} item(s)</p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => void addAllToCart(l.id)}>Add all to cart</Button>
                      <button type="button" aria-label={`Delete list ${l.name}`} onClick={() => void deleteList(l.id)} className="rounded-full p-2 hover:bg-bg-hover cursor-pointer"><TrashIcon size={18} /></button>
                    </div>
                  </div>
                  {l.items.length > 0 ? (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {l.items.map((it) => (
                        <li key={it.productId} className="flex items-center gap-2 rounded-[var(--radius-pill)] bg-bg-panel py-1 pl-1 pr-3 text-sm">
                          <GradientImage hue={120} hue2={160} className="h-7 w-9 rounded-[var(--radius-pill)]" />
                          <span>{it.name} ×{it.quantity}</span><span className="text-text-muted">{formatPrice(it.priceCents)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-2 text-sm text-text-muted">Empty list — add products from a storefront.</p>}
                  <ListItemAdder listId={l.id} onAdded={() => void load()} />
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </div>
  );
}

function ListItemAdder({ listId, onAdded }: { listId: string; onAdded: () => void }) {
  const { showToast } = useCart();
  const [productId, setProductId] = useState("");
  const [busy, setBusy] = useState(false);
  async function add() {
    const id = productId.trim();
    if (!/^[a-f\d]{24}$/i.test(id)) { showToast("Paste a valid product ID (24 hex chars) — or add from Favorites"); return; }
    setBusy(true);
    try { await apiPost(`/api/lists/${listId}`, { productId: id, quantity: 1 }); setProductId(""); onAdded(); showToast("Added to list"); }
    catch (e) { showToast(e instanceof Error ? e.message : "Could not add item"); }
    finally { setBusy(false); }
  }
  return (
    <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-border-subtle pt-3">
      <div className="min-w-56 flex-1">
        <Field label="Add product by ID" htmlFor={`add-${listId}`} hint="Find IDs on product pages / search results in dev tools, or use seeded demo list.">
          <Input id={`add-${listId}`} value={productId} onChange={(e) => setProductId(e.target.value)} placeholder="Product ID" />
        </Field>
      </div>
      <Button size="sm" variant="secondary" loading={busy} onClick={() => void add()}>Add item</Button>
    </div>
  );
}
