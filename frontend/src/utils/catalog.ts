import type { Product } from '../types'
import { productFlavours } from './flavours'
export interface Filters {
  category: string
  search: string
  collection: string
  brand: string
  flavours: string[]
  caffeine: string
  sugar: string
  min: string
  max: string
  availability: string
  offers: boolean
}
export const emptyFilters: Filters = {
  category: '',
  search: '',
  collection: 'all',
  brand: '',
  flavours: [],
  caffeine: '',
  sugar: '',
  min: '',
  max: '',
  availability: '',
  offers: false,
}
// The ranges do not overlap: low < 100 mg, medium 100–159 mg, high >= 160 mg.
export function caffeineRange(mg: number): string {
  return mg < 100 ? 'low' : mg < 160 ? 'medium' : 'high'
}
export function filterProducts(
  products: Product[],
  filters: Filters,
  sort: string,
): Product[] {
  // New arrivals are the four most recently dated products, rather than a fixed calendar cutoff.
  const newestIds = new Set(
    products
      .filter((p) => p.addedAt !== null)
      .slice()
      .sort((a, b) => b.addedAt!.localeCompare(a.addedAt!))
      .slice(0, 4)
      .map((p) => p.id),
  )
  const terms = filters.search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return products
    .filter((p) => {
      const text = [p.name, p.brand, p.flavour, p.category, ...p.keywords]
        .join(' ')
        .toLowerCase()
      return (
        terms.every((term) => text.includes(term)) &&
        (!filters.category || p.category === filters.category) &&
        (!filters.brand || p.brand === filters.brand) &&
        (!filters.flavours.length ||
          productFlavours(p).some((flavour) =>
            filters.flavours.includes(flavour),
          )) &&
        (!filters.caffeine ||
          (p.caffeineMg !== null &&
            caffeineRange(p.caffeineMg) === filters.caffeine)) &&
        (!filters.sugar ||
          (filters.sugar === 'free'
            ? p.sugarCategory === 'sugar-free' ||
              (p.sugarG !== null && p.sugarG === 0)
            : p.sugarCategory === 'regular' ||
              (p.sugarG !== null && p.sugarG > 0))) &&
        (!filters.min ||
          p.priceCents >= Math.round(Number(filters.min) * 100)) &&
        (!filters.max ||
          p.priceCents <= Math.round(Number(filters.max) * 100)) &&
        (!filters.availability ||
          (p.stock !== null &&
            (filters.availability === 'in' ? p.stock > 0 : p.stock === 0))) &&
        (!filters.offers || p.originalPriceCents !== null) &&
        (filters.collection !== 'featured' || p.featured) &&
        (filters.collection !== 'best' || p.bestseller) &&
        (filters.collection !== 'new' || newestIds.has(p.id)) &&
        (filters.collection !== 'offers' || p.originalPriceCents !== null)
      )
    })
    .sort((a, b) => {
      if (sort === 'price-asc') return a.priceCents - b.priceCents
      if (sort === 'price-desc') return b.priceCents - a.priceCents
      if (sort === 'name-asc') return a.name.localeCompare(b.name)
      if (sort === 'name-desc') return b.name.localeCompare(a.name)
      if (sort === 'newest')
        return (b.addedAt ?? '').localeCompare(a.addedAt ?? '')
      return (
        Number(b.featured) - Number(a.featured) ||
        a.brand.localeCompare(b.brand)
      )
    })
}
export function similarProducts(
  products: Product[],
  selected: Product,
): Product[] {
  return products
    .filter(
      (p) =>
        p.id !== selected.id &&
        (p.brand === selected.brand ||
          (p.flavour !== null && p.flavour === selected.flavour)),
    )
    .sort(
      (a, b) =>
        Number(b.brand === selected.brand) - Number(a.brand === selected.brand),
    )
    .slice(0, 4)
}
