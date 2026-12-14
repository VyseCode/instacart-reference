import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { createList, listLists } from "@/lib/domain/list-service";
import { listCreateSchema } from "@/lib/domain/validation";
export async function GET() {
  try { const u = await requireUser(); return ok(await listLists(u.id)); }
  catch (e) { return errorResponse(e); }
}
export async function POST(req: Request) {
  try {
    const u = await requireUser();
    const body = listCreateSchema.parse(await req.json());
    return ok(await createList(u.id, body.name, body.description), 201);
  } catch (e) { return errorResponse(e); }
}
