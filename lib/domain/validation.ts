import { z } from "zod";
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(8).max(128).refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Password must contain a letter and a number"),
  role: z.enum(["customer", "shopper"]).default("customer"),
}).strict();
export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(128) }).strict();
export const addressCreateSchema = z.object({
  label: z.string().trim().min(1).max(40).default("Home"),
  street: z.string().trim().min(3).max(160),
  apt: z.string().trim().max(40).default(""),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(40),
  zip: z.string().trim().min(3).max(12),
  instructions: z.string().trim().max(300).default(""),
  isDefault: z.boolean().default(false),
}).strict();
export const addressPatchSchema = z.object({
  label: z.string().trim().min(1).max(40).optional(),
  street: z.string().trim().min(3).max(160).optional(),
  apt: z.string().trim().max(40).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().min(2).max(40).optional(),
  zip: z.string().trim().min(3).max(12).optional(),
  instructions: z.string().trim().max(300).optional(),
  isDefault: z.boolean().optional(),
}).strict().refine((v) => Object.keys(v).length > 0, "Empty patch");
export const cartAddSchema = z.object({
  productId: objectId,
  quantity: z.number().int().min(1).max(99).default(1),
  substitutionPref: z.enum(["replace", "refund", "ask"]).default("replace"),
}).strict();
export const cartItemPatchSchema = z.object({
  quantity: z.number().int().min(0).max(99).optional(),
  substitutionPref: z.enum(["replace", "refund", "ask"]).optional(),
}).strict().refine((v) => Object.keys(v).length > 0, "Empty patch");
export const cartBudgetSchema = z.object({ budgetCents: z.number().int().min(0).max(1000000).nullable() }).strict();
export const checkoutSchema = z.object({
  addressId: objectId.optional(),
  deliveryWindow: z.string().trim().min(3).max(80),
  tipCents: z.number().int().min(0).max(10000).default(0),
  isPriority: z.boolean().default(false),
  paymentLast4: z.string().regex(/^\d{4}$/).default("4242"),
}).strict();
export const favoriteSchema = z.object({ kind: z.enum(["product", "store"]), targetId: objectId }).strict();
export const listCreateSchema = z.object({ name: z.string().trim().min(1).max(80), description: z.string().trim().max(300).default("") }).strict();
export const listPatchSchema = z.object({ name: z.string().trim().min(1).max(80).optional(), description: z.string().trim().max(300).optional() }).strict().refine((v) => Object.keys(v).length > 0, "Empty patch");
export const listItemSchema = z.object({ productId: objectId, quantity: z.number().int().min(1).max(99).default(1) }).strict();
export const rateSchema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(500).default("") }).strict();
export const shopperAdvanceSchema = z.object({ status: z.enum(["delivering", "delivered"]) }).strict();
export const mePatchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  preferences: z.object({ emailOffers: z.boolean().optional(), smsUpdates: z.boolean().optional(), priorityDelivery: z.boolean().optional() }).strict().optional(),
}).strict().refine((v) => Object.keys(v).length > 0, "Empty patch");
export const recipeAddSchema = z.object({ storeId: objectId.optional() }).strict();
