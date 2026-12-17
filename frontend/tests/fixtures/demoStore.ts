// Legacy browser workflows are retained only as fixtures for the original Phase 2 tests.
import { mockProducts } from './mockProducts'
import {
  IMAGE_CATALOGUE_REVISION,
  migrateImageCatalogue,
} from './catalogueMigration'
import { emptyAddress } from '../../src/data/demoAccounts'
import { restoreCart, validQuantity } from '../../src/utils/cart'
import { estimatedTax } from '../../src/utils/money'
import { validateAddress, validatePersonal } from '../../src/utils/validation'
import type { Product, CartEntry } from '../../src/types'
import type {
  Address,
  Customer as Profile,
  Order as Purchase,
  PaymentId,
} from '../../src/phase2Types'

type Customer = Profile & { backendId?: string }
type Order = Purchase & { submissionId: string; taxCents: number; paymentId: PaymentId }
export interface DemoState {
  version: 1
  catalogueRevision?: number
  products: Product[]
  customers: Customer[]
  orders: Order[]
  cart: CartEntry[]
}

// Fictional identities only. Demo sign-in selects a persona; there are no saved passwords.
export const demoCustomers: Customer[] = [
  {
    id: 'demo-customer',
    username: 'alex_demo',
    firstName: 'Alex',
    lastName: 'Example',
    email: 'alex@example.test',
    role: 'customer',
    address: {
      street: '123 Example Street',
      city: 'Toronto',
      province: 'Ontario',
      postalCode: 'M5V 2T6',
      country: 'Canada',
    },
    paymentId: 'demo-approved',
  },
  {
    id: 'demo-admin',
    username: 'morgan_demo',
    firstName: 'Morgan',
    lastName: 'Example',
    email: 'morgan@example.test',
    role: 'admin',
    address: {
      street: '10 Fictional Avenue',
      city: 'Toronto',
      province: 'Ontario',
      postalCode: 'M5V 2T6',
      country: 'Canada',
    },
    paymentId: 'demo-approved',
  },
]
export const DEMO_STORAGE_KEY = 'eecs4413-phase2-demo-v1'
export const DEMO_CART_KEY = 'eecs4413-drinks-demo-cart-v1'
interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}
const clone = <T>(value: T): T => structuredClone(value)
export function validateProduct(product: Product): void {
  if (
    !product.name.trim() ||
    !product.brand.trim() ||
    !product.description.trim() ||
    !product.flavour?.trim()
  )
    throw new Error('Name, brand, description and flavour are required.')
  for (const [label, number] of [
    ['Price', product.priceCents],
    ['Stock', product.stock],
    ['Caffeine', product.caffeineMg],
    ['Sugar', product.sugarG],
    ['Calories', product.calories],
    ['Sodium', product.sodiumMg],
    ['Can size', product.sizeMl],
  ] as const) {
    if (
      number === null
        ? label === 'Price' || label === 'Stock'
        : !Number.isFinite(number) || number < 0 || number > 100000000
    )
      throw new Error(
        `${label} must be a non-negative value within the supported range.`,
      )
  }
  if (
    ![
      product.priceCents,
      product.stock,
      ...(product.sizeMl === null ? [] : [product.sizeMl]),
    ].every(Number.isSafeInteger)
  )
    throw new Error('Price in cents, stock and can size must be whole numbers.')
  if (
    product.priceCents <= 0 ||
    (product.sizeMl !== null && product.sizeMl <= 0)
  )
    throw new Error('Price and can size must be greater than zero.')
  if (
    product.originalPriceCents !== null &&
    (!Number.isSafeInteger(product.originalPriceCents) ||
      product.originalPriceCents <= product.priceCents)
  )
    throw new Error(
      'Original price must exceed the sale price; leave it blank when there is no discount.',
    )
  if (!/^\/(?!\/)/.test(product.image) && !/^https:\/\//i.test(product.image))
    throw new Error(
      'Use a local image path beginning with / or an HTTPS image URL.',
    )
}
export function createDemoStore(storage?: StorageLike) {
  let warning = storage
    ? ''
    : 'Browser storage is unavailable. Demo changes last only for this visit.'
  let initial: DemoState = {
    version: 1,
    catalogueRevision: IMAGE_CATALOGUE_REVISION,
    products: clone(mockProducts),
    customers: clone(demoCustomers),
    orders: [],
    cart: [],
  }
  try {
    const raw = storage?.getItem(DEMO_STORAGE_KEY)
    if (raw) {
      const saved = JSON.parse(raw) as DemoState
      if (
        saved.version !== 1 ||
        !Array.isArray(saved.products) ||
        !Array.isArray(saved.customers) ||
        !Array.isArray(saved.orders) ||
        !Array.isArray(saved.cart)
      )
        throw new Error('Invalid saved demo state')
      saved.products.forEach(validateProduct)
      if (
        saved.customers.some(
          (c) =>
            !c.id ||
            !c.username ||
            !['customer', 'admin'].includes(c.role) ||
            !c.address ||
            !['demo-approved', 'demo-declined'].includes(c.paymentId),
        )
      )
        throw new Error('Invalid saved customer')
      if (
        saved.orders.some(
          (o) =>
            !o.id ||
            !o.customerId ||
            !Array.isArray(o.lines) ||
            !Number.isSafeInteger(o.totalCents),
        )
      )
        throw new Error('Invalid saved order')
      const migration = migrateImageCatalogue(saved)
      initial = migration.state
      if (migration.removedCartItems)
        warning =
          'The sample catalogue was updated. Retired demo drinks were removed from your cart without substituting other products. Previous orders are unchanged.'
    }
    // Once migrated, the single Phase 2 record is authoritative. A stale
    // compatibility cart must never resurrect items after a completed order.
    const cartData = raw
      ? JSON.stringify(initial.cart)
      : (storage?.getItem(DEMO_CART_KEY) ?? null)
    initial.cart = restoreCart(cartData, initial.products)
  } catch {
    warning =
      'Saved demo data could not be read. Starting a fresh demonstration.'
  }
  let state = initial
  const listeners = new Set<() => void>()
  function commit(next: DemoState) {
    // Products, order snapshots, totals and the cleared cart are one shared update.
    try {
      storage?.setItem(DEMO_STORAGE_KEY, JSON.stringify(next))
      storage?.setItem(DEMO_CART_KEY, JSON.stringify(next.cart))
      if (!storage)
        warning =
          'Browser storage is unavailable. Demo changes last only for this visit.'
    } catch {
      warning =
        'Browser storage is unavailable. Demo changes last only for this visit.'
    }
    state = next
    listeners.forEach((listener) => listener())
  }
  function customer(id: string) {
    const found = state.customers.find((c) => c.id === id)
    if (!found) throw new Error('Customer not found.')
    return found
  }
  function saveCustomer(
    value: Customer,
    section: 'personal' | 'address' | 'payment' | 'all' = 'all',
  ) {
    const errors = {
      ...(section === 'personal' || section === 'all'
        ? validatePersonal(value)
        : {}),
      ...(section === 'address' || section === 'all'
        ? validateAddress(value.address)
        : {}),
    }
    if (!['demo-approved', 'demo-declined'].includes(value.paymentId))
      throw new Error('Choose a valid test payment method.')
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0])
    if (
      value.email.trim() &&
      state.customers.some(
        (c) =>
          c.id !== value.id &&
          c.email.toLowerCase() === value.email.trim().toLowerCase(),
      )
    )
      throw new Error('This email is already used by another demo customer.')
    const existing = state.customers.find((c) => c.id === value.id)
    // Only these public profile fields are ever persisted. Never spread registration passwords.
    const safe: Customer = {
      id: value.id,
      username: value.username.toLowerCase(),
      firstName: value.firstName.trim(),
      lastName: value.lastName.trim(),
      email: value.email.trim().toLowerCase(),
      role: existing?.role ?? 'customer',
      address: clone(value.address),
      paymentId: value.paymentId,
      ...(value.backendId ? { backendId: value.backendId } : {}),
    }
    commit({
      ...state,
      customers: [...state.customers.filter((c) => c.id !== safe.id), safe],
    })
    return safe
  }
  return {
    getSnapshot: () => state,
    getWarning: () => warning,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    customer,
    register(value: Omit<Customer, 'id' | 'role'>) {
      if (
        state.customers.some(
          (c) => c.username.toLowerCase() === value.username.toLowerCase(),
        )
      )
        throw new Error('This demo username is already registered.')
      return saveCustomer({
        ...value,
        id: `customer-${crypto.randomUUID()}`,
        role: 'customer',
      })
    },
    linkBackend(id: string, username: string): Customer {
      const existing = state.customers.find((c) => c.backendId === id)
      if (existing) return existing
      const profile: Customer = {
        id: `backend-${id}`,
        backendId: id,
        username,
        firstName: '',
        lastName: '',
        email: '',
        role: 'customer',
        address: clone(emptyAddress),
        paymentId: 'demo-approved',
      }
      commit({ ...state, customers: [...state.customers, profile] })
      return profile
    },
    saveCustomer,
    saveProduct(product: Product) {
      validateProduct(product)
      const exists = state.products.some((p) => p.id === product.id)
      commit({
        ...state,
        products: exists
          ? state.products.map((p) =>
              p.id === product.id ? clone(product) : p,
            )
          : [...state.products, clone(product)],
      })
    },
    setStock(id: string, quantity: number) {
      if (
        !Number.isSafeInteger(quantity) ||
        quantity < 0 ||
        quantity > 100000000
      )
        throw new Error('Stock must be a whole number from 0 to 100,000,000.')
      if (!state.products.some((p) => p.id === id))
        throw new Error('Product not found.')
      commit({
        ...state,
        products: state.products.map((p) =>
          p.id === id ? { ...p, stock: quantity } : p,
        ),
      })
    },
    changeCart(action: 'add' | 'update' | 'remove', id: string, amount = 1) {
      const product = state.products.find((p) => p.id === id)
      const previous =
        state.cart.find((line) => line.itemId === id)?.quantity ?? 0
      const quantity = action === 'add' ? previous + amount : amount
      if (
        action !== 'remove' &&
        (!product ||
          !validQuantity(amount, 100000000) ||
          (!validQuantity(quantity, product.stock ?? 0) &&
            !(action === 'update' && quantity < previous)))
      )
        throw new Error(
          'Choose a whole quantity within the available inventory.',
        )
      const cart = state.cart
        .filter((line) => action !== 'remove' || line.itemId !== id)
        .map((line) => (line.itemId === id ? { itemId: id, quantity } : line))
      if (action === 'add' && !previous) cart.push({ itemId: id, quantity })
      const subtotal = cart.reduce(
        (sum, line) =>
          sum +
          (state.products.find((p) => p.id === line.itemId)?.priceCents ?? 0) *
            line.quantity,
        0,
      )
      if (!Number.isSafeInteger(subtotal))
        throw new Error('The cart total exceeds the supported range.')
      commit({ ...state, cart })
    },
    checkout(
      customerId: string,
      address: Address,
      paymentId: PaymentId,
      submissionId: string,
      expected: { itemId: string; quantity: number; priceCents: number }[],
      saveAddress = false,
    ): Order {
      const existing = state.orders.find(
        (o) => o.submissionId === submissionId && o.customerId === customerId,
      )
      if (existing) return existing
      const buyer = customer(customerId)
      if (Object.keys(validatePersonal(buyer)).length)
        throw new Error('Complete your personal information before checkout.')
      const errors = validateAddress(address)
      if (Object.keys(errors).length) throw new Error(Object.values(errors)[0])
      if (!state.cart.length) throw new Error('Your cart is empty.')
      if (
        expected.length !== state.cart.length ||
        state.cart.some(
          (line) =>
            !expected.some(
              (e) =>
                e.itemId === line.itemId &&
                e.quantity === line.quantity &&
                e.priceCents ===
                  state.products.find((p) => p.id === line.itemId)?.priceCents,
            ),
        )
      )
        throw new Error(
          'Your cart or prices changed. Review the updated order before submitting again.',
        )
      const shortage = state.cart.flatMap((line) => {
        const p = state.products.find((p) => p.id === line.itemId)
        return !p || !validQuantity(line.quantity, p.stock ?? 0)
          ? [
              `${p?.brand ?? ''} ${p?.name ?? line.itemId}: ${p?.stock ?? 0} available, ${line.quantity} requested.`,
            ]
          : []
      })
      if (shortage.length)
        throw new Error(`Insufficient inventory. ${shortage.join(' ')}`)
      if (paymentId === 'demo-declined')
        throw new Error('Credit Card Authorization Failed.')
      if (paymentId !== 'demo-approved')
        throw new Error('Choose a valid simulated payment method.')
      const lines = state.cart.map((line) => {
        const p = state.products.find((p) => p.id === line.itemId)!
        return {
          itemId: p.id,
          name: p.name,
          brand: p.brand,
          image: p.image,
          quantity: line.quantity,
          priceCents: p.priceCents,
        }
      })
      const subtotalCents = lines.reduce(
        (sum, line) => sum + line.priceCents * line.quantity,
        0,
      )
      const taxCents = estimatedTax(subtotalCents)
      if (!Number.isSafeInteger(subtotalCents + taxCents))
        throw new Error('The order total exceeds the supported range.')
      const order: Order = {
        id: `DEMO-${1001 + state.orders.length}`,
        submissionId,
        customerId,
        customerName: `${buyer.firstName} ${buyer.lastName}`,
        customerEmail: buyer.email,
        createdAt: new Date().toISOString(),
        status: 'Processing',
        lines,
        subtotalCents,
        taxCents,
        totalCents: subtotalCents + taxCents,
        address: clone(address),
        paymentId,
      }
      commit({
        ...state,
        products: state.products.map((p) => ({
          ...p,
          stock:
            p.stock === null
              ? null
              : p.stock -
                (state.cart.find((line) => line.itemId === p.id)?.quantity ??
                  0),
        })),
        customers: saveAddress
          ? state.customers.map((c) =>
              c.id === customerId ? { ...c, address: clone(address) } : c,
            )
          : state.customers,
        orders: [order, ...state.orders],
        cart: [],
      })
      return order
    },
    reorder(orderId: string): string {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) throw new Error('Order not found.')
      const cart = clone(state.cart)
      const messages: string[] = []
      let added = 0
      for (const old of order.lines) {
        const p = state.products.find((p) => p.id === old.itemId)
        const line = cart.find((line) => line.itemId === old.itemId)
        const available = Math.max(0, (p?.stock ?? 0) - (line?.quantity ?? 0))
        const quantity = Math.min(old.quantity, available)
        if (quantity < old.quantity)
          messages.push(
            `${old.brand} ${old.name}: only ${quantity} of ${old.quantity} could be added.`,
          )
        if (!quantity) continue
        if (line) line.quantity += quantity
        else cart.push({ itemId: old.itemId, quantity })
        added += quantity
      }
      const subtotal = cart.reduce(
        (sum, line) =>
          sum +
          (state.products.find((p) => p.id === line.itemId)?.priceCents ?? 0) *
            line.quantity,
        0,
      )
      if (!Number.isSafeInteger(subtotal))
        throw new Error('The cart total exceeds the supported range.')
      commit({ ...state, cart })
      return `${added} item(s) added at current prices.${messages.length ? ' ' + messages.join(' ') : ''}`
    },
  }
}
