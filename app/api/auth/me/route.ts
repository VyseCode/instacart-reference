import { getSessionUser } from "@/lib/auth";
import { ok } from "@/lib/errors";
import { getUserById } from "@/lib/domain/auth-service";
export async function GET() {
  const session = await getSessionUser();
  if (!session) return ok({ user: null });
  const user = await getUserById(session.id);
  return ok({ user });
}
