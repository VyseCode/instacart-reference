import mongoose from "mongoose";
import { env } from "./env";
declare global { var __mongooseCache: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null }; }
const cache = globalThis.__mongooseCache ?? (globalThis.__mongooseCache = { conn: null, promise: null });
export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;
  if (!cache.promise) cache.promise = mongoose.connect(env().MONGODB_URI, { bufferCommands: false, maxPoolSize: 20 });
  try { cache.conn = await cache.promise; } catch (err) { cache.promise = null; throw err; }
  return cache.conn;
}
