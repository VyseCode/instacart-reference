"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { useCart } from "@/components/CartContext";
import { Badge, Button, EmptyState, Field, Input, Skeleton, Textarea } from "@/components/ui/primitives";
import { PinIcon, TrashIcon } from "@/components/icons";

interface AddressDTO { id: string; label: string; street: string; apt: string; city: string; state: string; zip: string; instructions: string; isDefault: boolean; }

export default function AddressesPage() {
  const { showToast } = useCart();
  const [addresses, setAddresses] = useState<AddressDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ label: "Home", street: "", apt: "", city: "", state: "", zip: "", instructions: "", isDefault: false });
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setAddresses(await apiGet<AddressDTO[]>("/api/addresses")); }
    catch (e) { setError(e instanceof Error ? e.message : "Log in to manage addresses"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const t = setTimeout(() => { void load(); }, 0); return () => clearTimeout(t); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    try {
      if (editingId) await apiPatch(`/api/addresses/${editingId}`, form);
      else await apiPost("/api/addresses", form);
      setForm({ label: "Home", street: "", apt: "", city: "", state: "", zip: "", instructions: "", isDefault: false });
      setEditingId(null);
      await load(); showToast("Address saved");
    } catch (err) { showToast(err instanceof Error ? err.message : "Could not save address"); }
    finally { setSaving(false); }
  }
  async function remove(id: string) {
    try { await apiDelete(`/api/addresses/${id}`); await load(); showToast("Address deleted"); }
    catch (err) { showToast(err instanceof Error ? err.message : "Could not delete"); }
  }
  async function makeDefault(id: string) {
    try { await apiPatch(`/api/addresses/${id}`, { isDefault: true }); await load(); showToast("Default address updated"); }
    catch (err) { showToast(err instanceof Error ? err.message : "Could not update"); }
  }
  function startEdit(a: AddressDTO) {
    setEditingId(a.id);
    setForm({ label: a.label, street: a.street, apt: a.apt, city: a.city, state: a.state, zip: a.zip, instructions: a.instructions, isDefault: a.isDefault });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (loading) return (<div className="mx-auto max-w-3xl px-4 py-10"><Skeleton className="h-10 w-56" /><Skeleton className="mt-6 h-72 w-full" /></div>);
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><PinIcon size={24} /> Delivery addresses</h1>
      {error ? <div className="mt-6"><EmptyState title="Addresses need an account" body={error} action={<Link href="/login" className="inline-flex h-11 items-center rounded-[var(--radius-pill)] bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover">Log in</Link>} /></div> : null}
      {!error ? (
        <>
          <form onSubmit={submit} className="mt-6 grid gap-4 rounded-[var(--radius-lg)] border border-border-subtle bg-white p-6 sm:grid-cols-2">
            <h2 className="font-bold sm:col-span-2">{editingId ? "Edit address" : "Add a new address"}</h2>
            <Field label="Label" htmlFor="addr-label"><Input id="addr-label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} required /></Field>
            <Field label="Street" htmlFor="addr-street"><Input id="addr-street" value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} required /></Field>
            <Field label="Apt / suite (optional)" htmlFor="addr-apt"><Input id="addr-apt" value={form.apt} onChange={(e) => setForm({ ...form, apt: e.target.value })} /></Field>
            <Field label="City" htmlFor="addr-city"><Input id="addr-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required /></Field>
            <Field label="State" htmlFor="addr-state"><Input id="addr-state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} required /></Field>
            <Field label="ZIP" htmlFor="addr-zip"><Input id="addr-zip" value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} required /></Field>
            <div className="sm:col-span-2"><Field label="Delivery instructions (optional)" htmlFor="addr-notes"><Textarea id="addr-notes" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} rows={2} placeholder="Leave at door, gate code, etc." /></Field></div>
            <label className="flex items-center gap-3 text-sm cursor-pointer sm:col-span-2"><input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="h-5 w-5 accent-[#0aad0a]" /> Set as default address</label>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" loading={saving}>{editingId ? "Save changes" : "Add address"}</Button>
              {editingId ? <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setForm({ label: "Home", street: "", apt: "", city: "", state: "", zip: "", instructions: "", isDefault: false }); }}>Cancel edit</Button> : null}
            </div>
          </form>
          {addresses.length === 0 ? (
            <div className="mt-6"><EmptyState title="No addresses yet" body="Add your first delivery address above." /></div>
          ) : (
            <ul className="mt-6 flex flex-col gap-3">
              {addresses.map((a) => (
                <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5">
                  <div>
                    <p className="flex items-center gap-2 font-bold">{a.label} {a.isDefault ? <Badge tone="accent">Default</Badge> : null}</p>
                    <p className="mt-0.5 text-sm text-text-secondary">{a.street}{a.apt ? ` ${a.apt}` : ""}, {a.city}, {a.state} {a.zip}</p>
                    {a.instructions ? <p className="text-xs text-text-muted">{a.instructions}</p> : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!a.isDefault ? <Button size="sm" variant="secondary" onClick={() => void makeDefault(a.id)}>Make default</Button> : null}
                    <Button size="sm" variant="secondary" onClick={() => startEdit(a)}>Edit</Button>
                    <button type="button" aria-label={`Delete ${a.label} address`} onClick={() => void remove(a.id)} className="rounded-full p-2 hover:bg-bg-hover cursor-pointer"><TrashIcon size={18} /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </div>
  );
}
