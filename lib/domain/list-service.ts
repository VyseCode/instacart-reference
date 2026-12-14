import { connectDB } from "../db";
import { notFound } from "../errors";
import { Favorite, Product, ShoppingList, Recipe, Store } from "@/models";
import { toProductDTO, toStoreDTO } from "./serialize";
import type { ProductDTO, StoreDTO } from "./types";

export async function listFavorites(userId: string): Promise<{ products: ProductDTO[]; stores: StoreDTO[] }> {
  await connectDB();
  const favs = await Favorite.find({ userId }).sort({ createdAt: -1 }).limit(200).lean();
  const productIds = favs.filter((f) => f.kind === "product").map((f) => f.targetId);
  const storeIds = favs.filter((f) => f.kind === "store").map((f) => f.targetId);
  const [products, stores] = await Promise.all([
    productIds.length ? Product.find({ _id: { $in: productIds } }).lean() : Promise.resolve([]),
    storeIds.length ? Store.find({ _id: { $in: storeIds } }).lean() : Promise.resolve([]),
  ]);
  return {
    products: products.map((d) => toProductDTO(d as unknown as Record<string, unknown>)),
    stores: stores.map((d) => toStoreDTO(d as unknown as Record<string, unknown>)),
  };
}
export async function addFavorite(userId: string, kind: "product" | "store", targetId: string): Promise<void> {
  await connectDB();
  if (kind === "product") { const p = await Product.findById(targetId).lean(); if (!p) throw notFound("Product not found"); }
  else { const s = await Store.findById(targetId).lean(); if (!s) throw notFound("Store not found"); }
  await Favorite.updateOne({ userId, kind, targetId }, { $setOnInsert: { userId, kind, targetId } }, { upsert: true });
}
export async function removeFavorite(userId: string, kind: "product" | "store", targetId: string): Promise<void> {
  await connectDB();
  await Favorite.deleteOne({ userId, kind, targetId });
}
export async function isFavorite(userId: string, kind: "product" | "store", targetId: string): Promise<boolean> {
  await connectDB();
  const doc = await Favorite.findOne({ userId, kind, targetId }).lean();
  return Boolean(doc);
}

