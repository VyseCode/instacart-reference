import { test } from "node:test";
import assert from "node:assert/strict";
import { clampLimit, clampPage, decodeCursor, encodeCursor, escapeRegex } from "../../lib/pagination";

test("clampLimit bounds", () => {
  assert.equal(clampLimit(null), 20);
  assert.equal(clampLimit("9999", 20, 100), 100);
  assert.equal(clampLimit("0"), 1);
  assert.equal(clampLimit("abc"), 20);
});
test("clampPage bounds", () => {
  assert.equal(clampPage(null), 1);
  assert.equal(clampPage("999999"), 10000);
});
test("escapeRegex neutralizes wildcards", () => {
  assert.equal(escapeRegex(".*"), "\\.\\*");
  assert.equal(escapeRegex("a+b?"), "a\\+b\\?");
});
test("cursor round-trip and tamper rejection", () => {
  const c = encodeCursor(new Date("2026-01-01T00:00:00.000Z"), "abc123");
  const d = decodeCursor(c);
  assert.equal(d?.id, "abc123");
  assert.equal(d?.createdAt.toISOString(), "2026-01-01T00:00:00.000Z");
  assert.equal(decodeCursor("not-a-cursor!!!"), null);
  assert.equal(decodeCursor(Buffer.from("{}").toString("base64url")), null);
});
