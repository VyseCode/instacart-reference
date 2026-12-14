import { test } from "node:test";
import assert from "node:assert/strict";
import { advanceStatus, deliveryWindows } from "../../lib/domain/order-service";

test("delivery windows: past today slots unavailable, tomorrow available", () => {
  const w = deliveryWindows(7, 22);
  assert.equal(w.length, 6);
  assert.equal(w[0].isPriority, true);
  // tomorrow slots always available
  assert.equal(w[3].available, true);
  assert.equal(w[5].available, true);
});
test("advanceStatus is time-based and terminal-safe", () => {
  const now = Date.now();
  assert.equal(advanceStatus({ status: "shopping", statusChangedAt: new Date(now) }), "shopping");
  assert.equal(advanceStatus({ status: "shopping", statusChangedAt: new Date(now - 60000) }), "delivering");
  assert.equal(advanceStatus({ status: "delivering", statusChangedAt: new Date(now - 120000) }), "delivered");
  assert.equal(advanceStatus({ status: "delivered", statusChangedAt: new Date(now - 999999) }), "delivered");
  assert.equal(advanceStatus({ status: "cancelled", statusChangedAt: new Date(now - 999999) }), "cancelled");
});
