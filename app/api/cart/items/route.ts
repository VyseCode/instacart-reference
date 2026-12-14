import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { patchCartItem, removeCartItem } from "@/lib/domain/cart-service";
import { cartItemPatchSchema, objectId } from "@/lib/domain/validation";
import { z } from "zod";
const removeSchema = z.object({ productId: objectId }).strict();
export async function PATCH(req: Request) {
  try {
    const u = await requireUser();
    const body = await req.json() as { productId?: string; quantity?: number; substitutionPref?: string };
    const productId = objectId.parse(body.productId ?? "");
    const patch = cartItemPatchSchema.parse({ quantity: body.quantity, substitutionPref: body.substitutionPref });
    return ok(await patchCartItem(u.id, productId, patch));
  } catch (e) { return errorResponse(e); }
}
export async function DELETE(req: Request) {
  try {
    const u = await requireUser();
    const body = removeSchema.parse(await req.json());
    return ok(await removeCartItem(u.id, body.productId));
  } catch (e) { return errorResponse(e); }
}
