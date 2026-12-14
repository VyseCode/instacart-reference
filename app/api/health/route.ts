import { connectDB } from "@/lib/db";
import { errorResponse, ok } from "@/lib/errors";
export async function GET() {
  try { await connectDB(); return ok({ status: "ok", db: "connected" }); }
  catch (e) { return errorResponse(e); }
}
