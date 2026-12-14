"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiGet, apiPost } from "@/lib/api-client";
import { useCart } from "./CartContext";
import { CartIcon, ChevronDownIcon, HeartIcon, ListIcon, LogoMark, PinIcon, SearchIcon, TagIcon, TruckIcon, UserIcon } from "@/components/icons";
import type { PublicUser } from "@/lib/domain/types";

interface AddressLite { id: string; label: string; street: string; city: string; isDefault: boolean; }

export default function Header() {
  const router = useRouter();
  const { cart, setDrawerOpen } = useCart();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [address, setAddress] = useState<AddressLite | null>(null);
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await apiGet<{ user: PublicUser | null }>("/api/auth/me");
        if (cancelled) return;
        setUser(me.user);
        if (me.user) {
          try {
            const addrs = await apiGet<AddressLite[]>("/api/addresses");
            if (!cancelled) setAddress(addrs.find((a) => a.isDefault) ?? addrs[0] ?? null);
          } catch { /* ignore */ }
        }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, []);

  async function logout() {
    try { await apiPost("/api/auth/logout", {}); } catch { /* ignore */ }
    setUser(null); setMenuOpen(false);
    router.push("/"); router.refresh();
  }
  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
  }
  const count = cart?.itemCount ?? 0;
  return (
    <header className="sticky top-0 z-40 bg-header text-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:gap-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Cartly home">
          <LogoMark size={32} />
          <span className="hidden text-xl font-bold tracking-tight sm:block">Cartly</span>
        </Link>
        <Link href={user ? "/account/addresses" : "/login"} className="hidden shrink-0 items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-2 text-sm hover:bg-white/15 md:flex" aria-label="Delivery address">
          <PinIcon size={18} />
          <span className="max-w-[180px] truncate font-medium">{address ? `${address.label} · ${address.street}` : "Add address"}</span>
          <ChevronDownIcon size={16} />
        </Link>
        <form onSubmit={submitSearch} className="min-w-0 flex-1" role="search">
          <label className="sr-only" htmlFor="header-search">Search Cartly</label>
          <div className="relative">
            <SearchIcon size={18} />
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"><SearchIcon size={18} /></span>
            <input id="header-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, stores, and recipes…" className="h-11 w-full rounded-[var(--radius-pill)] bg-white pl-10 pr-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-white/70" />
          </div>
        </form>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Quick links">
          <Link href="/deals" className="flex items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-2 text-sm font-medium hover:bg-white/15"><TagIcon size={16} /> Deals</Link>
          <Link href="/recipes" className="flex items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-2 text-sm font-medium hover:bg-white/15"><ListIcon size={16} /> Recipes</Link>
          <Link href="/lists" className="flex items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-2 text-sm font-medium hover:bg-white/15"><HeartIcon size={16} /> Lists</Link>
        </nav>
        <div className="relative shrink-0">
          {user ? (
            <>
              <button type="button" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen} aria-haspopup="menu" className="flex items-center gap-2 rounded-[var(--radius-pill)] px-3 py-2 text-sm font-medium hover:bg-white/15 cursor-pointer">
                <UserIcon size={18} /><span className="hidden max-w-[120px] truncate sm:block">{user.name.split(" ")[0]}</span><ChevronDownIcon size={16} />
              </button>
              {menuOpen ? (
                <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-56 rounded-[var(--radius-md)] border border-border-subtle bg-white py-2 text-text-primary shadow-xl">
                  <p className="px-4 py-2 text-xs text-text-muted">{user.email} · {user.role}</p>
                  <Link href="/orders" role="menuitem" className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-bg-hover" onClick={() => setMenuOpen(false)}><TruckIcon size={16} /> Your orders</Link>
                  <Link href="/favorites" role="menuitem" className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-bg-hover" onClick={() => setMenuOpen(false)}><HeartIcon size={16} /> Favorites</Link>
                  <Link href="/lists" role="menuitem" className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-bg-hover" onClick={() => setMenuOpen(false)}><ListIcon size={16} /> Your lists</Link>
                  <Link href="/account" role="menuitem" className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-bg-hover" onClick={() => setMenuOpen(false)}><UserIcon size={16} /> Account settings</Link>
                  {user.role === "shopper" ? <Link href="/shopper" role="menuitem" className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-bg-hover" onClick={() => setMenuOpen(false)}><TruckIcon size={16} /> Shopper queue</Link> : null}
                  <button type="button" role="menuitem" onClick={logout} className="w-full px-4 py-2.5 text-left text-sm hover:bg-bg-hover cursor-pointer">Log out</button>
                </div>
              ) : null}
            </>
          ) : (
            <Link href="/login" className="flex items-center gap-2 rounded-[var(--radius-pill)] bg-white px-4 py-2 text-sm font-semibold text-accent hover:bg-accent-soft">Log in</Link>
          )}
        </div>
        <button type="button" onClick={() => setDrawerOpen(true)} aria-label={`Open cart, ${count} items`} className="relative shrink-0 rounded-full p-2.5 hover:bg-white/15 cursor-pointer">
          <CartIcon size={24} />
          {count > 0 ? <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-bold text-accent" aria-hidden>{count}</span> : null}
        </button>
      </div>
    </header>
  );
}
