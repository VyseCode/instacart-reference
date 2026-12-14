import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { env } from "./env";
import { unauthorized } from "./errors";
export const COOKIE_NAME = "cartly_session";
export interface SessionUser { id: string; email: string; name: string; role: "customer" | "shopper"; }
function secret() { return new TextEncoder().encode(env().JWT_SECRET); }
export async function signToken(user: SessionUser): Promise<string> {
  return new SignJWT({ email: user.email, name: user.name, role: user.role }).setProtectedHeader({ alg: "HS256" }).setSubject(user.id).setIssuedAt().setExpirationTime("7d").sign(secret());
}
export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    return { id: payload.sub, email: String(payload.email ?? ""), name: String(payload.name ?? ""), role: payload.role === "shopper" ? "shopper" : "customer" };
  } catch { return null; }
}
export async function setSessionCookie(user: SessionUser) {
  const token = await signToken(user);
  const store = await cookies();
  store.set(COOKIE_NAME, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7, secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE === "1" });
}
export async function clearSessionCookie() { const store = await cookies(); store.delete(COOKIE_NAME); }
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw unauthorized();
  return user;
}
