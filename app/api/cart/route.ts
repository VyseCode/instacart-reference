import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { addToCart, clearCart, getCart, setCartBudget } from "@/lib/domain/cart-service";
import { cartAddSchema, cartBudgetSchema } from "@/lib/domain/validation";
export async function GET() {
  try { const u = await requireUser(); return ok(await getCart(u.id)); }
  catch (e) { return errorResponse(e); }
}
export async function POST(req: Request) {
  try {
    const u = await requireUser();
    const body = cartAddSchema.parse(await req.json());
    return ok(await addToCart(u.id, body.productId, body.quantity, body.substitutionPref));
  } catch (e) { return errorResponse(e); }
}
export async function DELETE() {
  try { const u = await requireUser(); return ok(await clearCart(u.id)); }
  catch (e) { return errorResponse(e); }
}
export async function PATCH(req: Request) {
  try {
    const u = await requireUser();
    const body = cartBudgetSchema.parse(await req.json());
    return ok(await setCartBudget(u.id, body.budgetCents));
  } catch (e) { return errorResponse(e); }
}
