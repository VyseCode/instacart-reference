import { test } from "node:test";
import assert from "node:assert/strict";
import { isStoreOpen, toOrderDTO, toProductDTO, toPublicUser, toStoreDTO } from "../../lib/domain/serialize";

test("public user never leaks passwordHash", () => {
  const u = toPublicUser({ _id: "1", email: "a@b.test", name: "A", role: "customer", passwordHash: "secret", preferences: {} });
  assert.equal("passwordHash" in u, false);
  assert.equal(u.role, "customer");
});
test("product DTO computes effective price and discount", () => {
  const p = toProductDTO({ _id: "p1", storeId: "s1", name: "Milk", brand: "B", aisle: "Dairy", priceCents: 500, salePriceCents: 400, unitLabel: "gal", unitSize: 1, stock: 3, hue: 1, hue2: 2, description: "", isDeal: true });
  assert.equal(p.effectivePriceCents, 400);
  assert.equal(p.discountPercent, 20);
  const p2 = toProductDTO({ _id: "p2", storeId: "s1", name: "X", priceCents: 500, salePriceCents: 600, stock: 1 });
  assert.equal(p2.effectivePriceCents, 500);
});
test("store open logic handles overnight", () => {
  assert.equal(isStoreOpen(7, 22, new Date("2026-01-01T12:00:00")), true);
  assert.equal(isStoreOpen(7, 22, new Date("2026-01-01T03:00:00")), false);
  assert.equal(isStoreOpen(0, 24, new Date("2026-01-01T03:00:00")), true);
});
test("store DTO defaults", () => {
  const s = toStoreDTO({ _id: "s1", name: "Shop", slug: "shop", category: "grocery", deliveryFeeCents: 100, minimumCents: 500, opensAtHour: 7, closesAtHour: 22, aisles: ["A"] });
  assert.equal(s.slug, "shop");
  assert.deepEqual(s.aisles, ["A"]);
});
test("order DTO maps items", () => {
  const o = toOrderDTO({ _id: "o1", storeId: "s1", storeName: "Shop", status: "shopping", totalCents: 100, createdAt: new Date("2026-01-01T00:00:00Z"), items: [{ name: "Milk", unitPriceCents: 100, quantity: 1, lineTotalCents: 100, substitutionPref: "refund" }] });
  assert.equal(o.items[0].substitutionPref, "refund");
  assert.equal(o.createdAt, "2026-01-01T00:00:00.000Z");
});
