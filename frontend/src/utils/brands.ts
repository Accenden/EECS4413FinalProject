import type { Product } from '../types'
export const brandSlug = (brand: string) =>
  brand.toLowerCase().replace(/[^a-z0-9]/g, '')
export function brandName(brand: string): string {
  return brand === 'Monster'
    ? 'Monster Energy'
    : brand === 'Ghost'
      ? 'Ghost Energy'
      : brand
}
export function catalogueBrands(products: Product[]) {
  const brands = [...new Set(products.map((p) => p.brand))]
  return brands.map((brand) => ({
    brand,
    name: brandName(brand),
    slug: brandSlug(brand),
    products: products.filter((p) => p.brand === brand),
  }))
}