export interface ListDTO { id: string; name: string; description: string; items: { productId: string; quantity: number; name: string; brand: string; priceCents: number }[]; itemCount: number; }
async function hydrateList(doc: Record<string, unknown>): Promise<ListDTO> {
  const rawItems = (doc.items as { productId: unknown; quantity: number }[]) ?? [];
  const ids = rawItems.map((i) => String(i.productId));
  const products = ids.length ? await Product.find({ _id: { $in: ids } }).lean() : [];
  const byId = new Map(products.map((p) => [String(p._id), p]));
  return {
    id: String(doc._id ?? ""), name: String(doc.name ?? ""), description: String(doc.description ?? ""),
    items: rawItems.map((i) => {
      const p = byId.get(String(i.productId));
      const dto = p ? toProductDTO(p as unknown as Record<string, unknown>) : null;
      return { productId: String(i.productId), quantity: i.quantity, name: dto?.name ?? "Unavailable", brand: dto?.brand ?? "", priceCents: dto?.effectivePriceCents ?? 0 };
    }),
    itemCount: rawItems.length,
  };
}
export async function listLists(userId: string): Promise<ListDTO[]> {
  await connectDB();
  const docs = await ShoppingList.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
  const out: ListDTO[] = [];
  for (const d of docs) out.push(await hydrateList(d as unknown as Record<string, unknown>));
  return out;
}
export async function createList(userId: string, name: string, description: string): Promise<ListDTO> {
  await connectDB();
  const doc = await ShoppingList.create({ userId, name, description, items: [] });
  return hydrateList(doc.toObject() as Record<string, unknown>);
}
export async function getList(userId: string, id: string): Promise<ListDTO> {
  await connectDB();
  const doc = await ShoppingList.findOne({ _id: id, userId }).lean();
  if (!doc) throw notFound("List not found");
  return hydrateList(doc as unknown as Record<string, unknown>);
}
export async function patchList(userId: string, id: string, patch: { name?: string; description?: string }): Promise<ListDTO> {
  await connectDB();
  const doc = await ShoppingList.findOneAndUpdate({ _id: id, userId }, { $set: patch }, { new: true }).lean();
  if (!doc) throw notFound("List not found");
  return hydrateList(doc as unknown as Record<string, unknown>);
}
export async function deleteList(userId: string, id: string): Promise<void> {
  await connectDB();
  const res = await ShoppingList.deleteOne({ _id: id, userId });
  if (res.deletedCount === 0) throw notFound("List not found");
}
export async function addListItem(userId: string, listId: string, productId: string, quantity: number): Promise<ListDTO> {
  await connectDB();
  const product = await Product.findById(productId).lean();
  if (!product) throw notFound("Product not found");
  const doc = await ShoppingList.findOne({ _id: listId, userId });
  if (!doc) throw notFound("List not found");
  const items = doc.items as unknown as { productId: { toString(): string }; quantity: number }[];
  const existing = items.find((i) => String(i.productId) === productId);
  if (existing) existing.quantity = Math.min(99, existing.quantity + quantity);
  else items.push({ productId: product._id, quantity } as never);
  doc.markModified("items");
  await doc.save();
  return hydrateList(doc.toObject() as Record<string, unknown>);
}
export async function removeListItem(userId: string, listId: string, productId: string): Promise<ListDTO> {
  await connectDB();
  const doc = await ShoppingList.findOne({ _id: listId, userId });
  if (!doc) throw notFound("List not found");
  const items = doc.items as unknown as { productId: { toString(): string } }[];
  doc.items = items.filter((i) => String(i.productId) !== productId) as never;
  doc.markModified("items");
  await doc.save();
  return hydrateList(doc.toObject() as Record<string, unknown>);
}
export async function addListToCart(userId: string, listId: string): Promise<{ added: number; skipped: number }> {
  await connectDB();
  const doc = await ShoppingList.findOne({ _id: listId, userId }).lean();
  if (!doc) throw notFound("List not found");
  const { addManyToCart } = await import("./cart-service");
  const entries = ((doc.items as { productId: unknown; quantity: number }[]) ?? []).map((i) => ({ productId: String(i.productId), quantity: i.quantity }));
  const res = await addManyToCart(userId, entries);
  return { added: res.added, skipped: res.skipped.length };
}

export interface RecipeDTO { id: string; name: string; slug: string; description: string; minutes: number; servings: number; hue: number; hue2: number; ingredients: ProductDTO[]; }
export async function listRecipes(): Promise<RecipeDTO[]> {
  await connectDB();
  const docs = await Recipe.find({}).sort({ name: 1 }).limit(50).lean();
  const out: RecipeDTO[] = [];
  for (const d of docs) {
    const ids = (d.ingredientProductIds as unknown[]) ?? [];
    const products = ids.length ? await Product.find({ _id: { $in: ids } }).lean() : [];
    const byId = new Map(products.map((p) => [String(p._id), p]));
    out.push({
      id: String(d._id), name: String(d.name), slug: String(d.slug), description: String(d.description ?? ""),
      minutes: Number(d.minutes ?? 30), servings: Number(d.servings ?? 4), hue: Number(d.hue ?? 30), hue2: Number(d.hue2 ?? 60),
      ingredients: ids.map((id) => byId.get(String(id))).filter(Boolean).map((p) => toProductDTO(p as unknown as Record<string, unknown>)),
    });
  }
  return out;
}
export async function addRecipeToCart(userId: string, recipeId: string): Promise<{ added: number; skipped: number }> {
  await connectDB();
  const doc = await Recipe.findById(recipeId).lean();
  if (!doc) throw notFound("Recipe not found");
  const { addManyToCart } = await import("./cart-service");
  const entries = ((doc.ingredientProductIds as unknown[]) ?? []).map((id) => ({ productId: String(id), quantity: 1 }));
  const res = await addManyToCart(userId, entries);
  return { added: res.added, skipped: res.skipped.length };
}
