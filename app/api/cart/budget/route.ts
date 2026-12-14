import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { setCartBudget } from "@/lib/domain/cart-service";
import { cartBudgetSchema } from "@/lib/domain/validation";
export async function PATCH(req: Request) {
  try {
    const u = await requireUser();
    const body = cartBudgetSchema.parse(await req.json());
    return ok(await setCartBudget(u.id, body.budgetCents));
  } catch (e) { return errorResponse(e); }
}
