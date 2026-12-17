import { request, write } from '../api'
import { findProductAsset } from '../data/productImages'
import type { Customer, Order, OrderStatus, PaymentId, Address } from '../phase2Types'
import { toCents } from '../utils/money'
import { addressFor, shippingFor, type Shipping } from './profiles'

const statuses: Record<string, OrderStatus> = {
  PLACED: 'Processing', SHIPPED: 'Shipped', DELIVERED: 'Delivered', CANCELLED: 'Cancelled',
}
interface Purchase {
  sale: { id: string; createdAt: string; userId: string; username: string; status: string; total: number }
  shipping: Shipping
  items: { itemId: string; name: string; brand: string; quantity: number; unitPrice: number }[]
}

export function placeOrder(customer: Customer, shipping: Address | null, payment: PaymentId | null, key: string) {
  // Only the two simulator cards are used for temporary payments.
  const body = {
    ...(shipping ? { shipping: shippingFor(shipping, `${customer.firstName} ${customer.lastName}`) } : { useSavedShipping: true }),
    ...(payment ? { card: {
      cardholderName: 'Test Customer', expiryMonth: 12, expiryYear: 2099, cvv: '123',
      number: payment === 'demo-declined' ? '4000000000000002' : '4242424242424242',
    } } : { useSavedPayment: true }),
  }
  return write<{orderId: string}>('/api/cart/checkout', 'POST', body, { 'Idempotency-Key': key })
}

export async function loadOrder(id: string, admin = false): Promise<Order> {
  const base = admin ? '/api/admin/sales' : '/api/orders'
  const { sale, shipping, items } = await request<Purchase>(`${base}/${encodeURIComponent(id)}`)
  return {
    id: sale.id, customerId: sale.userId, customerName: sale.username,
    customerEmail: '', createdAt: sale.createdAt, status: statuses[sale.status],
    totalCents: toCents(sale.total), subtotalCents: toCents(sale.total),
    address: addressFor(shipping),
    lines: items.map(line => ({
      ...line, priceCents: toCents(line.unitPrice),
      image: findProductAsset(line.brand, line.name)?.path ?? '/images/can-placeholder.svg',
    })),
  }
}

export async function loadOrders(admin = false) {
  const orders = await request<{id: string}[]>(admin ? '/api/admin/sales' : '/api/orders')
  return Promise.all(orders.map(order => loadOrder(order.id, admin)))
}

export function updateStatus(id: string, status: 'SHIPPED' | 'DELIVERED' | 'CANCELLED') {
  return write<Purchase>(`/api/admin/sales/${id}`, 'PATCH', { status })
}
