import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { deleteAddress, patchAddress } from "@/lib/domain/address-service";
import { addressPatchSchema, objectId } from "@/lib/domain/validation";
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const u = await requireUser();
    const { id } = await ctx.params;
    objectId.parse(id);
    const body = addressPatchSchema.parse(await req.json());
    return ok(await patchAddress(u.id, id, body as Record<string, unknown>));
  } catch (e) { return errorResponse(e); }
}
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const u = await requireUser();
    const { id } = await ctx.params;
    objectId.parse(id);
    await deleteAddress(u.id, id);
    return ok({ deleted: true });
  } catch (e) { return errorResponse(e); }
}
