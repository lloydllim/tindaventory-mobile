/**
 * Money is stored/passed around as decimal strings (e.g. "45.00") to avoid
 * float drift; these helpers convert to/from integer cents for arithmetic
 * and comparisons, which is the only safe way to add or compare amounts.
 * Ported verbatim from tindaventory-web's src/entities/models/money.ts.
 */
export function toCents(amount: string | number): number {
  return Math.round(Number(amount) * 100);
}

export function formatMoney(cents: number): string {
  return (cents / 100).toFixed(2);
}
