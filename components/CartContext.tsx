"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { apiGet, apiPatch, apiPost } from "@/lib/api-client";
import type { CartDTO } from "@/lib/domain/types";

interface CartCtx {
  cart: CartDTO | null;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  refresh: () => Promise<void>;
  add: (productId: string, quantity?: number, substitutionPref?: string) => Promise<void>;
  patchItem: (productId: string, patch: { quantity?: number; substitutionPref?: string }) => Promise<void>;
  toast: string | null;
  showToast: (m: string) => void;
}
const Ctx = createContext<CartCtx | null>(null);
export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart outside provider");
  return v;
}
export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartDTO | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((m: string) => {
    setToast(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);
  const refresh = useCallback(async () => {
    try { const c = await apiGet<CartDTO>("/api/cart"); setCart(c); }
    catch { setCart(null); }
  }, []);
  useEffect(() => { const t = setTimeout(() => { void refresh(); }, 0); return () => clearTimeout(t); }, [refresh]);
  const add = useCallback(async (productId: string, quantity = 1, substitutionPref = "replace") => {
    const c = await apiPost<CartDTO>("/api/cart", { productId, quantity, substitutionPref });
    setCart(c);
    showToast("Added to cart");
  }, [showToast]);
  const patchItem = useCallback(async (productId: string, patch: { quantity?: number; substitutionPref?: string }) => {
    const c = await apiPatch<CartDTO>("/api/cart/items", { productId, ...patch });
    setCart(c);
  }, []);
  return <Ctx.Provider value={{ cart, drawerOpen, setDrawerOpen, refresh, add, patchItem, toast, showToast }}>{children}</Ctx.Provider>;
}
