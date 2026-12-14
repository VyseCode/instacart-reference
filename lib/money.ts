/** All money is integer cents. Never floats. */
export function formatPrice(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}$${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}
export function unitPriceCents(priceCents: number, unitSize: number): number {
  if (!unitSize || unitSize <= 0) return 0;
  return Math.round(priceCents / unitSize);
}
export function discountPercent(priceCents: number, saleCents: number | null | undefined): number {
  if (!saleCents || saleCents >= priceCents || priceCents <= 0) return 0;
  return Math.round(((priceCents - saleCents) / priceCents) * 100);
}
export const SERVICE_FEE_CENTS = 199;
export const PRIORITY_FEE_CENTS = 399;
export const TAX_PERCENT = 8;
export function taxCents(subtotalCents: number): number { return Math.floor((subtotalCents * TAX_PERCENT) / 100); }
