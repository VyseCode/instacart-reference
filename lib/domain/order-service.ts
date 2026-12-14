import { connectDB } from "../db";
import { badRequest, conflict, notFound } from "../errors";
import { publish } from "../events";
import { PRIORITY_FEE_CENTS, SERVICE_FEE_CENTS, taxCents } from "../money";
import { Address, Cart, Order, Product, Store } from "@/models";
import { getCart } from "./cart-service";
import { toOrderDTO } from "./serialize";
import type { OrderDTO } from "./types";

export function deliveryWindows(storeOpens: number, storeCloses: number): { label: string; available: boolean; isPriority: boolean }[] {
  const slots = [
    { label: "Within 2 hours", start: 0, hours: 2 },
    { label: "Today 4–6 PM", start: 16, hours: 2 },
    { label: "Today 6–8 PM", start: 18, hours: 2 },
    { label: "Tomorrow 9–11 AM", start: 9, hours: 2 },
    { label: "Tomorrow 12–2 PM", start: 12, hours: 2 },
    { label: "Tomorrow 5–7 PM", start: 17, hours: 2 },
  ];
  const nowHour = new Date().getHours();
  return slots.map((s, i) => {
    const isToday = i < 3;
    const available = isToday ? s.start >= nowHour && s.start < storeCloses && s.start >= storeOpens : true;
    return { label: s.label, available, isPriority: i === 0 };
  });
}

export async function getWindowsForStore(storeId: string) {
  await connectDB();
  const store = await Store.findById(storeId).lean();
  if (!store) throw notFound("Store not found");
  return { storeId, windows: deliveryWindows(Number(store.opensAtHour ?? 7), Number(store.closesAtHour ?? 22)), priorityFeeCents: PRIORITY_FEE_CENTS };
}

export async function checkout(userId: string, input: { addressId?: string; deliveryWindow: string; tipCents: number; isPriority: boolean; paymentLast4: string }): Promise<OrderDTO> {
  await connectDB();
  const cart = await getCart(userId);
  if (!cart.items.length || !cart.storeId) throw badRequest("Your cart is empty");
  const store = await Store.findById(cart.storeId).lean();
  if (!store) throw notFound("Store not found");
  if (cart.subtotalCents < Number(store.minimumCents)) {
    throw badRequest(`This store has a $${(Number(store.minimumCents) / 100).toFixed(2)} minimum. Add more items to check out.`);
  }
  let addressLabel = "Default address";
  let addressId: string | undefined;
  if (input.addressId) {
    const addr = await Address.findOne({ _id: input.addressId, userId }).lean();
    if (!addr) throw notFound("Address not found");
    addressLabel = `${addr.label} — ${addr.street}, ${addr.city}`;
    addressId = String(addr._id);
  } else {
    const addr = await Address.findOne({ userId, isDefault: true }).lean() ?? await Address.findOne({ userId }).lean();
    if (addr) { addressLabel = `${addr.label} — ${addr.street}, ${addr.city}`; addressId = String(addr._id); }
  }
  const windows = deliveryWindows(Number(store.opensAtHour ?? 7), Number(store.closesAtHour ?? 22));
  const chosen = windows.find((w) => w.label === input.deliveryWindow);
  if (!chosen) throw badRequest("Please choose a valid delivery window");
  if (!chosen.available) throw badRequest("That delivery window is no longer available");
  const subtotal = cart.subtotalCents;
  const deliveryFee = Number(store.deliveryFeeCents ?? 0);
  const serviceFee = SERVICE_FEE_CENTS;
  const priorityFee = input.isPriority ? PRIORITY_FEE_CENTS : 0;
  const tax = taxCents(subtotal);
  const total = subtotal + deliveryFee + serviceFee + priorityFee + tax + input.tipCents;
  const order = await Order.create({
    userId, storeId: cart.storeId, storeName: String(store.name),
    items: cart.items.map((it) => ({ productId: it.productId, name: it.name, brand: it.brand, unitPriceCents: it.unitPriceCents, quantity: it.quantity, lineTotalCents: it.lineTotalCents, substitutionPref: it.substitutionPref })),
    addressId, addressLabel, deliveryWindow: input.deliveryWindow, status: "shopping",
    subtotalCents: subtotal, deliveryFeeCents: deliveryFee, serviceFeeCents: serviceFee, priorityFeeCents: priorityFee,
    taxCents: tax, tipCents: input.tipCents, totalCents: total, paymentLast4: input.paymentLast4,
    isPriority: input.isPriority, statusChangedAt: new Date(),
  });
  // decrement stock (best effort, clamped at 0)
  for (const it of cart.items) {
    await Product.updateOne({ _id: it.productId, stock: { $gte: it.quantity } }, { $inc: { stock: -it.quantity } });
  }
  const cartDoc = await Cart.findOne({ userId });
  if (cartDoc) { cartDoc.items = []; cartDoc.storeId = null; cartDoc.markModified("items"); await cartDoc.save(); }
  publish({ type: "order.created", entity: "order", entityId: String(order._id), payload: { totalCents: total } });
  return toOrderDTO(order.toObject() as Record<string, unknown>);
}

const ADVANCE_MS = 45_000; // simulated: shopping -> delivering -> delivered over time
export function advanceStatus(order: Record<string, unknown>): string {
  const status = String(order.status ?? "shopping");
  if (status === "delivered" || status === "cancelled") return status;
  const changed = order.statusChangedAt instanceof Date ? order.statusChangedAt.getTime() : new Date(String(order.statusChangedAt ?? "")).getTime();
  const elapsed = Date.now() - (Number.isNaN(changed) ? Date.now() : changed);
  if (status === "shopping" && elapsed >= ADVANCE_MS) return "delivering";
  if (status === "delivering" && elapsed >= ADVANCE_MS * 2) return "delivered";
  return status;
}

