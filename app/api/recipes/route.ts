import { errorResponse, ok } from "@/lib/errors";
import { listRecipes } from "@/lib/domain/list-service";
export async function GET() {
  try { return ok(await listRecipes()); }
  catch (e) { return errorResponse(e); }
}
