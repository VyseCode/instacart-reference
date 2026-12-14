import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { addFavorite, listFavorites, removeFavorite } from "@/lib/domain/list-service";
import { favoriteSchema, objectId } from "@/lib/domain/validation";
import { z } from "zod";
export async function GET() {
  try { const u = await requireUser(); return ok(await listFavorites(u.id)); }
  catch (e) { return errorResponse(e); }
}
export async function POST(req: Request) {
  try {
    const u = await requireUser();
    const body = favoriteSchema.parse(await req.json());
    await addFavorite(u.id, body.kind, body.targetId);
    return ok({ favorited: true });
  } catch (e) { return errorResponse(e); }
}
export async function DELETE(req: Request) {
  try {
    const u = await requireUser();
    const url = new URL(req.url);
    const kind = z.enum(["product", "store"]).parse(url.searchParams.get("kind") ?? "");
    const targetId = objectId.parse(url.searchParams.get("targetId") ?? "");
    await removeFavorite(u.id, kind, targetId);
    return ok({ favorited: false });
  } catch (e) { return errorResponse(e); }
}
