import { setSessionCookie } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { loginUser } from "@/lib/domain/auth-service";
import { loginSchema } from "@/lib/domain/validation";
export async function POST(req: Request) {
  try {
    const body = loginSchema.parse(await req.json());
    const user = await loginUser(body.email, body.password);
    await setSessionCookie({ id: user.id, email: user.email, name: user.name, role: user.role });
    return ok(user);
  } catch (e) { return errorResponse(e); }
}
