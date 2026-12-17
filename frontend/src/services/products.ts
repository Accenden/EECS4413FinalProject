import { getItem, listItems, request, write, type ItemSummary, type ItemDetails } from '../api'
import type { Product } from '../types'
import { toCents } from '../utils/money'

type InventoryItem = ItemDetails & { active: boolean }

export function fromApi(item: ItemSummary & Partial<InventoryItem>): Product {
  const spec = item.drink
  return {
    id: item.id, name: item.name, category: item.category, brand: item.brand,
    model: item.model, description: item.description ?? '',
    priceCents: toCents(item.price), stock: item.stock, active: item.active ?? true,
    image: item.imageUrl, colour: '#333333',
    originalPriceCents: spec?.originalPriceCents ?? null,
    flavour: spec?.flavour ?? null, sizeMl: spec?.sizeMl ?? null,
    caffeineMg: spec?.caffeineMg ?? null, sugarG: spec?.sugarG ?? null,
    calories: spec?.calories ?? null, sodiumMg: spec?.sodiumMg ?? null,
    nutritionMarket: spec?.nutritionMarket, sugarCategory: spec?.sugarCategory,
    addedAt: spec?.addedAt ?? null, featured: spec?.featured ?? false,
    bestseller: spec?.bestseller ?? false, keywords: spec?.keywords ?? [item.model],
  }
}

export async function loadProducts() {
  return (await listItems()).map(fromApi)
}

export async function loadProductDetails(product: Product) {
  return fromApi(await getItem(product.id))
}

const inventory = '/api/admin/inventory'
export async function loadInventory() {
  return (await request<InventoryItem[]>(inventory)).map(fromApi)
}

export async function saveProduct(p: Product, create = false) {
  const { name, brand, model, category, description, stock, active, flavour, sizeMl,
    caffeineMg, sugarG, calories, sodiumMg, nutritionMarket, sugarCategory,
    originalPriceCents, addedAt, featured, bestseller, keywords } = p
  const drink = flavour ? {
    flavour, sizeMl, caffeineMg, sugarG, calories, sodiumMg, nutritionMarket, sugarCategory,
    originalPriceCents, addedAt, featured, bestseller, keywords,
    image: p.image.startsWith('/api/images/') ? null : p.image,
  } : null
  const item = await write<InventoryItem>(create ? inventory : `${inventory}/${p.id}`, create ? 'POST' : 'PUT', {
    name, brand, model, category, description, stock, active, price: p.priceCents / 100, drink,
  })
  return fromApi(item)
}

export function archiveProduct(id: string) {
  return write<void>(`${inventory}/${id}`, 'DELETE')
}

export function stockHistory(id: string) {
  return request<{ stock: number; active: boolean; changedAt: string }[]>(`${inventory}/${id}/history`)
}
