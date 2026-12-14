import { test } from "node:test";
import assert from "node:assert/strict";
import { discountPercent, formatPrice, taxCents, unitPriceCents } from "../../lib/money";

test("formatPrice renders integer cents", () => {
  assert.equal(formatPrice(0), "$0.00");
  assert.equal(formatPrice(5), "$0.05");
  assert.equal(formatPrice(123456), "$1234.56");
  assert.equal(formatPrice(-250), "-$2.50");
});
test("unitPriceCents divides and rounds", () => {
  assert.equal(unitPriceCents(499, 4), 125);
  assert.equal(unitPriceCents(100, 0), 0);
});
test("discountPercent only when sale below price", () => {
  assert.equal(discountPercent(1000, 800), 20);
  assert.equal(discountPercent(1000, 1000), 0);
  assert.equal(discountPercent(1000, null), 0);
});
test("taxCents is 8% floored", () => {
  assert.equal(taxCents(10000), 800);
  assert.equal(taxCents(999), 79);
});
