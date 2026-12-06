// Single place for shipping + tax rules so cart, checkout and orders always agree.
export const FREE_SHIPPING_ABOVE = 999;
export const SHIPPING_FLAT = 99;
export const TAX_RATE = 0.05; // 5% GST (demo value)

const round2 = (n) => Math.round(n * 100) / 100;

export function computeTotals(subtotal) {
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FLAT;
  const tax = round2(subtotal * TAX_RATE);
  return { subtotal: round2(subtotal), shipping, tax, total: round2(subtotal + shipping + tax) };
}
