import { connectDB } from "../db";
import { notFound } from "../errors";
import { Address } from "@/models";

export interface AddressDTO { id: string; label: string; street: string; apt: string; city: string; state: string; zip: string; instructions: string; isDefault: boolean; }
function toDTO(a: Record<string, unknown>): AddressDTO {
  return { id: String(a._id ?? ""), label: String(a.label ?? "Home"), street: String(a.street ?? ""), apt: String(a.apt ?? ""), city: String(a.city ?? ""), state: String(a.state ?? ""), zip: String(a.zip ?? ""), instructions: String(a.instructions ?? ""), isDefault: Boolean(a.isDefault) };
}
export async function listAddresses(userId: string): Promise<AddressDTO[]> {
  await connectDB();
  const docs = await Address.find({ userId }).sort({ isDefault: -1, createdAt: -1 }).lean();
  return docs.map((d) => toDTO(d as unknown as Record<string, unknown>));
}
export async function createAddress(userId: string, input: { label: string; street: string; apt: string; city: string; state: string; zip: string; instructions: string; isDefault: boolean }): Promise<AddressDTO> {
  await connectDB();
  const count = await Address.countDocuments({ userId });
  const isDefault = count === 0 ? true : input.isDefault;
  if (isDefault) await Address.updateMany({ userId }, { $set: { isDefault: false } });
  const doc = await Address.create({ userId, ...input, isDefault });
  return toDTO(doc.toObject() as Record<string, unknown>);
}
export async function patchAddress(userId: string, id: string, patch: Record<string, unknown>): Promise<AddressDTO> {
  await connectDB();
  const existing = await Address.findOne({ _id: id, userId }).lean();
  if (!existing) throw notFound("Address not found");
  if (patch.isDefault === true) await Address.updateMany({ userId }, { $set: { isDefault: false } });
  const doc = await Address.findOneAndUpdate({ _id: id, userId }, { $set: patch }, { new: true }).lean();
  return toDTO(doc as unknown as Record<string, unknown>);
}
export async function deleteAddress(userId: string, id: string): Promise<void> {
  await connectDB();
  const res = await Address.deleteOne({ _id: id, userId });
  if (res.deletedCount === 0) throw notFound("Address not found");
  const remaining = await Address.findOne({ userId }).sort({ createdAt: -1 }).lean();
  if (remaining && !remaining.isDefault) {
    const anyDefault = await Address.findOne({ userId, isDefault: true }).lean();
    if (!anyDefault) await Address.updateOne({ _id: remaining._id }, { $set: { isDefault: true } });
  }
}
export async function getOwnedAddress(userId: string, id: string): Promise<Record<string, unknown> | null> {
  await connectDB();
  const doc = await Address.findOne({ _id: id, userId }).lean();
  return doc ? (doc as unknown as Record<string, unknown>) : null;
}
