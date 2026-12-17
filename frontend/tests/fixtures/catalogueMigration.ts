import { productDetails } from './productDetails'
import { mockProducts } from './mockProducts'
import type { DemoState } from './demoStore'

export const IMAGE_CATALOGUE_REVISION = 2
const retiredIds = new Set([
  'demo-4',
  'demo-12',
  'demo-14',
  'demo-15',
  'demo-17',
  'demo-18',
  'demo-19',
  'demo-20',
])
export function migrateImageCatalogue(saved: DemoState): {
  state: DemoState
  removedCartItems: boolean
} {
  if (saved.catalogueRevision === IMAGE_CATALOGUE_REVISION)
    return { state: saved, removedCartItems: false }
  const refreshed = mockProducts.map((seed) => {
    const previous = saved.products.find((p) => p.id === seed.id)
    if (previous && saved.catalogueRevision === 1)
      return { ...previous, ...productDetails[seed.id] }
    // Preserve demonstration stock, prices and merchandising edits for the same drink.
    return previous
      ? {
          ...seed,
          priceCents: previous.priceCents,
          originalPriceCents: previous.originalPriceCents,
          stock: previous.stock,
          featured: previous.featured,
          bestseller: previous.bestseller,
        }
      : seed
  })
  const additions = saved.products.filter(
    (p) =>
      !retiredIds.has(p.id) && !mockProducts.some((seed) => seed.id === p.id),
  )
  const cart = saved.cart.filter((line) => !retiredIds.has(line.itemId))
  return {
    state: {
      ...saved,
      catalogueRevision: IMAGE_CATALOGUE_REVISION,
      products: [...refreshed, ...additions],
      cart,
    },
    removedCartItems: cart.length !== saved.cart.length,
  }
}
