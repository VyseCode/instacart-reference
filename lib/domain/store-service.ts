import { connectDB } from "../db";
import { notFound } from "../errors";
import { escapeRegex } from "../pagination";
import { cleanQuery } from "../search";
import { Product, Store } from "@/models";
import { toProductDTO, toStoreDTO } from "./serialize";
import type { ProductDTO, StoreDTO } from "./types";

export async function listStores(opts: { q?: string; category?: string; limit: number }): Promise<StoreDTO[]> {
  await connectDB();
  const filter: Record<string, unknown> = {};
  const q = cleanQuery(opts.q);
  if (q.length >= 2) filter.name = { $regex: escapeRegex(q), $options: "i" };
  if (opts.category && opts.category !== "all") filter.category = opts.category;
  const docs = await Store.find(filter).sort({ name: 1 }).limit(opts.limit).select("name slug category tagline deliveryFeeCents minimumCents opensAtHour closesAtHour ratingAvg ratingCount hue hue2 aisles").lean();
  return docs.map((d) => toStoreDTO(d as unknown as Record<string, unknown>));
}
export async function getStoreBySlug(slug: string): Promise<StoreDTO> {
  await connectDB();
  const doc = await Store.findOne({ slug }).lean();
  if (!doc) throw notFound("Store not found");
  return toStoreDTO(doc as unknown as Record<string, unknown>);
}
export async function getStoreById(id: string): Promise<StoreDTO> {
  await connectDB();
  const doc = await Store.findById(id).lean();
  if (!doc) throw notFound("Store not found");
  return toStoreDTO(doc as unknown as Record<string, unknown>);
}
export async function listStoreProducts(storeId: string, opts: { q?: string; aisle?: string; limit: number }): Promise<ProductDTO[]> {
  await connectDB();
  const filter: Record<string, unknown> = { storeId };
  const q = cleanQuery(opts.q);
  if (q.length >= 2) filter.$or = [{ name: { $regex: escapeRegex(q), $options: "i" } }, { brand: { $regex: escapeRegex(q), $options: "i" } }];
  if (opts.aisle) filter.aisle = opts.aisle;
  const docs = await Product.find(filter).sort({ name: 1 }).limit(opts.limit).lean();
  return docs.map((d) => toProductDTO(d as unknown as Record<string, unknown>));
}
export async function getProductById(id: string): Promise<ProductDTO> {
  await connectDB();
  const doc = await Product.findById(id).lean();
  if (!doc) throw notFound("Product not found");
  return toProductDTO(doc as unknown as Record<string, unknown>);
}
export async function listDeals(limit: number): Promise<ProductDTO[]> {
  await connectDB();
  const docs = await Product.find({ isDeal: true, salePriceCents: { $ne: null } }).sort({ createdAt: -1 }).limit(limit).lean();
  return docs.map((d) => toProductDTO(d as unknown as Record<string, unknown>));
}
export async function searchProducts(qRaw: string, limit: number): Promise<{ products: ProductDTO[]; stores: StoreDTO[] }> {
  await connectDB();
  const q = cleanQuery(qRaw);
  if (q.length < 2) return { products: [], stores: [] };
  const rx = escapeRegex(q);
  const [products, stores] = await Promise.all([
    Product.find({ $or: [{ name: { $regex: rx, $options: "i" } }, { brand: { $regex: rx, $options: "i" } }, { aisle: { $regex: rx, $options: "i" } }] }).sort({ name: 1 }).limit(limit).lean(),
    Store.find({ name: { $regex: rx, $options: "i" } }).sort({ name: 1 }).limit(Math.min(limit, 20)).lean(),
  ]);
  return {
    products: products.map((d) => toProductDTO(d as unknown as Record<string, unknown>)),
    stores: stores.map((d) => toStoreDTO(d as unknown as Record<string, unknown>)),
  };
}
