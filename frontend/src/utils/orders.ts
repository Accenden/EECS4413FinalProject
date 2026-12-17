import type { Order } from '../phase2Types'
export interface SalesFilters {
  customer: string
  product: string
  date: string
  from: string
  to: string
  status: string
}
export const emptySalesFilters: SalesFilters = {
  customer: '',
  product: '',
  date: '',
  from: '',
  to: '',
  status: '',
}
export function orderDay(value: string): string {
  const date = new Date(value)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
export function filterOrders(orders: Order[], filters: SalesFilters): Order[] {
  const customer = filters.customer.trim().toLowerCase()
  const product = filters.product.trim().toLowerCase()
  return orders
    .filter((order) => {
      const day = orderDay(order.createdAt)
      return (
        (!customer ||
          `${order.customerName} ${order.customerEmail}`
            .toLowerCase()
            .includes(customer)) &&
        (!product ||
          order.lines.some((line) =>
            `${line.brand} ${line.name}`.toLowerCase().includes(product),
          )) &&
        (!filters.date || day === filters.date) &&
        (!filters.from || day >= filters.from) &&
        (!filters.to || day <= filters.to) &&
        (!filters.status || order.status === filters.status)
      )
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
