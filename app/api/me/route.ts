import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { getUserById, patchMe } from "@/lib/domain/auth-service";
import { mePatchSchema } from "@/lib/domain/validation";
export async function GET() {
  try { const u = await requireUser(); return ok(await getUserById(u.id)); }
  catch (e) { return errorResponse(e); }
}
export async function PATCH(req: Request) {
  try {
    const u = await requireUser();
    const body = mePatchSchema.parse(await req.json());
    return ok(await patchMe(u.id, body as { name?: string; phone?: string; preferences?: Record<string, boolean> }));
  } catch (e) { return errorResponse(e); }
}
