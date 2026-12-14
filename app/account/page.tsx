"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiPatch } from "@/lib/api-client";
import type { PublicUser } from "@/lib/domain/types";
import { useCart } from "@/components/CartContext";
import { Button, EmptyState, Field, Input, Skeleton } from "@/components/ui/primitives";
import { PinIcon, TruckIcon, UserIcon } from "@/components/icons";

export default function AccountPage() {
  const { showToast } = useCart();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [emailOffers, setEmailOffers] = useState(true);
  const [smsUpdates, setSmsUpdates] = useState(false);
  const [priorityDelivery, setPriorityDelivery] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const u = await apiGet<PublicUser>("/api/me");
        if (cancelled) return;
        setUser(u); setName(u.name); setPhone(u.phone);
        setEmailOffers(u.preferences.emailOffers); setSmsUpdates(u.preferences.smsUpdates); setPriorityDelivery(u.preferences.priorityDelivery);
      } catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : "Log in to view your account"); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    try {
      const updated = await apiPatch<PublicUser>("/api/me", { name: name.trim(), phone: phone.trim(), preferences: { emailOffers, smsUpdates, priorityDelivery } });
      setUser(updated); showToast("Account updated");
    } catch (err) { showToast(err instanceof Error ? err.message : "Could not save"); }
    finally { setSaving(false); }
  }

  if (loading) return (<div className="mx-auto max-w-2xl px-4 py-10"><Skeleton className="h-10 w-56" /><Skeleton className="mt-6 h-80 w-full" /></div>);
  if (error || !user) return (<div className="mx-auto max-w-2xl px-4 py-10"><EmptyState title="Account" body={error || "Please log in."} action={<Link href="/login" className="inline-flex h-11 items-center rounded-[var(--radius-pill)] bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover">Log in</Link>} /></div>);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><UserIcon size={24} /> Account settings</h1>
      <p className="mt-1 text-sm text-text-secondary">{user.email} · {user.role}</p>
      <form onSubmit={save} className="mt-6 flex flex-col gap-4 rounded-[var(--radius-lg)] border border-border-subtle bg-white p-6">
        <Field label="Full name" htmlFor="acct-name"><Input id="acct-name" value={name} onChange={(e) => setName(e.target.value)} required /></Field>
        <Field label="Phone" htmlFor="acct-phone"><Input id="acct-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(555) 010-1234" /></Field>
        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm font-medium">Preferences</legend>
          <label className="flex items-center gap-3 text-sm cursor-pointer"><input type="checkbox" checked={emailOffers} onChange={(e) => setEmailOffers(e.target.checked)} className="h-5 w-5 accent-[#0aad0a]" /> Email me deals and offers (simulated)</label>
          <label className="flex items-center gap-3 text-sm cursor-pointer"><input type="checkbox" checked={smsUpdates} onChange={(e) => setSmsUpdates(e.target.checked)} className="h-5 w-5 accent-[#0aad0a]" /> Text me order updates (simulated)</label>
          <label className="flex items-center gap-3 text-sm cursor-pointer"><input type="checkbox" checked={priorityDelivery} onChange={(e) => setPriorityDelivery(e.target.checked)} className="h-5 w-5 accent-[#0aad0a]" /> Prefer priority delivery at checkout</label>
        </fieldset>
        <Button type="submit" loading={saving} className="self-start">Save changes</Button>
      </form>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Link href="/account/addresses" className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5 hover:shadow-md"><PinIcon size={22} /><span><span className="block font-bold">Delivery addresses</span><span className="text-sm text-text-secondary">Add, edit or set a default</span></span></Link>
        <Link href="/orders" className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-border-subtle bg-white p-5 hover:shadow-md"><TruckIcon size={22} /><span><span className="block font-bold">Your orders</span><span className="text-sm text-text-secondary">Track, reorder and rate</span></span></Link>
      </div>
    </div>
  );
}
