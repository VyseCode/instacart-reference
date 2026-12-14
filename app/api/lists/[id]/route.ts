import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { addListItem, addListToCart, deleteList, getList, patchList, removeListItem } from "@/lib/domain/list-service";
import { listItemSchema, listPatchSchema, objectId } from "@/lib/domain/validation";
import { z } from "zod";
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { const u = await requireUser(); const { id } = await ctx.params; objectId.parse(id); return ok(await getList(u.id, id)); }
  catch (e) { return errorResponse(e); }
}
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const u = await requireUser(); const { id } = await ctx.params; objectId.parse(id);
    const body = listPatchSchema.parse(await req.json());
    return ok(await patchList(u.id, id, body));
  } catch (e) { return errorResponse(e); }
}
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { const u = await requireUser(); const { id } = await ctx.params; objectId.parse(id); await deleteList(u.id, id); return ok({ deleted: true }); }
  catch (e) { return errorResponse(e); }
}
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const u = await requireUser(); const { id } = await ctx.params; objectId.parse(id);
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    if (body.action === "add-to-cart") return ok(await addListToCart(u.id, id));
    const item = listItemSchema.parse(body);
    return ok(await addListItem(u.id, id, item.productId, item.quantity));
  } catch (e) { return errorResponse(e); }
}
const removeItemSchema = z.object({ productId: objectId }).strict();
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const u = await requireUser(); const { id } = await ctx.params; objectId.parse(id);
    const body = removeItemSchema.parse(await req.json());
    return ok(await removeListItem(u.id, id, body.productId));
  } catch (e) { return errorResponse(e); }
}
