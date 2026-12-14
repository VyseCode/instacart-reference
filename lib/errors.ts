import { NextResponse } from "next/server";
import { ZodError } from "zod";
export class AppError extends Error {
  status: number; code: string; details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) { super(message); this.status = status; this.code = code; this.details = details; }
}
export const badRequest = (msg = "Validation failed", details?: unknown) => new AppError(400, "bad_request", msg, details);
export const unauthorized = (msg = "Authentication required") => new AppError(401, "unauthorized", msg);
export const forbidden = (msg = "Forbidden") => new AppError(403, "forbidden", msg);
export const notFound = (msg = "Not found") => new AppError(404, "not_found", msg);
export const conflict = (msg = "Conflict") => new AppError(409, "conflict", msg);
export const gone = (msg = "Gone") => new AppError(410, "gone", msg);
export function errorResponse(err: unknown): NextResponse {
  if (err instanceof ZodError) return NextResponse.json({ ok: false, error: { code: "bad_request", message: "Validation failed", details: err.issues } }, { status: 400 });
  if (err instanceof AppError) {
    const body: Record<string, unknown> = { code: err.code, message: err.message };
    if (err.details !== undefined) body.details = err.details;
    return NextResponse.json({ ok: false, error: body }, { status: err.status });
  }
  const e = err as { code?: number; name?: string };
  if (e?.code === 11000) return NextResponse.json({ ok: false, error: { code: "conflict", message: "Duplicate resource" } }, { status: 409 });
  if (e?.name === "CastError") return NextResponse.json({ ok: false, error: { code: "bad_request", message: "Invalid identifier" } }, { status: 400 });
  console.error("[api error]", err);
  return NextResponse.json({ ok: false, error: { code: "internal", message: "Internal server error" } }, { status: 500 });
}
export function ok<T>(data: T, status = 200, meta?: Record<string, unknown>) {
  const body: Record<string, unknown> = { ok: true, data };
  if (meta) body.meta = meta;
  return NextResponse.json(body, { status });
}