export async function listOrders(userId: string, limit: number, page: number): Promise<{ orders: OrderDTO[]; total: number }> {
  await connectDB();
  const total = await Order.countDocuments({ userId });
  const docs = await Order.find({ userId }).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean();
  const orders: OrderDTO[] = [];
  for (const d of docs) {
    const rec = d as unknown as Record<string, unknown>;
    const next = advanceStatus(rec);
    if (next !== String(rec.status)) {
      await Order.updateOne({ _id: rec._id }, { $set: { status: next, statusChangedAt: new Date() } });
      rec.status = next;
    }
    orders.push(toOrderDTO(rec));
  }
  return { orders, total };
}

export async function getOrder(userId: string, id: string): Promise<OrderDTO> {
  await connectDB();
  const doc = await Order.findOne({ _id: id, userId }).lean();
  if (!doc) throw notFound("Order not found");
  const rec = doc as unknown as Record<string, unknown>;
  const next = advanceStatus(rec);
  if (next !== String(rec.status)) {
    await Order.updateOne({ _id: id }, { $set: { status: next, statusChangedAt: new Date() } });
    rec.status = next;
  }
  return toOrderDTO(rec);
}

export async function reorder(userId: string, id: string): Promise<{ added: number; skipped: number }> {
  await connectDB();
  const order = await Order.findOne({ _id: id, userId }).lean();
  if (!order) throw notFound("Order not found");
  const { addManyToCart } = await import("./cart-service");
  const entries = (order.items as { productId?: { toString(): string } | string; quantity: number }[])
    .filter((it) => it.productId)
    .map((it) => ({ productId: String(it.productId), quantity: it.quantity }));
  const res = await addManyToCart(userId, entries);
  return { added: res.added, skipped: res.skipped.length };
}

export async function rateOrder(userId: string, id: string, rating: number, comment: string): Promise<OrderDTO> {
  await connectDB();
  const doc = await Order.findOne({ _id: id, userId }).lean();
  if (!doc) throw notFound("Order not found");
  if (doc.rating !== null && doc.rating !== undefined) throw conflict("You have already rated this order");
  const updated = await Order.findOneAndUpdate({ _id: id, userId }, { $set: { rating, ratingComment: comment } }, { new: true }).lean();
  return toOrderDTO(updated as unknown as Record<string, unknown>);
}

export async function listShopperOrders(limit: number): Promise<OrderDTO[]> {
  await connectDB();
  const docs = await Order.find({ status: { $in: ["shopping", "delivering"] } }).sort({ createdAt: 1 }).limit(limit).lean();
  const out: OrderDTO[] = [];
  for (const d of docs) {
    const rec = d as unknown as Record<string, unknown>;
    const next = advanceStatus(rec);
    if (next !== String(rec.status)) { await Order.updateOne({ _id: rec._id }, { $set: { status: next, statusChangedAt: new Date() } }); rec.status = next; }
    out.push(toOrderDTO(rec));
  }
  return out;
}

export async function advanceShopperOrder(orderId: string, nextStatus: string): Promise<OrderDTO> {
  await connectDB();
  const doc = await Order.findById(orderId).lean();
  if (!doc) throw notFound("Order not found");
  const current = String(doc.status);
  const legal: Record<string, string> = { shopping: "delivering", delivering: "delivered" };
  if (legal[current] !== nextStatus) throw conflict(`Cannot move order from ${current} to ${nextStatus}`);
  const updated = await Order.findByIdAndUpdate(orderId, { $set: { status: nextStatus, statusChangedAt: new Date() } }, { new: true }).lean();
  publish({ type: "order.status", entity: "order", entityId: orderId, payload: { status: nextStatus } });
  return toOrderDTO(updated as unknown as Record<string, unknown>);
}

export async function reorderSuggestions(userId: string, limit: number): Promise<{ productId: string; name: string; brand: string; timesOrdered: number; lastOrderedAt: string }[]> {
  await connectDB();
  const orders = await Order.find({ userId, status: { $in: ["delivered", "delivering", "shopping"] } }).sort({ createdAt: -1 }).limit(50).select("items createdAt").lean();
  const counts = new Map<string, { name: string; brand: string; times: number; last: Date }>();
  for (const o of orders) {
    for (const it of (o.items as { productId?: unknown; name: string; brand: string }[])) {
      if (!it.productId) continue;
      const key = String(it.productId);
      const prev = counts.get(key);
      const when = o.createdAt instanceof Date ? o.createdAt : new Date(String(o.createdAt));
      if (prev) { prev.times++; if (when > prev.last) prev.last = when; }
      else counts.set(key, { name: it.name, brand: it.brand, times: 1, last: when });
    }
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1].times - a[1].times || b[1].last.getTime() - a[1].last.getTime()).slice(0, limit);
  if (sorted.length) return sorted.map(([productId, v]) => ({ productId, name: v.name, brand: v.brand, timesOrdered: v.times, lastOrderedAt: v.last.toISOString() }));
  const popular = await Product.find({ isDeal: true }).sort({ createdAt: -1 }).limit(limit).select("name brand").lean();
  return popular.map((p) => ({ productId: String(p._id), name: String(p.name), brand: String(p.brand ?? ""), timesOrdered: 0, lastOrderedAt: "" }));
}
