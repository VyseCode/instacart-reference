import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import Header from "@/components/Header";
import CartDrawer from "@/components/CartDrawer";
import { CartProvider } from "@/components/CartContext";
import { ShieldIcon, TruckIcon } from "@/components/icons";
import ToastHost from "@/components/ToastHost";

export const metadata: Metadata = {
  title: "Cartly — Grocery delivery from stores near you",
  description: "An independent reference implementation inspired by Instacart. All stores, products and people are fictional. Payments are simulated.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg-app text-text-primary antialiased">
        <CartProvider>
          <Header />
          <main>{children}</main>
          <CartDrawer />
          <ToastHost />
        </CartProvider>
        <footer className="mt-20 border-t border-border-subtle bg-bg-panel">
          <div className="mx-auto grid max-w-7xl gap-8 px-6 py-12 sm:grid-cols-3">
            <div>
              <p className="text-lg font-bold text-accent">Cartly</p>
              <p className="mt-2 max-w-xs text-sm text-text-secondary">Groceries, pharmacy and pet essentials delivered from stores near you. Every store and product here is fictional.</p>
            </div>
            <div className="flex flex-col gap-2 text-sm">
              <p className="font-semibold">Shop</p>
              <Link href="/" className="text-text-secondary hover:underline">All stores</Link>
              <Link href="/deals" className="text-text-secondary hover:underline">Deals</Link>
              <Link href="/recipes" className="text-text-secondary hover:underline">Recipes</Link>
              <Link href="/lists" className="text-text-secondary hover:underline">Your lists</Link>
            </div>
            <div className="flex flex-col gap-3 text-sm text-text-secondary">
              <p className="flex items-center gap-2"><TruckIcon size={18} /> Simulated delivery windows &amp; tracking</p>
              <p className="flex items-center gap-2"><ShieldIcon size={18} /> Test cards only — no real charges, ever</p>
              <p className="text-xs text-text-muted">Independent reference implementation inspired by Instacart, not affiliated with or endorsed by Instacart, Inc.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
