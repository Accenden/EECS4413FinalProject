import type { Address, PaymentId } from '../phase2Types'
export const emptyAddress: Address = {
  street: '',
  city: '',
  province: '',
  postalCode: '',
  country: 'Canada',
}
export const provinces = [
  'Alberta',
  'British Columbia',
  'Manitoba',
  'New Brunswick',
  'Newfoundland and Labrador',
  'Northwest Territories',
  'Nova Scotia',
  'Nunavut',
  'Ontario',
  'Prince Edward Island',
  'Quebec',
  'Saskatchewan',
  'Yukon',
]
export const paymentMethods: {
  id: PaymentId
  label: string
  lastFour: string
}[] = [
  {
    id: 'demo-approved',
    label: 'Test Visa ending in 4242 — approved',
    lastFour: '4242',
  },
  {
    id: 'demo-declined',
    label: 'Test Visa ending in 0002 — rejected',
    lastFour: '0002',
  },
]
export const paymentLabel = (id: PaymentId) =>
  paymentMethods.find((p) => p.id === id)?.label ?? 'Unknown test method'
