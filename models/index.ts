import mongoose, { Schema, type Model } from "mongoose";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyModel = Model<any>;

export const STORE_CATEGORIES = ["grocery", "pharmacy", "pet", "convenience"] as const;
export type StoreCategory = (typeof STORE_CATEGORIES)[number];
export const SUBSTITUTION_PREFS = ["replace", "refund", "ask"] as const;
export type SubstitutionPref = (typeof SUBSTITUTION_PREFS)[number];
export const ORDER_STATUSES = ["shopping", "delivering", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["customer", "shopper"], default: "customer" },
  phone: { type: String, default: "", maxlength: 30 },
  preferences: {
    emailOffers: { type: Boolean, default: true },
    smsUpdates: { type: Boolean, default: false },
    priorityDelivery: { type: Boolean, default: false },
  },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });

const addressSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  label: { type: String, default: "Home", trim: true, maxlength: 40 },
  street: { type: String, required: true, trim: true, maxlength: 160 },
  apt: { type: String, default: "", trim: true, maxlength: 40 },
  city: { type: String, required: true, trim: true, maxlength: 80 },
  state: { type: String, required: true, trim: true, maxlength: 40 },
  zip: { type: String, required: true, trim: true, maxlength: 12 },
  instructions: { type: String, default: "", maxlength: 300 },
  isDefault: { type: Boolean, default: false },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });
addressSchema.index({ userId: 1, isDefault: -1 });

const storeSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  category: { type: String, enum: STORE_CATEGORIES, required: true, index: true },
  tagline: { type: String, default: "", maxlength: 160 },
  deliveryFeeCents: { type: Number, required: true, min: 0 },
  minimumCents: { type: Number, required: true, min: 0 },
  opensAtHour: { type: Number, default: 7, min: 0, max: 23 },
  closesAtHour: { type: Number, default: 22, min: 1, max: 24 },
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
  hue: { type: Number, default: 120 },
  hue2: { type: Number, default: 160 },
  aisles: { type: [String], default: [] },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });
storeSchema.index({ category: 1, name: 1 });

const productSchema = new Schema({
  storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 140 },
  brand: { type: String, default: "", trim: true, maxlength: 60 },
  aisle: { type: String, required: true, trim: true, maxlength: 60, index: true },
  priceCents: { type: Number, required: true, min: 1 },
  salePriceCents: { type: Number, default: null, min: 1 },
  unitLabel: { type: String, default: "", maxlength: 30 },
  unitSize: { type: Number, default: 0, min: 0 },
  stock: { type: Number, default: 10, min: 0 },
  hue: { type: Number, default: 100 },
  hue2: { type: Number, default: 140 },
  description: { type: String, default: "", maxlength: 600 },
  isDeal: { type: Boolean, default: false, index: true },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });
productSchema.index({ storeId: 1, aisle: 1, name: 1 });
productSchema.index({ storeId: 1, name: "text", brand: "text" });
productSchema.index({ isDeal: 1, createdAt: -1 });

const cartItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  quantity: { type: Number, default: 1, min: 1, max: 99 },
  substitutionPref: { type: String, enum: SUBSTITUTION_PREFS, default: "replace" },
}, { _id: false });

const cartSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  storeId: { type: Schema.Types.ObjectId, ref: "Store", default: null },
  items: { type: [cartItemSchema], default: [] },
  budgetCents: { type: Number, default: null, min: 0 },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });

const orderItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: "Product" },
  name: { type: String, required: true },
  brand: { type: String, default: "" },
  unitPriceCents: { type: Number, required: true },
  quantity: { type: Number, required: true },
  lineTotalCents: { type: Number, required: true },
  substitutionPref: { type: String, enum: SUBSTITUTION_PREFS, default: "replace" },
}, { _id: false });

const orderSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
  storeName: { type: String, default: "" },
  items: { type: [orderItemSchema], default: [] },
  addressId: { type: Schema.Types.ObjectId, ref: "Address" },
  addressLabel: { type: String, default: "" },
  deliveryWindow: { type: String, default: "", maxlength: 80 },
  status: { type: String, enum: ORDER_STATUSES, default: "shopping", index: true },
  subtotalCents: { type: Number, required: true },
  deliveryFeeCents: { type: Number, default: 0 },
  serviceFeeCents: { type: Number, default: 0 },
  priorityFeeCents: { type: Number, default: 0 },
  taxCents: { type: Number, default: 0 },
  tipCents: { type: Number, default: 0 },
  totalCents: { type: Number, required: true },
  paymentLast4: { type: String, default: "4242", maxlength: 8 },
  isPriority: { type: Boolean, default: false },
  rating: { type: Number, default: null, min: 1, max: 5 },
  ratingComment: { type: String, default: "", maxlength: 500 },
  statusChangedAt: { type: Date, default: Date.now },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });
orderSchema.index({ userId: 1, createdAt: -1, _id: -1 });
orderSchema.index({ status: 1, createdAt: 1 });

const favoriteSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  kind: { type: String, enum: ["product", "store"], required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });
favoriteSchema.index({ userId: 1, kind: 1, targetId: 1 }, { unique: true });

const listItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  quantity: { type: Number, default: 1, min: 1, max: 99 },
}, { _id: false });

const shoppingListSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, default: "", maxlength: 300 },
  items: { type: [listItemSchema], default: [] },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });
shoppingListSchema.index({ userId: 1, createdAt: -1 });

const recipeSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, default: "", maxlength: 600 },
  minutes: { type: Number, default: 30, min: 1 },
  servings: { type: Number, default: 4, min: 1 },
  hue: { type: Number, default: 30 },
  hue2: { type: Number, default: 60 },
  ingredientProductIds: { type: [{ type: Schema.Types.ObjectId, ref: "Product" }], default: [] },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });

function reg(name: string, schema: Schema): AnyModel {
  return ((mongoose.models[name] as AnyModel | undefined) ?? mongoose.model(name, schema)) as AnyModel;
}
export const User = reg("User", userSchema);
export const Address = reg("Address", addressSchema);
export const Store = reg("Store", storeSchema);
export const Product = reg("Product", productSchema);
export const Cart = reg("Cart", cartSchema);
export const Order = reg("Order", orderSchema);
export const Favorite = reg("Favorite", favoriteSchema);
export const ShoppingList = reg("ShoppingList", shoppingListSchema);
export const Recipe = reg("Recipe", recipeSchema);
