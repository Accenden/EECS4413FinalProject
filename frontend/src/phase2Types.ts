export type Role = 'customer' | 'admin'
export type PaymentId = 'demo-approved' | 'demo-declined'
export interface Address {
  street: string
  city: string
  province: string
  postalCode: string
  country: string
}
export interface Customer {
  id: string
  username: string
  firstName: string
  lastName: string
  email: string
  role: Role
  address: Address
  paymentId: PaymentId
  enabled?: boolean
  savedProfile?: import('./services/profiles').Profile
}
export interface OrderLine {
  itemId: string
  name: string
  brand: string
  image: string
  quantity: number
  priceCents: number
}
export type OrderStatus = 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled'
export interface Order {
  id: string
  customerId: string
  customerName: string
  customerEmail: string
  createdAt: string
  status: OrderStatus
  lines: OrderLine[]
  subtotalCents: number
  totalCents: number
  address: Address
}
export interface Registration {
  username: string
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
  address: Address
  paymentId: PaymentId
}
export type FormErrors = Record<string, string>
