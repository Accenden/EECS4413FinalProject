import type { CartEntry, Product } from '../types'
export const MAX_API_QUANTITY = 2147483647

export function validQuantity(value: number, max: number): boolean {
  return Number.isSafeInteger(value) && value >= 1 && value <= max
}
// Treat persisted browser data as untrusted and re-check it against current stock.
export function restoreCart(
  raw: string | null,
  products: Product[],
): CartEntry[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const quantities = new Map<string, number>()
    for (const row of parsed) {
      if (
        !row ||
        typeof row !== 'object' ||
        typeof row.itemId !== 'string' ||
        !Number.isSafeInteger(row.quantity) ||
        row.quantity < 1
      )
        continue
      const product = products.find((p) => p.id === row.itemId)
      if (!product || product.stock === 0) continue
      const max = product.stock ?? MAX_API_QUANTITY
      quantities.set(
        row.itemId,
        Math.min(max, (quantities.get(row.itemId) ?? 0) + row.quantity),
      )
    }
    return [...quantities].map(([itemId, quantity]) => ({ itemId, quantity }))
  } catch {
    return []
  }
}
