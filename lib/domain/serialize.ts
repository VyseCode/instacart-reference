import { discountPercent, unitPriceCents } from "../money";
import type { CartDTO, OrderDTO, ProductDTO, PublicUser, StoreDTO } from "./types";

export function isStoreOpen(opens: number, closes: number, now = new Date()): boolean {
  const h = now.getHours();
  if (closes <= opens) return h >= opens || h < closes;
  return h >= opens && h < closes;
}
export function toPublicUser(u: Record<string, unknown>): PublicUser {
  const prefs = (u.preferences as Record<string, unknown> | undefined) ?? {};
  return {
    id: String(u._id ?? u.id ?? ""),
    email: String(u.email ?? ""),
    name: String(u.name ?? ""),
    role: u.role === "shopper" ? "shopper" : "customer",
    phone: String(u.phone ?? ""),
    preferences: { emailOffers: Boolean(prefs.emailOffers ?? true), smsUpdates: Boolean(prefs.smsUpdates ?? false), priorityDelivery: Boolean(prefs.priorityDelivery ?? false) },
  };
}
export function toStoreDTO(s: Record<string, unknown>): StoreDTO {
  const opens = Number(s.opensAtHour ?? 7); const closes = Number(s.closesAtHour ?? 22);
  return {
    id: String(s._id ?? s.id ?? ""), name: String(s.name ?? ""), slug: String(s.slug ?? ""), category: String(s.category ?? "grocery"),
    tagline: String(s.tagline ?? ""), deliveryFeeCents: Number(s.deliveryFeeCents ?? 0), minimumCents: Number(s.minimumCents ?? 0),
    opensAtHour: opens, closesAtHour: closes, isOpen: isStoreOpen(opens, closes),
    ratingAvg: Number(s.ratingAvg ?? 0), ratingCount: Number(s.ratingCount ?? 0),
    hue: Number(s.hue ?? 120), hue2: Number(s.hue2 ?? 160), aisles: Array.isArray(s.aisles) ? (s.aisles as string[]) : [],
  };
}
export function toProductDTO(p: Record<string, unknown>): ProductDTO {
  const price = Number(p.priceCents ?? 0);
  const saleRaw = p.salePriceCents;
  const sale = saleRaw === null || saleRaw === undefined ? null : Number(saleRaw);
  const effective = sale !== null && sale < price ? sale : price;
  return {
    id: String(p._id ?? p.id ?? ""), storeId: String(p.storeId ?? ""), name: String(p.name ?? ""), brand: String(p.brand ?? ""),
    aisle: String(p.aisle ?? ""), priceCents: price, salePriceCents: sale, effectivePriceCents: effective,
    unitLabel: String(p.unitLabel ?? ""), unitPriceCents: unitPriceCents(effective, Number(p.unitSize ?? 0)),
    stock: Number(p.stock ?? 0), hue: Number(p.hue ?? 100), hue2: Number(p.hue2 ?? 140),
    description: String(p.description ?? ""), isDeal: Boolean(p.isDeal), discountPercent: discountPercent(price, sale),
  };
}
export function toOrderDTO(o: Record<string, unknown>): OrderDTO {
  const items = Array.isArray(o.items) ? (o.items as Record<string, unknown>[]) : [];
  return {
    id: String(o._id ?? o.id ?? ""), storeId: String(o.storeId ?? ""), storeName: String(o.storeName ?? ""),
    status: String(o.status ?? "shopping"), deliveryWindow: String(o.deliveryWindow ?? ""), addressLabel: String(o.addressLabel ?? ""),
    subtotalCents: Number(o.subtotalCents ?? 0), deliveryFeeCents: Number(o.deliveryFeeCents ?? 0), serviceFeeCents: Number(o.serviceFeeCents ?? 0),
    priorityFeeCents: Number(o.priorityFeeCents ?? 0), taxCents: Number(o.taxCents ?? 0), tipCents: Number(o.tipCents ?? 0), totalCents: Number(o.totalCents ?? 0),
    paymentLast4: String(o.paymentLast4 ?? "4242"), isPriority: Boolean(o.isPriority),
    rating: o.rating === null || o.rating === undefined ? null : Number(o.rating), ratingComment: String(o.ratingComment ?? ""),
    createdAt: o.createdAt instanceof Date ? o.createdAt.toISOString() : String(o.createdAt ?? ""),
    items: items.map((it) => ({
      productId: it.productId ? String(it.productId) : null, name: String(it.name ?? ""), brand: String(it.brand ?? ""),
      unitPriceCents: Number(it.unitPriceCents ?? 0), quantity: Number(it.quantity ?? 0), lineTotalCents: Number(it.lineTotalCents ?? 0),
      substitutionPref: String(it.substitutionPref ?? "replace"),
    })),
  };
}
export function emptyCartDTO(): CartDTO {
  return { id: "", storeId: null, storeName: null, items: [], itemCount: 0, subtotalCents: 0, budgetCents: null, budgetRemainingCents: null };
}
