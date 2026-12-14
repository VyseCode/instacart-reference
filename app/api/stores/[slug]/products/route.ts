import { errorResponse, ok } from "@/lib/errors";
import { clampLimit } from "@/lib/pagination";
import { getStoreBySlug, listStoreProducts } from "@/lib/domain/store-service";
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params;
    const store = await getStoreBySlug(slug);
    const url = new URL(req.url);
    const limit = clampLimit(url.searchParams.get("limit"), 60, 100);
    const products = await listStoreProducts(store.id, { q: url.searchParams.get("q") ?? undefined, aisle: url.searchParams.get("aisle") ?? undefined, limit });
    return ok(products, 200, { total: products.length, store });
  } catch (e) { return errorResponse(e); }
}
