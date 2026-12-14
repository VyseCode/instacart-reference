import { test } from "node:test";
import assert from "node:assert/strict";
import { addressCreateSchema, cartAddSchema, checkoutSchema, loginSchema, mePatchSchema, rateSchema, registerSchema } from "../../lib/domain/validation";

test("register accepts valid and normalizes email", () => {
  const r = registerSchema.parse({ name: "  Ada Lovelace ", email: " ADA@Example.TEST ", password: "Demo1234!" });
  assert.equal(r.email, "ada@example.test");
  assert.equal(r.role, "customer");
});
test("register rejects weak password and unknown fields", () => {
  assert.throws(() => registerSchema.parse({ name: "Ada", email: "a@b.test", password: "short" }));
  assert.throws(() => registerSchema.parse({ name: "Ada", email: "a@b.test", password: "Demo1234!", admin: true }));
});
test("login schema lowercases email", () => {
  assert.equal(loginSchema.parse({ email: "A@B.TEST", password: "x" }).email, "a@b.test");
});
test("address requires street/city/state/zip", () => {
  assert.throws(() => addressCreateSchema.parse({ street: "1 Main St" }));
  const ok = addressCreateSchema.parse({ street: "1 Main St", city: "Springfield", state: "IL", zip: "62701" });
  assert.equal(ok.label, "Home");
});
test("cart add defaults substitution to replace and rejects bad enum", () => {
  const id = "a".repeat(24);
  assert.equal(cartAddSchema.parse({ productId: id }).substitutionPref, "replace");
  assert.throws(() => cartAddSchema.parse({ productId: id, substitutionPref: "whatever" }));
  assert.throws(() => cartAddSchema.parse({ productId: "nope" }));
});
test("checkout defaults tip/priority/card", () => {
  const c = checkoutSchema.parse({ deliveryWindow: "Today 4–6 PM" });
  assert.equal(c.tipCents, 0);
  assert.equal(c.isPriority, false);
  assert.equal(c.paymentLast4, "4242");
});
test("rate bounds 1..5", () => {
  assert.throws(() => rateSchema.parse({ rating: 6 }));
  assert.throws(() => rateSchema.parse({ rating: 0 }));
  assert.equal(rateSchema.parse({ rating: 5 }).rating, 5);
});
test("me patch rejects empty and locked fields", () => {
  assert.throws(() => mePatchSchema.parse({}));
  assert.throws(() => mePatchSchema.parse({ role: "shopper" }));
  assert.equal(mePatchSchema.parse({ name: "New Name" }).name, "New Name");
});
