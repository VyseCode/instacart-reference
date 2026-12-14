import { errorResponse, ok } from "@/lib/errors";
import { getStoreBySlug } from "@/lib/domain/store-service";
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try { const { slug } = await ctx.params; return ok(await getStoreBySlug(slug)); }
  catch (e) { return errorResponse(e); }
}
