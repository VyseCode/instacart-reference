import { connectDB } from "../db";
import { badRequest, conflict, notFound } from "../errors";
import { Cart, Product, Store } from "@/models";
import { emptyCartDTO, toProductDTO } from "./serialize";
import type { CartDTO } from "./types";

type CartItemLean = { productId: { toString(): string }; quantity: number; substitutionPref: string };

export async function getCart(userId: string): Promise<CartDTO> {
  await connectDB();
  const cart = await Cart.findOne({ userId }).lean();
  if (!cart || !cart.items?.length) {
    if (!cart) return emptyCartDTO();
    return { id: String(cart._id), storeId: cart.storeId ? String(cart.storeId) : null, storeName: null, items: [], itemCount: 0, subtotalCents: 0, budgetCents: cart.budgetCents ?? null, budgetRemainingCents: cart.budgetCents ?? null };
  }
  const ids = (cart.items as CartItemLean[]).map((i) => i.productId);
  const products = await Product.find({ _id: { $in: ids } }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));
  let storeName: string | null = null;
  if (cart.storeId) {
    const store = await Store.findById(cart.storeId).select("name").lean();
    storeName = store ? String(store.name) : null;
  }
  let subtotal = 0; let count = 0;
  const items = (cart.items as CartItemLean[]).map((it) => {
    const p = byId.get(String(it.productId));
    const dto = p ? toProductDTO(p as unknown as Record<string, unknown>) : null;
    const unit = dto ? dto.effectivePriceCents : 0;
    const line = unit * it.quantity;
    subtotal += line; count += it.quantity;
    return {
      productId: String(it.productId), name: dto?.name ?? "Unavailable item", brand: dto?.brand ?? "",
      quantity: it.quantity, unitPriceCents: unit, lineTotalCents: line,
      substitutionPref: it.substitutionPref ?? "replace", stock: dto?.stock ?? 0, hue: dto?.hue ?? 100, hue2: dto?.hue2 ?? 140,
    };
  });
  const budget = cart.budgetCents ?? null;
  return {
    id: String(cart._id), storeId: cart.storeId ? String(cart.storeId) : null, storeName, items,
    itemCount: count, subtotalCents: subtotal, budgetCents: budget,
    budgetRemainingCents: budget === null ? null : budget - subtotal,
  };
}

async function ensureCart(userId: string) {
  let cart = await Cart.findOne({ userId });
  if (!cart) cart = await Cart.create({ userId, items: [], storeId: null });
  return cart;
}

export async function addToCart(userId: string, productId: string, quantity: number, substitutionPref: string): Promise<CartDTO> {
  await connectDB();
  const product = await Product.findById(productId).lean();
  if (!product) throw notFound("Product not found");
  if (product.stock <= 0) throw badRequest("Product is out of stock");
  const cart = await ensureCart(userId);
  if (cart.storeId && String(cart.storeId) !== String(product.storeId)) {
    throw conflict("Cart already has items from another store. Clear the cart first.");
  }
  const items = (cart.items as unknown as { productId: { toString(): string }; quantity: number; substitutionPref: string }[]);
  const existing = items.find((i) => String(i.productId) === productId);
  const newQty = (existing?.quantity ?? 0) + quantity;
  if (newQty > product.stock) throw badRequest(`Only ${product.stock} in stock`);
  if (existing) { existing.quantity = newQty; existing.substitutionPref = substitutionPref as never; }
  else items.push({ productId: product._id, quantity, substitutionPref: substitutionPref as never });
  cart.storeId = product.storeId;
  cart.markModified("items");
  await cart.save();
  return getCart(userId);
}

export async function patchCartItem(userId: string, productId: string, patch: { quantity?: number; substitutionPref?: string }): Promise<CartDTO> {
  await connectDB();
  const cart = await Cart.findOne({ userId });
  if (!cart) throw notFound("Cart not found");
  const items = cart.items as unknown as { productId: { toString(): string }; quantity: number; substitutionPref: string }[];
  const idx = items.findIndex((i) => String(i.productId) === productId);
  if (idx === -1) throw notFound("Item not in cart");
  if (patch.quantity !== undefined) {
    if (patch.quantity === 0) {
      items.splice(idx, 1);
      if (items.length === 0) cart.storeId = null;
      cart.markModified("items");
      await cart.save();
      return getCart(userId);
    }
    const product = await Product.findById(productId).lean();
    if (product && patch.quantity > product.stock) throw badRequest(`Only ${product.stock} in stock`);
    items[idx].quantity = patch.quantity;
  }
  if (patch.substitutionPref !== undefined) items[idx].substitutionPref = patch.substitutionPref;
  cart.markModified("items");
  await cart.save();
  return getCart(userId);
}

export async function removeCartItem(userId: string, productId: string): Promise<CartDTO> {
  await connectDB();
  const cart = await Cart.findOne({ userId });
  if (!cart) return emptyCartDTO();
  const items = cart.items as unknown as { productId: { toString(): string } }[];
  const filtered = items.filter((i) => String(i.productId) !== productId);
  cart.items = filtered as never;
  if (filtered.length === 0) cart.storeId = null;
  cart.markModified("items");
  await cart.save();
  return getCart(userId);
}

export async function clearCart(userId: string): Promise<CartDTO> {
  await connectDB();
  const cart = await Cart.findOne({ userId });
  if (cart) { cart.items = []; cart.storeId = null; cart.markModified("items"); await cart.save(); }
  return getCart(userId);
}

export async function setCartBudget(userId: string, budgetCents: number | null): Promise<CartDTO> {
  await connectDB();
  const cart = await ensureCart(userId);
  cart.budgetCents = budgetCents;
  await cart.save();
  return getCart(userId);
}

export async function addManyToCart(userId: string, entries: { productId: string; quantity: number }[]): Promise<{ cart: CartDTO; added: number; skipped: string[] }> {
  await connectDB();
  const skipped: string[] = [];
  let added = 0;
  let targetStoreId: string | null = null;
  for (const e of entries) {
    const product = await Product.findById(e.productId).lean();
    if (!product || product.stock <= 0) { skipped.push(e.productId); continue; }
    if (!targetStoreId) targetStoreId = String(product.storeId);
    if (String(product.storeId) !== targetStoreId) { skipped.push(e.productId); continue; }
    try {
      await addToCart(userId, e.productId, e.quantity, "replace");
      added++;
    } catch { skipped.push(e.productId); }
  }
  const cart = await getCart(userId);
  return { cart, added, skipped };
}
