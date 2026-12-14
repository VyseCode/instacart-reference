import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { createAddress, listAddresses } from "@/lib/domain/address-service";
import { addressCreateSchema } from "@/lib/domain/validation";
export async function GET() {
  try { const u = await requireUser(); return ok(await listAddresses(u.id)); }
  catch (e) { return errorResponse(e); }
}
export async function POST(req: Request) {
  try {
    const u = await requireUser();
    const body = addressCreateSchema.parse(await req.json());
    return ok(await createAddress(u.id, body), 201);
  } catch (e) { return errorResponse(e); }
}
