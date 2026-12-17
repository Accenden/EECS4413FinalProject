import type { Product } from './types'
import type { Profile } from './services/profiles'

// Thin client for the Spring Boot web API. Components call these functions
// instead of using fetch directly.

export type ItemSummary = {
  id: string
  name: string
  category: string
  brand: string
  model: string
  price: number
  stock: number
  imageUrl: string
  drink: Pick<Product, 'flavour' | 'sizeMl' | 'caffeineMg' | 'sugarG' | 'calories' |
    'sodiumMg' | 'nutritionMarket' | 'sugarCategory' | 'originalPriceCents' |
    'featured' | 'bestseller' | 'addedAt' | 'keywords'> | null
}

export type ItemDetails = ItemSummary & { description: string }

export type CartLine = {
  itemId: string
  name: string
  unitPrice: number
  quantity: number
  lineTotal: number
}

export type Cart = { items: CartLine[]; itemCount: number; subtotal: number }

export type ItemFilter = { category?: string; brand?: string }

export class ApiRequestError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    signal: init?.signal ?? AbortSignal.timeout(5000),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new ApiRequestError(
      response.status,
      body?.message ?? `HTTP ${response.status}`,
    )
  }
  const text = await response.text()
  return text ? (JSON.parse(text) as T) : (undefined as T)
}

// The backend rotates CSRF tokens on login/logout, so fetch a fresh one per write.
async function csrfHeaders(): Promise<Record<string, string>> {
  const { headerName, token } = await request<{
    headerName: string
    token: string
  }>('/api/auth/csrf')
  return { [headerName]: token, 'Content-Type': 'application/json' }
}

export async function write<T>(
  url: string,
  method: 'PUT' | 'PATCH' | 'POST' | 'DELETE',
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<T> {
  return request<T>(url, {
    method,
    headers: { ...(await csrfHeaders()), ...headers },
    body: JSON.stringify(body),
  })
}

export function listItems(filter: ItemFilter = {}): Promise<ItemSummary[]> {
  const params = new URLSearchParams()
  if (filter.category) params.append('category', filter.category)
  if (filter.brand) params.append('brand', filter.brand)
  const query = params.toString()
  return request(`/api/items${query ? `?${query}` : ''}`)
}

export function getItem(id: string): Promise<ItemDetails> {
  return request(`/api/items/${encodeURIComponent(id)}`)
}

export function getCart(): Promise<Cart> {
  return request('/api/cart')
}

export async function addToCart(itemId: string, quantity = 1): Promise<Cart> {
  return request('/api/cart/items', {
    method: 'POST',
    headers: await csrfHeaders(),
    body: JSON.stringify({ itemId, quantity }),
  })
}

export async function updateCartItem(
  itemId: string,
  quantity: number,
): Promise<Cart> {
  return request(`/api/cart/items/${encodeURIComponent(itemId)}`, {
    method: 'PUT',
    headers: await csrfHeaders(),
    body: JSON.stringify({ quantity }),
  })
}
export async function removeCartItem(itemId: string): Promise<Cart> {
  return request(`/api/cart/items/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
    headers: await csrfHeaders(),
  })
}

export interface BackendUser {
  id: string
  username: string
  createdAt: string
  role: 'USER' | 'ADMIN'
  enabled: boolean
}
export function currentUser(): Promise<BackendUser> {
  return request('/api/auth/me')
}
export function registerAccount(
  username: string,
  password: string,
  profile: Profile,
): Promise<Pick<BackendUser, 'id' | 'username' | 'createdAt'>> {
  return csrfHeaders().then((headers) =>
    request('/api/auth/register', {
      method: 'POST',
      headers,
      body: JSON.stringify({ username, password, profile }),
    }),
  )
}
export async function loginAccount(
  username: string,
  password: string,
): Promise<void> {
  await request('/api/auth/login', {
    method: 'POST',
    headers: {
      ...(await csrfHeaders()),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ username, password }).toString(),
  })
}
export async function logoutAccount(): Promise<void> {
  await request('/api/auth/logout', {
    method: 'POST',
    headers: await csrfHeaders(),
  })
}
