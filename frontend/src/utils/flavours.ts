import type { Product } from '../types'
const namedCategories: Record<string, string[]> = {
  Citrus: ['Citrus'],
  Mango: ['Mango'],
  Watermelon: ['Watermelon'],
  'Wild Berry': ['Berry'],
  Berry: ['Berry'],
  Orange: ['Orange', 'Citrus'],
  Tropical: ['Tropical'],
  Original: ['Original'],
  'Fruit Punch': ['Fruit Punch'],
  Lemonade: ['Lemonade', 'Citrus'],
  'Orange Cream': ['Orange Cream', 'Orange'],
  'Blue Raspberry': ['Blue Raspberry', 'Berry'],
  'Kiwi Guava': ['Kiwi Guava'],
  'Silver Ice': ['Silver Ice', 'Citrus'],
}
export function productFlavours(product: Product): string[] {
  if (product.flavours?.length) return [...new Set(product.flavours)]
  const categories = product.flavour
    ? (namedCategories[product.flavour] ?? [product.flavour])
    : []
  return [
    ...new Set([
      ...categories,
      ...(/tropical mango/i.test(product.name) ? ['Tropical', 'Mango'] : []),
    ]),
  ]
}
export function availableFlavours(products: Product[]): string[] {
  return [...new Set(products.flatMap(productFlavours))].sort((a, b) =>
    a.localeCompare(b),
  )
}
