import { errorResponse, ok } from "@/lib/errors";
import { objectId } from "@/lib/domain/validation";
import { getProductById } from "@/lib/domain/store-service";
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; objectId.parse(id); return ok(await getProductById(id)); }
  catch (e) { return errorResponse(e); }
}
