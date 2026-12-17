// Null means a value is unavailable; numeric zero remains a real value.
export interface Product {
  id: string
  name: string
  brand: string
  category: string
  model: string
  description: string
  priceCents: number
  originalPriceCents: number | null
  flavour: string | null
  nutritionMarket?: string
  flavours?: string[]
  sizeMl: number | null
  caffeineMg: number | null
  sugarG: number | null
  sugarCategory?: 'sugar-free' | 'regular' | 'unverified'
  calories: number | null
  sodiumMg: number | null
  stock: number | null
  active?: boolean
  addedAt: string | null
  featured: boolean
  bestseller: boolean
  colour: string
  image: string
  keywords: string[]
}
export interface CartEntry {
  itemId: string
  quantity: number
}
