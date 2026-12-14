import bcrypt from "bcryptjs";
import { connectDB } from "../db";
import { conflict, unauthorized } from "../errors";
import { User } from "@/models";
import { toPublicUser } from "./serialize";
import type { PublicUser } from "./types";

export async function registerUser(input: { name: string; email: string; password: string; role: "customer" | "shopper" }): Promise<PublicUser> {
  await connectDB();
  const existing = await User.findOne({ email: input.email }).select("_id").lean();
  if (existing) throw conflict("An account with this email already exists");
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({ email: input.email, name: input.name, passwordHash, role: input.role });
  return toPublicUser(user.toObject() as Record<string, unknown>);
}
export async function loginUser(email: string, password: string): Promise<PublicUser> {
  await connectDB();
  const user = await User.findOne({ email }).select("+passwordHash").lean();
  if (!user) throw unauthorized("Invalid email or password");
  const okPw = await bcrypt.compare(password, String(user.passwordHash ?? ""));
  if (!okPw) throw unauthorized("Invalid email or password");
  return toPublicUser(user as unknown as Record<string, unknown>);
}
export async function getUserById(id: string): Promise<PublicUser | null> {
  await connectDB();
  const user = await User.findById(id).select("email name role phone preferences").lean();
  if (!user) return null;
  return toPublicUser(user as unknown as Record<string, unknown>);
}
export async function patchMe(userId: string, patch: { name?: string; phone?: string; preferences?: Record<string, boolean> }): Promise<PublicUser> {
  await connectDB();
  const set: Record<string, unknown> = {};
  if (patch.name !== undefined) set.name = patch.name;
  if (patch.phone !== undefined) set.phone = patch.phone;
  if (patch.preferences) for (const [k, v] of Object.entries(patch.preferences)) set[`preferences.${k}`] = v;
  const user = await User.findByIdAndUpdate(userId, { $set: set }, { new: true }).select("email name role phone preferences").lean();
  if (!user) throw unauthorized();
  return toPublicUser(user as unknown as Record<string, unknown>);
}
