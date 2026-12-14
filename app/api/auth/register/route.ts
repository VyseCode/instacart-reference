import { requireUser as _r } from "@/lib/auth";
import { setSessionCookie } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { registerUser } from "@/lib/domain/auth-service";
import { registerSchema } from "@/lib/domain/validation";
void _r;
export async function POST(req: Request) {
  try {
    const body = registerSchema.parse(await req.json());
    const user = await registerUser(body);
    await setSessionCookie({ id: user.id, email: user.email, name: user.name, role: user.role });
    return ok(user, 201);
  } catch (e) { return errorResponse(e); }
}
